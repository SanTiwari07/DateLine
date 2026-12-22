import Resolver from '@forge/resolver';
import { callerFrom, requireAdmin } from '../auth/auth';
import type { Caller } from '../auth/auth';
import { confluenceStatus, readPage, searchPages } from '../connectors/confluence';
import { ConnectorError } from '../connectors/errors';
import { assignableUsers, createIssue, findIssueByLabel, listCreatableProjects, readIssue, searchIssues, unsupportedRequiredFields } from '../connectors/jira';
import type { ApiFailure, Bootstrap, CheckResponse, CreateFollowUpResponse, PrepareFollowUpResponse, PreviewResponse, SourceRef, SourceView, StoredInitiative } from '../contract';
import { buildFollowUpDraft } from '../domain/followup';
import { evaluate, hash, preview } from '../domain/engine';
import { dismiss, reconcile, reopen } from '../domain/reconcile';
import type { Records } from '../domain/reconcile';
import type { FollowUp, Initiative, Overrides, SourceDoc } from '../domain/types';
import { isValidIso } from '../domain/dates';
import * as store from '../storage/store';

const resolver = new Resolver();
const trace = () => `p-${Math.random().toString(36).slice(2, 10)}`;

type Ctx = Record<string, unknown>;
interface Req<P> {
  payload: P;
  context: Ctx;
}

/** Every handler returns a typed success or a safe failure with a trace id. Nothing sensitive reaches the error text. */
function wrap<P, R extends object>(fn: (caller: Caller, payload: P, traceId: string, ctx: Ctx) => Promise<R>) {
  return async (req: Req<P>): Promise<({ ok: true } & R) | ApiFailure> => {
    const traceId = trace();
    try {
      const caller = callerFrom(req.context);
      const out = await fn(caller, req.payload ?? ({} as P), traceId, req.context);
      return { ok: true, ...out };
    } catch (e) {
      if (e instanceof ConnectorError) {
        console.warn(`[${traceId}] ${e.kind} ${e.status ?? ''}`); // no content, no ids
        return { ok: false, kind: e.kind, message: safeMessage(e), traceId, retryAfterSeconds: e.retryAfterSeconds };
      }
      console.error(`[${traceId}] unexpected error`);
      return { ok: false, kind: 'transient', message: 'Something went wrong. Try again. Reference: ' + traceId, traceId };
    }
  };
}

function safeMessage(e: ConnectorError): string {
  switch (e.kind) {
    case 'authorization':
      return e.message.startsWith('Only') || e.message.startsWith('Sign') ? e.message : 'You do not have access to do that.';
    case 'rate-limit':
      return 'Atlassian is rate limiting requests. Wait a moment and check again.';
    case 'transient':
      return 'Atlassian did not respond in time. Check again.';
    case 'uncertain-write':
      return 'The outcome of that request is unknown. Reconcile before trying again so a duplicate is not created.';
    case 'disconnected':
      return 'Confluence is not connected for this site.';
    default:
      return e.message;
  }
}

// ---------------- validation ----------------
const ROLES = ['baseline', 'commitment', 'gate', 'dependency', 'reference'];
const LOCALES = ['DMY', 'MDY', 'ISO', 'unknown'];
const str = (v: unknown, max: number, field: string): string => {
  if (typeof v !== 'string' || v.length === 0 || v.length > max) throw new ConnectorError('validation', `${field} is required and must be at most ${max} characters.`);
  return v.trim();
};

