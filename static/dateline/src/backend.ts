import type { ApiFailure, Bootstrap, CheckResponse, CreateFollowUpResponse, IssueHit, PageHit, PrepareFollowUpResponse, PreviewResponse, StoredInitiative } from '../../../src/contract';
import { SAMPLES, SampleWorkspace, buildFollowUpDraft, hash } from '../../../src/domain';
import type { Evaluation, FollowUp, Initiative, Overrides, PreviewResult, SourceDoc } from '../../../src/domain';
import type { Records } from '../../../src/domain/reconcile';
import type { SourceView } from '../../../src/contract';

export interface WorkspaceData {
  initiative: Initiative;
  sources: SourceView[];
  evaluation: Evaluation;
  records: Records;
  followUps: FollowUp[];
  snapshot: string;
  checkedAt: string;
  persisted: boolean;
}

export class ApiError extends Error {
  constructor(public kind: string, message: string, public traceId?: string) {
    super(message);
  }
}

export interface InitiativeInfo {
  id: string;
  name: string;
  blurb?: string;
}

export interface Session {
  initiatives: InitiativeInfo[];
  isAdmin: boolean;
  confluence: 'connected' | 'not-connected' | 'unknown';
  accountId: string;
  siteUrl?: string;
  stored?: StoredInitiative[];
}

export interface FollowUpInput {
  initiativeId: string;
  findingId: string;
  token: string;
  projectKey: string;
  issueTypeId: string;
  assigneeId?: string;
  confirmedAudience: boolean;
  proposal?: Overrides;
}

export interface Backend {
  mode: 'sample' | 'live';
  init(): Promise<Session>;
  check(id: string): Promise<WorkspaceData>;
  preview(id: string, o: Overrides, snapshot: string): Promise<{ preview: PreviewResult; stale: boolean }>;
  prepareFollowUp(id: string, findingId: string, opts: { projectKey?: string; issueTypeId?: string; proposal?: Overrides }): Promise<PrepareFollowUpResponse>;
  createFollowUp(input: FollowUpInput): Promise<CreateFollowUpResponse>;
  reconcileFollowUp?(id: string, token: string): Promise<CreateFollowUpResponse | { followUp: null; reused: false }>;
  dismiss(id: string, findingId: string, reason: string): Promise<void>;
  reopen(id: string, findingId: string): Promise<void>;
  // sample only
  editSource?(id: string, sourceId: string, text: string): void;
  updateInitiative?(id: string, patch: Partial<Initiative>): void;
  resetSample?(id: string): void;
  // live only
  searchIssues?(q: string): Promise<IssueHit[]>;
  searchPages?(q: string): Promise<PageHit[]>;
  saveInitiative?(payload: { initiative: Initiative; sources: StoredInitiative['sources'] }): Promise<StoredInitiative>;
  deleteInitiative?(id: string): Promise<void>;
  openIssue?(url: string): void;
}

const toView = (d: SourceDoc): SourceView => ({ id: d.id, key: d.key, title: d.title, team: d.team, role: d.role, product: d.product, url: d.url, text: d.text, status: d.status, revision: d.revision, modifiedAt: d.modifiedAt, observedAt: d.observedAt, mappingConfirmed: d.mappingConfirmed });

// ---------------------------------------------------------------- sample
export function createSampleBackend(): Backend {
  const spaces = new Map(SAMPLES.map((s) => [s.id, new SampleWorkspace(s)]));
  const ws = (id: string) => {
    const w = spaces.get(id);
    if (!w) throw new ApiError('not-found', 'Unknown sample');
    return w;
  };
  const data = (w: SampleWorkspace, ev: Evaluation): WorkspaceData => ({
    initiative: w.initiative,
    sources: w.sources.map(toView),
    evaluation: ev,
    records: structuredClone(w.records),
    followUps: structuredClone(w.followUps),
    snapshot: hash(w.sources.map((s) => `${s.id}@${s.revision}`).join('|')),
    checkedAt: ev.checkedAt,
    persisted: true,
  });
  return {
    mode: 'sample',
    async init() {
      return { initiatives: SAMPLES.map((s) => ({ id: s.id, name: s.label, blurb: s.blurb })), isAdmin: true, confluence: 'unknown', accountId: 'sample-user' };
    },
    async check(id) {
      const w = ws(id);
      return data(w, w.check(new Date().toISOString()));
    },
    async preview(id, o, snapshot) {
      const w = ws(id);
      const cur = hash(w.sources.map((s) => `${s.id}@${s.revision}`).join('|'));
      return { preview: w.preview(o, new Date().toISOString()), stale: cur !== snapshot };
    },
    async prepareFollowUp(id, findingId, opts) {
      const w = ws(id);
      const ev = w.evaluation ?? w.check(new Date().toISOString());
      const f = ev.findings.find((x) => x.id === findingId);
      if (!f) throw new ApiError('obsolete', 'This finding is no longer open. Check again.');
      const token = crypto.randomUUID();
      const dest = { projectKey: 'SAMPLE', projectName: 'Sample project (local)', audienceKnown: true, audienceNote: 'Sample only. No Jira issue is created.' };
      return {
        destination: dest,
        draft: buildFollowUpDraft(f, w.initiative, dest, token, 'https://example.invalid/sample', opts.proposal),
        token,
        projects: [{ key: 'SAMPLE', name: 'Sample project (local)', issueTypes: [{ id: 'task', name: 'Task (simulated)' }] }],
        requiredFieldsUnsupported: [],
      };
    },
    async createFollowUp(input) {
      const w = ws(input.initiativeId);
      const ev = w.evaluation;
      const f = ev?.findings.find((x) => x.id === input.findingId);
      if (!f) throw new ApiError('obsolete', 'This finding is no longer open. Check again.');
      const draft = buildFollowUpDraft(f, w.initiative, { projectKey: 'SAMPLE', projectName: 'Sample', audienceKnown: true, audienceNote: '' }, input.token, 'https://example.invalid/sample', input.proposal);
      const before = w.followUps.find((x) => x.token === input.token);
      const fu = w.simulateTask(input.findingId, draft.summary, 'You (sample)', new Date().toISOString(), input.token);
      return { followUp: fu, reused: !!before };
    },
    async dismiss(id, findingId, reason) {
      ws(id).dismiss(findingId, reason, 'You (sample)', new Date().toISOString());
    },
    async reopen(id, findingId) {
      ws(id).reopen(findingId, 'You (sample)', new Date().toISOString());
    },
    editSource(id, sourceId, text) {
      ws(id).editSource(sourceId, text, new Date().toISOString());
    },
    updateInitiative(id, patch) {
      ws(id).updateInitiative(patch);
    },
    resetSample(id) {
      ws(id).reset();
    },
  };
}

