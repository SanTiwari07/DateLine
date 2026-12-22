import api, { route } from '@forge/api';
import type { IssueHit, ProjectOption, SourceRef } from '../contract';
import type { SourceDoc } from '../domain/types';
import { parseAdfValue } from './adf';
import { ConnectorError, kindForStatus, withReadRetry } from './errors';

type Fetcher = ReturnType<typeof api.asUser>;

const jiraGet = async <T,>(user: Fetcher, path: ReturnType<typeof route>, parse: (j: unknown) => T): Promise<T> =>
  withReadRetry(() => user.requestJira(path, { headers: { Accept: 'application/json' } }), parse);

interface RawIssue {
  id: string;
  key: string;
  fields: { summary?: string; description?: unknown; updated?: string; status?: { name?: string }; project?: { key?: string } };
}

export function adfDoc(paragraphs: string[]): unknown {
  return { type: 'doc', version: 1, content: paragraphs.map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })) };
}

export async function searchIssues(user: Fetcher, query: string): Promise<IssueHit[]> {
  const q = query.trim().replace(/["\\]/g, ' ');
  if (!q) return [];
  const jql = /^[A-Za-z][A-Za-z0-9]+-\d+$/.test(q) ? `key = "${q.toUpperCase()}"` : `text ~ "${q}*" ORDER BY updated DESC`;
  const body = JSON.stringify({ jql, maxResults: 15, fields: ['summary', 'status', 'project'] });
  return withReadRetry(
    () => user.requestJira(route`/rest/api/3/search/jql`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body }),
    (j) => ((j as { issues?: RawIssue[] }).issues ?? []).map((i) => ({ id: i.id, key: i.key, summary: i.fields.summary ?? '', project: i.fields.project?.key ?? '', status: i.fields.status?.name ?? '' })),
  );
}

export async function readIssue(user: Fetcher, ref: SourceRef, siteUrl: string, observedAt: string): Promise<SourceDoc | 'unreadable'> {
  try {
    const raw = await jiraGet(user, route`/rest/api/3/issue/${ref.id}?fields=summary,description,updated,status,project`, (j) => j as RawIssue);
    const summary = raw.fields.summary ?? '';
    const desc = parseAdfValue(raw.fields.description);
    const updated = raw.fields.updated ?? '';
    return {
      id: ref.id,
      product: 'jira',
      key: raw.key,
      title: `${raw.key} ${summary}`.trim(),
      team: ref.team,
      role: ref.role,
      text: [summary, desc].filter(Boolean).join('\n'), // due date and other fields are never included
      status: 'active',
      revision: updated || 'unknown',
      modifiedAt: updated ? new Date(updated).toISOString() : undefined,
      observedAt,
      url: `${siteUrl}/browse/${raw.key}`,
      mappingConfirmed: ref.mappingConfirmed,
      region: ref.region,
      cohort: ref.cohort,
    };
  } catch (e) {
    if (e instanceof ConnectorError && (e.kind === 'authorization' || e.kind === 'not-found')) return 'unreadable';
    throw e;
  }
}

export async function myPermission(user: Fetcher, permission: string): Promise<boolean> {
  return jiraGet(user, route`/rest/api/3/mypermissions?permissions=${permission}`, (j) => !!(j as { permissions?: Record<string, { havePermission?: boolean }> }).permissions?.[permission]?.havePermission);
}

export async function listCreatableProjects(user: Fetcher): Promise<ProjectOption[]> {
  const projects = await jiraGet(user, route`/rest/api/3/project/search?action=create&maxResults=20&orderBy=name`, (j) => ((j as { values?: Array<{ key: string; name: string; id: string }> }).values ?? []));
  const out: ProjectOption[] = [];
  for (const p of projects.slice(0, 20)) {
    const types = await jiraGet(user, route`/rest/api/3/issue/createmeta/${p.key}/issuetypes`, (j) => {
      const r = j as { issueTypes?: Array<{ id: string; name: string; subtask?: boolean }>; values?: Array<{ id: string; name: string; subtask?: boolean }> };
      return (r.issueTypes ?? r.values ?? []).filter((t) => !t.subtask).map((t) => ({ id: t.id, name: t.name }));
    }).catch(() => []);
    if (types.length > 0) out.push({ key: p.key, name: p.name, issueTypes: types });
  }
  return out;
}

/** Names of required fields (other than the ones we fill) so the UI can say the destination is unsupported. */
export async function unsupportedRequiredFields(user: Fetcher, projectKey: string, issueTypeId: string): Promise<string[]> {
  const handled = new Set(['summary', 'description', 'project', 'issuetype', 'reporter', 'labels', 'assignee']);
  return jiraGet(user, route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes/${issueTypeId}`, (j) => {
    const fields = ((j as { fields?: Array<{ fieldId: string; name: string; required: boolean; hasDefaultValue?: boolean }>; values?: Array<{ fieldId: string; name: string; required: boolean; hasDefaultValue?: boolean }> }).fields ?? (j as { values?: Array<{ fieldId: string; name: string; required: boolean; hasDefaultValue?: boolean }> }).values ?? []);
    return fields.filter((f) => f.required && !f.hasDefaultValue && !handled.has(f.fieldId)).map((f) => f.name);
  });
}

export interface CreatedIssue {
  id: string;
  key: string;
}

/** A single POST. Never retried here: the caller owns idempotency and reconciliation. */
export async function createIssue(user: Fetcher, input: { projectKey: string; issueTypeId: string; summary: string; paragraphs: string[]; labels: string[]; assigneeId?: string }): Promise<CreatedIssue> {
  const fields: Record<string, unknown> = {
    project: { key: input.projectKey },
    issuetype: { id: input.issueTypeId },
    summary: input.summary,
    description: adfDoc(input.paragraphs),
    labels: input.labels,
  };
  if (input.assigneeId) fields.assignee = { accountId: input.assigneeId };
  let res;
  try {
    res = await user.requestJira(route`/rest/api/3/issue`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ fields }) });
  } catch {
    throw new ConnectorError('uncertain-write', 'The request did not return, so the outcome is unknown.');
  }
  if (res.ok) return (await res.json()) as CreatedIssue;
  const kind = kindForStatus(res.status);
  if (res.status >= 500 || res.status === 429) throw new ConnectorError(res.status === 429 ? 'rate-limit' : 'uncertain-write', `Jira answered ${res.status}`, res.status);
  let detail = '';
  try {
    const j = (await res.json()) as { errors?: Record<string, string>; errorMessages?: string[] };
    detail = [...Object.values(j.errors ?? {}), ...(j.errorMessages ?? [])].join('; ');
  } catch {
    /* ignore */
  }
  throw new ConnectorError(kind, detail || `Jira refused the request (${res.status})`, res.status);
}

/** Reconciliation after an uncertain write: find an issue carrying the idempotency label. */
export async function findIssueByLabel(user: Fetcher, label: string): Promise<CreatedIssue | undefined> {
  const body = JSON.stringify({ jql: `labels = "${label.replace(/[^A-Za-z0-9-]/g, '')}"`, maxResults: 2, fields: ['summary'] });
  const hits = await withReadRetry(
    () => user.requestJira(route`/rest/api/3/search/jql`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body }),
    (j) => ((j as { issues?: Array<{ id: string; key: string }> }).issues ?? []),
  );
  return hits[0] ? { id: hits[0].id, key: hits[0].key } : undefined;
}

export async function assignableUsers(user: Fetcher, projectKey: string, query: string): Promise<{ accountId: string; name: string }[]> {
  return jiraGet(user, route`/rest/api/3/user/assignable/search?project=${projectKey}&query=${query}&maxResults=10`, (j) =>
    (j as Array<{ accountId: string; displayName: string; accountType?: string }>).filter((u) => u.accountType !== 'app').map((u) => ({ accountId: u.accountId, name: u.displayName })),
  );
}