function validateStored(payload: unknown, accountId: string, now: string): StoredInitiative {
  const p = payload as { initiative?: Partial<Initiative>; sources?: SourceRef[] };
  const i = p?.initiative;
  if (!i || typeof i !== 'object') throw new ConnectorError('validation', 'An initiative is required.');
  if (!Array.isArray(p.sources) || p.sources.length === 0 || p.sources.length > 25) throw new ConnectorError('validation', 'Select between 1 and 25 sources.');
  const id = str(i.id, 40, 'Initiative id');
  if (!/^[a-z0-9-]+$/.test(id)) throw new ConnectorError('validation', 'Initiative id may use lowercase letters, digits and hyphens.');
  if (!LOCALES.includes(String(i.dateLocale))) throw new ConnectorError('validation', 'Unsupported date locale.');
  const seen = new Set<string>();
  const sources: SourceRef[] = p.sources.map((s) => {
    const sid = str(s.id, 20, 'Source id');
    if (!/^\d+$/.test(sid)) throw new ConnectorError('validation', 'Source ids must be Jira issue ids or Confluence page ids.');
    if (s.product !== 'jira' && s.product !== 'confluence') throw new ConnectorError('validation', 'Unknown source product.');
    if (!ROLES.includes(s.role)) throw new ConnectorError('validation', 'Unknown source role.');
    if (seen.has(`${s.product}:${sid}`)) throw new ConnectorError('validation', 'A source was selected twice.');
    seen.add(`${s.product}:${sid}`);
    return { id: sid, product: s.product, key: s.key ? String(s.key).slice(0, 40) : undefined, team: str(s.team, 60, 'Team'), role: s.role, mappingConfirmed: !!s.mappingConfirmed, region: s.region ? String(s.region).slice(0, 40) : undefined, cohort: s.cohort ? String(s.cohort).slice(0, 40) : undefined };
  });
  const gates = (i.gates ?? []).slice(0, 5).map((g) => {
    const sourceId = str(g.sourceId, 20, 'Gate source');
    if (!sources.some((s) => s.id === sourceId)) throw new ConnectorError('validation', 'A gate must point to a selected source.');
    return { id: str(g.id, 30, 'Gate id'), label: str(g.label, 60, 'Gate label'), sourceId, reviewer: str(g.reviewer, 40, 'Gate reviewer'), blocksSending: !!g.blocksSending };
  });
  const initiative: Initiative = {
    id,
    name: str(i.name, 60, 'Name'),
    fullName: str(i.fullName ?? i.name, 80, 'Full name'),
    release: str(i.release ?? i.fullName ?? i.name, 80, 'Release'),
    region: str(i.region, 60, 'Region'),
    cohort: i.cohort ? str(i.cohort, 40, 'Cohort') : 'all',
    milestone: str(i.milestone, 60, 'Milestone'),
    audience: str(i.audience ?? 'Customers', 80, 'Audience'),
    timezone: str(i.timezone ?? 'UTC', 60, 'Timezone'),
    dateLocale: i.dateLocale as Initiative['dateLocale'],
    decisionQuestion: str(i.decisionQuestion ?? `Can we announce ${i.name}?`, 140, 'Decision question'),
    baselineSourceId: i.baselineSourceId && sources.some((s) => s.id === i.baselineSourceId) ? i.baselineSourceId : undefined,
    gates,
    nameSafeForWiderAudience: !!i.nameSafeForWiderAudience,
  };
  return { initiative, sources, updatedAt: now, updatedBy: accountId };
}

// ---------------- reading sources as the caller ----------------
interface Loaded {
  docs: SourceDoc[];
  unreadable: number;
  snapshot: string;
}

async function loadSources(c: Caller, stored: StoredInitiative, now: string): Promise<Loaded> {
  const docs: SourceDoc[] = [];
  let unreadable = 0;
  const refs = stored.sources;
  for (let i = 0; i < refs.length; i += 3) {
    const batch = refs.slice(i, i + 3); // capped concurrency
    const res = await Promise.all(batch.map((r) => (r.product === 'jira' ? readIssue(c.user, r, c.siteUrl, now) : readPage(c.user, r, c.siteUrl, now))));
    for (const r of res) {
      if (r === 'unreadable') unreadable++;
      else docs.push(r);
    }
  }
  const snapshot = hash(docs.map((d) => `${d.id}@${d.revision}`).sort().join('|') + `#${unreadable}`);
  return { docs, unreadable, snapshot };
}

/** What this viewer may know about the configuration: gates and baseline only when their record is readable. */
function viewerInitiative(init: Initiative, docs: SourceDoc[]): Initiative {
  const ok = new Set(docs.map((d) => d.id));
  return { ...init, gates: init.gates.filter((g) => ok.has(g.sourceId)), baselineSourceId: init.baselineSourceId && ok.has(init.baselineSourceId) ? init.baselineSourceId : undefined };
}

async function findInitiative(id: unknown): Promise<StoredInitiative> {
  const cfg = await store.getConfig();
  const s = cfg.initiatives.find((x) => x.initiative.id === id);
  if (!s) throw new ConnectorError('not-found', 'That initiative no longer exists.');
  return s;
}