// ---------------------------------------------------------------- live
const bridge = () => import('@forge/bridge');

async function call<T extends object>(fn: string, payload?: unknown): Promise<T> {
  let res: ({ ok: true } & T) | ApiFailure;
  try {
    const { invoke } = await bridge();
    res = (await invoke(fn, payload as Record<string, unknown>)) as ({ ok: true } & T) | ApiFailure;
  } catch {
    throw new ApiError('transient', 'Could not reach Dateline. Check your connection and try again.');
  }
  if (!res || (res as ApiFailure).ok === false) {
    const f = res as ApiFailure;
    throw new ApiError(f?.kind ?? 'transient', f?.message ?? 'Request failed', f?.traceId);
  }
  return res as T;
}

/** Link back to this app's page in Jira. Only Forge's own context is used, and the server checks the site again. */
async function deepLink(): Promise<string> {
  try {
    const { view } = await bridge();
    const ctx = (await view.getContext()) as { siteUrl?: string; localId?: string };
    // localId looks like ari:cloud:ecosystem::extension/<app id>/<environment id>/static/<module key>
    const ids = /extension\/([0-9a-f-]{36})\/([0-9a-f-]{36})\//.exec(ctx.localId ?? '');
    const site = (ctx.siteUrl ?? '').replace(/\/$/, '');
    return ids && site ? `${site}/jira/apps/${ids[1]}/${ids[2]}` : site;
  } catch {
    return '';
  }
}

export function createLiveBackend(): Backend {
  return {
    mode: 'live',
    async init() {
      const { data } = await call<{ data: Bootstrap }>('bootstrap');
      return { initiatives: data.initiatives.map((s) => ({ id: s.initiative.id, name: s.initiative.fullName })), isAdmin: data.isAdmin, confluence: data.confluence, accountId: data.accountId, siteUrl: data.siteUrl, stored: data.initiatives };
    },
    async check(id) {
      const { result } = await call<{ result: CheckResponse }>('check', { initiativeId: id });
      return { initiative: result.initiative, sources: result.sources, evaluation: result.evaluation, records: result.records, followUps: result.followUps, snapshot: result.snapshot, checkedAt: result.checkedAt, persisted: result.persisted };
    },
    async preview(id, overrides, snapshot) {
      const { response } = await call<{ response: PreviewResponse }>('preview', { initiativeId: id, overrides, snapshot });
      return { preview: response.preview, stale: response.stale };
    },
    async prepareFollowUp(id, findingId, opts) {
      const { prepared } = await call<{ prepared: PrepareFollowUpResponse }>('prepareFollowUp', { initiativeId: id, findingId, link: await deepLink(), ...opts });
      return prepared;
    },
    async createFollowUp(input) {
      const { result } = await call<{ result: CreateFollowUpResponse }>('createFollowUp', { ...input, link: await deepLink() });
      return result;
    },
    async reconcileFollowUp(id, token) {
      const { result } = await call<{ result: CreateFollowUpResponse | { followUp: null; reused: false } }>('reconcileFollowUp', { initiativeId: id, token });
      return result;
    },
    async dismiss(id, findingId, reason) {
      await call('dismissFinding', { initiativeId: id, findingId, reason });
    },
    async reopen(id, findingId) {
      await call('reopenFinding', { initiativeId: id, findingId });
    },
    async searchIssues(q) {
      return (await call<{ hits: IssueHit[] }>('searchIssues', { query: q })).hits;
    },
    async searchPages(q) {
      return (await call<{ hits: PageHit[] }>('searchPages', { query: q })).hits;
    },
    async saveInitiative(payload) {
      return (await call<{ initiative: StoredInitiative }>('saveInitiative', payload)).initiative;
    },
    async deleteInitiative(id) {
      await call('deleteInitiative', { initiativeId: id });
    },
  };
}

/** True when running inside a Forge iframe (the bridge answers). */
export async function insideForge(): Promise<boolean> {
  // The Forge Custom UI iframe has the bridge injected. Never import the bridge elsewhere: it throws on load.
  if (typeof window === 'undefined' || !('__bridge' in window)) return false;
  try {
    const { view } = await bridge();
    await Promise.race([view.getContext(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1500))]);
    return true;
  } catch {
    return false;
  }
}