const toView = (d: SourceDoc): SourceView => ({ id: d.id, key: d.key, title: d.title, team: d.team, role: d.role, product: d.product, url: d.url, text: d.text, status: d.status, revision: d.revision, modifiedAt: d.modifiedAt, observedAt: d.observedAt, mappingConfirmed: d.mappingConfirmed });

/** A stored record is returned only if every source behind it is readable by this viewer. */
function visibleRecords(records: Records, docs: SourceDoc[]): Records {
  const ok = new Set(docs.map((d) => d.id));
  return Object.fromEntries(Object.entries(records).filter(([, r]) => r.involvedSourceIds.every((id) => ok.has(id))));
}

function visibleFollowUps(fus: FollowUp[], records: Records): FollowUp[] {
  return fus.filter((f) => records[f.findingId]);
}

// ---------------- resolvers ----------------
resolver.define('bootstrap', wrap<unknown, { data: Bootstrap }>(async (c) => {
  const [cfg, conf, admin] = await Promise.all([store.getConfig(), confluenceStatus(c.user), requireAdmin(c).then(() => true).catch(() => false)]);
  const initiatives = admin ? cfg.initiatives : cfg.initiatives.map((s) => ({ ...s, sources: [], initiative: { ...s.initiative, gates: [], baselineSourceId: undefined } }));
  return { data: { mode: 'live', accountId: c.accountId, isAdmin: admin, siteUrl: c.siteUrl, confluence: conf, initiatives } };
}));

resolver.define('searchIssues', wrap<{ query: string }, { hits: Awaited<ReturnType<typeof searchIssues>> }>(async (c, p) => ({ hits: await searchIssues(c.user, String(p.query ?? '')) })));

resolver.define('searchPages', wrap<{ query: string }, { hits: Awaited<ReturnType<typeof searchPages>> }>(async (c, p) => {
  if ((await confluenceStatus(c.user)) !== 'connected') throw new ConnectorError('disconnected', 'Confluence is not connected for this site.');
  return { hits: await searchPages(c.user, String(p.query ?? '')) };
}));

resolver.define('saveInitiative', wrap<unknown, { initiative: StoredInitiative }>(async (c, p) => {
  await requireAdmin(c);
  const now = new Date().toISOString();
  const stored = validateStored(p, c.accountId, now);
  const cfg = await store.getConfig();
  const next = cfg.initiatives.filter((x) => x.initiative.id !== stored.initiative.id);
  if (next.length >= 20) throw new ConnectorError('validation', 'At most 20 initiatives per site.');
  next.push(stored);
  await store.setConfig({ ...cfg, initiatives: next });
  return { initiative: stored };
}));

resolver.define('deleteInitiative', wrap<{ initiativeId: string }, { deleted: true }>(async (c, p) => {
  await requireAdmin(c);
  const cfg = await store.getConfig();
  await store.setConfig({ ...cfg, initiatives: cfg.initiatives.filter((x) => x.initiative.id !== p.initiativeId) });
  await store.deleteInitiativeData(String(p.initiativeId));
  return { deleted: true as const };
}));

resolver.define('check', wrap<{ initiativeId: string }, { result: CheckResponse }>(async (c, p, traceId) => {
  const startedAt = new Date().toISOString();
  const stored = await findInitiative(p.initiativeId);
  const loaded = await loadSources(c, stored, startedAt);
  const vInit = viewerInitiative(stored.initiative, loaded.docs);
  const ev = evaluate(vInit, loaded.docs, { now: startedAt, unreadableCount: loaded.unreadable });
  let records = await store.getRecords(stored.initiative.id);
  let persisted = false;
  const last = await store.getLastScan(stored.initiative.id);
  // Persist only complete scans, and never let an older scan overwrite a newer one.
  if (ev.coverage.complete && (!last || last <= startedAt)) {
    const r = reconcile(records, ev, loaded.docs, startedAt, c.accountId);
    records = r.records;
    await store.setRecords(stored.initiative.id, records);
    await store.setLastScan(stored.initiative.id, startedAt);
    persisted = true;
  }
  const fus = await store.getFollowUps(stored.initiative.id);
  const vis = visibleRecords(records, loaded.docs);
  return { result: { initiativeId: stored.initiative.id, initiative: vInit, checkedAt: startedAt, evaluation: ev, sources: loaded.docs.map(toView), records: vis, followUps: visibleFollowUps(fus, vis), snapshot: loaded.snapshot, persisted, traceId } };
}));

function cleanOverrides(o: unknown): Overrides {
  const out: Overrides = {};
  const x = (o ?? {}) as Overrides;
  if (x.baselineDate !== undefined) {
    if (!isValidIso(String(x.baselineDate))) throw new ConnectorError('validation', 'Enter a valid date.');
    out.baselineDate = x.baselineDate;
  }
  if (x.commitmentDates) {
    out.commitmentDates = {};
    for (const [k, v] of Object.entries(x.commitmentDates).slice(0, 25)) {
      if (!isValidIso(String(v))) throw new ConnectorError('validation', 'Enter a valid date.');
      out.commitmentDates[k] = v;
    }
  }
  return out; // gate overrides are deliberately not accepted from the client
}

resolver.define('preview', wrap<{ initiativeId: string; overrides: Overrides; snapshot: string }, { response: PreviewResponse }>(async (c, p) => {
  const now = new Date().toISOString();
  const stored = await findInitiative(p.initiativeId);
  const loaded = await loadSources(c, stored, now);
  const res = preview(viewerInitiative(stored.initiative, loaded.docs), loaded.docs, cleanOverrides(p.overrides), { now, unreadableCount: loaded.unreadable });
  return { response: { preview: res, snapshot: loaded.snapshot, stale: p.snapshot !== loaded.snapshot } };
}));

resolver.define('listProjects', wrap<unknown, { projects: Awaited<ReturnType<typeof listCreatableProjects>> }>(async (c) => ({ projects: await listCreatableProjects(c.user) })));
resolver.define('assignable', wrap<{ projectKey: string; query: string }, { users: Awaited<ReturnType<typeof assignableUsers>> }>(async (c, p) => ({ users: await assignableUsers(c.user, String(p.projectKey).replace(/[^A-Za-z0-9_]/g, ''), String(p.query ?? '').slice(0, 60)) })));

function projectKeysOf(docs: SourceDoc[]): string[] {
  return [...new Set(docs.filter((d) => d.product === 'jira' && d.key).map((d) => d.key!.split('-')[0]!))];
}

resolver.define('prepareFollowUp', wrap<{ initiativeId: string; findingId: string; projectKey?: string; issueTypeId?: string; link: string; proposal?: Overrides }, { prepared: PrepareFollowUpResponse }>(async (c, p) => {
  const now = new Date().toISOString();
  const stored = await findInitiative(p.initiativeId);
  const loaded = await loadSources(c, stored, now);
  const ev = evaluate(viewerInitiative(stored.initiative, loaded.docs), loaded.docs, { now, unreadableCount: loaded.unreadable });
  const f = ev.findings.find((x) => x.id === p.findingId);
  if (!f) throw new ConnectorError('obsolete', 'This finding is no longer open. Check again.');
  const projects = await listCreatableProjects(c.user);
  if (projects.length === 0) throw new ConnectorError('authorization', 'You cannot create issues in any project.');
  const proj = projects.find((x) => x.key === p.projectKey) ?? projects[0]!;
  const type = proj.issueTypes.find((t) => t.id === p.issueTypeId) ?? proj.issueTypes.find((t) => /task/i.test(t.name)) ?? proj.issueTypes[0]!;
  const sourceProjects = projectKeysOf(loaded.docs);
  const audienceKnown = sourceProjects.length > 0 && sourceProjects.every((k) => k === proj.key) && loaded.docs.every((d) => d.product === 'jira');
  const token = crypto.randomUUID();
  const link = String(p.link ?? '');
  const safeLink = link.startsWith(`${c.siteUrl}/`) ? link.split('#')[0]!.slice(0, 300) : c.siteUrl;
  const draft = buildFollowUpDraft(f, stored.initiative, { projectKey: proj.key, projectName: proj.name, audienceKnown, audienceNote: audienceKnown ? 'Same project as the selected Jira sources. People who can see this project can see the new task.' : 'Anyone who can see the destination project can see the task. Dateline cannot confirm that matches the audience of the sources.' }, token, safeLink, p.proposal ? cleanOverrides(p.proposal) : undefined);
  const unsupported = await unsupportedRequiredFields(c.user, proj.key, type.id).catch(() => []);
  return { prepared: { destination: { projectKey: proj.key, projectName: proj.name, audienceKnown, audienceNote: draft.warnings[draft.warnings.length - 1]!.replace('Audience: ', '') }, draft, token, projects, requiredFieldsUnsupported: unsupported } };
}));

interface CreatePayload {
  initiativeId: string;
  findingId: string;
  token: string;
  projectKey: string;
  issueTypeId: string;
  assigneeId?: string;
  link: string;
  proposal?: Overrides;
  confirmedAudience: boolean;
}

async function recordCreated(initiativeId: string, fu: FollowUp, now: string): Promise<void> {
  const [fus, recs] = await Promise.all([store.getFollowUps(initiativeId), store.getRecords(initiativeId)]);
  if (!fus.some((x) => x.token === fu.token)) fus.push(fu);
  const rec = recs[fu.findingId];
  if (rec && !rec.events.some((e) => e.kind === 'follow-up-created' && e.note.includes(fu.issueKey ?? '?'))) {
    rec.followUpToken = fu.token;
    rec.events.push({ at: now, kind: 'follow-up-created', note: `Follow-up ${fu.issueKey} created. The finding stays open until sources are rechecked.`, actor: fu.actor });
  }
  await Promise.all([store.setFollowUps(initiativeId, fus), store.setRecords(initiativeId, recs)]);
}

resolver.define('createFollowUp', wrap<CreatePayload, { result: CreateFollowUpResponse }>(async (c, p) => {
  const token = String(p.token ?? '');
  if (!/^[a-f0-9-]{16,64}$/i.test(token)) throw new ConnectorError('validation', 'Invalid request token.');
  const now = new Date().toISOString();
  const stored = await findInitiative(p.initiativeId);
  const label = `dateline-${token.replace(/-/g, '').slice(0, 12)}`;

  // 1. an existing intent means this is a retry or a double click
  const existing = await store.getIntent(token);
  if (existing) {
    if (existing.status === 'created') return { result: { followUp: existing, reused: true } };
    if (existing.status === 'preparing' || existing.status === 'uncertain') {
      const found = await findIssueByLabel(c.user, label);
      if (found) {
        const fu: FollowUp = { ...existing, status: 'created', issueKey: found.key, issueUrl: `${c.siteUrl}/browse/${found.key}` };
        await store.putIntent(token, fu);
        await recordCreated(stored.initiative.id, fu, now);
        return { result: { followUp: fu, reused: true } };
      }
      if (existing.status === 'preparing') throw new ConnectorError('conflict', 'This request is already being processed. Wait a moment, then reconcile.');
      throw new ConnectorError('uncertain-write', 'Still unknown');
    }
  }

  // 2. one open follow-up per finding
  const fus = await store.getFollowUps(stored.initiative.id);
  const dup = fus.find((x) => x.findingId === p.findingId && x.status === 'created');
  if (dup) return { result: { followUp: dup, reused: true } };

  // 3. revalidate against fresh evidence, rebuild the text on the server
  const loaded = await loadSources(c, stored, now);
  const ev = evaluate(viewerInitiative(stored.initiative, loaded.docs), loaded.docs, { now, unreadableCount: loaded.unreadable });
  const f = ev.findings.find((x) => x.id === p.findingId);
  if (!f) throw new ConnectorError('obsolete', 'This finding is no longer open, so no task was created. Check again.');
  const projects = await listCreatableProjects(c.user);
  const proj = projects.find((x) => x.key === p.projectKey);
  const type = proj?.issueTypes.find((t) => t.id === p.issueTypeId);
  if (!proj || !type) throw new ConnectorError('validation', 'Choose a project and issue type you can create issues in.');
  const sourceProjects = projectKeysOf(loaded.docs);
  const audienceKnown = sourceProjects.length > 0 && sourceProjects.every((k) => k === proj.key) && loaded.docs.every((d) => d.product === 'jira');
  if (!audienceKnown && !p.confirmedAudience) throw new ConnectorError('validation', 'Confirm the destination audience before creating the task.');
  const unsupported = await unsupportedRequiredFields(c.user, proj.key, type.id).catch(() => []);
  if (unsupported.length > 0) throw new ConnectorError('validation', `This issue type requires fields Dateline cannot fill: ${unsupported.join(', ')}. Choose another issue type.`);
  const link = String(p.link ?? '');
  const safeLink = link.startsWith(`${c.siteUrl}/`) ? link.split('#')[0]!.slice(0, 300) : c.siteUrl;
  const draft = buildFollowUpDraft(f, stored.initiative, { projectKey: proj.key, projectName: proj.name, audienceKnown, audienceNote: '' }, token, safeLink, p.proposal ? cleanOverrides(p.proposal) : undefined);

  // 4. persist the intent first; FAIL_IF_EXISTS makes concurrent callers lose
  const intent: FollowUp = { token, findingId: f.id, status: 'preparing', summary: draft.summary, createdAt: now, actor: c.accountId, simulated: false };
  if (!(await store.claimIntent(token, intent))) throw new ConnectorError('conflict', 'This request is already being processed. Wait a moment, then reconcile.');

  // 5. one write, never auto-retried
  try {
    const issue = await createIssue(c.user, { projectKey: proj.key, issueTypeId: type.id, summary: draft.summary, paragraphs: draft.body, labels: ['dateline', label], assigneeId: p.assigneeId });
    const fu: FollowUp = { ...intent, status: 'created', issueKey: issue.key, issueUrl: `${c.siteUrl}/browse/${issue.key}` };
    await store.putIntent(token, fu);
    await recordCreated(stored.initiative.id, fu, now);
    return { result: { followUp: fu, reused: false } };
  } catch (e) {
    if (e instanceof ConnectorError && e.kind === 'uncertain-write') {
      await store.putIntent(token, { ...intent, status: 'uncertain' });
    } else {
      await store.putIntent(token, { ...intent, status: 'failed' });
    }
    throw e;
  }
}));

resolver.define('reconcileFollowUp', wrap<{ initiativeId: string; token: string }, { result: CreateFollowUpResponse | { followUp: null; reused: false } }>(async (c, p) => {
  const token = String(p.token ?? '');
  const stored = await findInitiative(p.initiativeId);
  const existing = await store.getIntent(token);
  if (!existing) return { result: { followUp: null, reused: false } };
  if (existing.status === 'created') return { result: { followUp: existing, reused: true } };
  const found = await findIssueByLabel(c.user, `dateline-${token.replace(/-/g, '').slice(0, 12)}`);
  if (found) {
    const fu: FollowUp = { ...existing, status: 'created', issueKey: found.key, issueUrl: `${c.siteUrl}/browse/${found.key}` };
    await store.putIntent(token, fu);
    await recordCreated(stored.initiative.id, fu, new Date().toISOString());
    return { result: { followUp: fu, reused: true } };
  }
  // confirmed absent: allow a fresh attempt with the same draft
  await store.putIntent(token, { ...existing, status: 'failed' });
  return { result: { followUp: null, reused: false } };
}));

async function requireVisible(c: Caller, initiativeId: unknown, findingId: unknown): Promise<{ stored: StoredInitiative; records: Records }> {
  const stored = await findInitiative(initiativeId);
  const records = await store.getRecords(stored.initiative.id);
  const rec = records[String(findingId)];
  if (!rec) throw new ConnectorError('not-found', 'Finding not found.');
  const loaded = await loadSources(c, stored, new Date().toISOString());
  const ok = new Set(loaded.docs.map((d) => d.id));
  if (!rec.involvedSourceIds.every((id) => ok.has(id))) throw new ConnectorError('not-found', 'Finding not found.');
  return { stored, records };
}

resolver.define('dismissFinding', wrap<{ initiativeId: string; findingId: string; reason: string }, { record: Records[string] }>(async (c, p) => {
  const { stored, records } = await requireVisible(c, p.initiativeId, p.findingId);
  const reason = String(p.reason ?? '').slice(0, 400);
  if (!reason.trim()) throw new ConnectorError('validation', 'A reason is required to dismiss a finding.');
  const next = dismiss(records, p.findingId, reason, c.accountId, new Date().toISOString());
  await store.setRecords(stored.initiative.id, next);
  return { record: next[p.findingId]! };
}));

resolver.define('reopenFinding', wrap<{ initiativeId: string; findingId: string }, { record: Records[string] }>(async (c, p) => {
  const { stored, records } = await requireVisible(c, p.initiativeId, p.findingId);
  const next = reopen(records, p.findingId, c.accountId, new Date().toISOString());
  await store.setRecords(stored.initiative.id, next);
  return { record: next[p.findingId]! };
}));

export const handler = resolver.getDefinitions();
