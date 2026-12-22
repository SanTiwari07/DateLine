import api, { route } from '@forge/api';
import type { PageHit, SourceRef } from '../contract';
import type { SourceDoc } from '../domain/types';
import { parseAdfValue } from './adf';
import { ConnectorError, withReadRetry } from './errors';

type Fetcher = ReturnType<typeof api.asUser>;

export async function confluenceStatus(user: Fetcher): Promise<'connected' | 'not-connected' | 'unknown'> {
  try {
    const res = await user.requestConfluence(route`/wiki/api/v2/pages?limit=1`, { headers: { Accept: 'application/json' } });
    if (res.ok) return 'connected';
    if (res.status === 404 || res.status === 403 || res.status === 401) return 'not-connected';
    return 'unknown';
  } catch {
    return 'not-connected';
  }
}

export async function searchPages(user: Fetcher, query: string): Promise<PageHit[]> {
  const q = query.trim().replace(/["\\]/g, ' ');
  if (!q) return [];
  const cql = `type = page AND title ~ "${q}" ORDER BY lastmodified DESC`;
  return withReadRetry(
    () => user.requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=15`, { headers: { Accept: 'application/json' } }),
    (j) => ((j as { results?: Array<{ content?: { id: string; title: string; space?: { name?: string } }; title?: string }> }).results ?? []).filter((r) => r.content?.id).map((r) => ({ id: r.content!.id, title: r.content!.title ?? r.title ?? '', space: r.content!.space?.name ?? '' })),
  );
}

interface RawPage {
  id: string;
  title: string;
  status?: string;
  version?: { number?: number; createdAt?: string };
  body?: { atlas_doc_format?: { value?: string } };
  _links?: { webui?: string; base?: string };
}

const SUPERSEDED_RE = /\b(superseded|archived|obsolete|deprecated)\b/i;

export async function readPage(user: Fetcher, ref: SourceRef, siteUrl: string, observedAt: string): Promise<SourceDoc | 'unreadable'> {
  try {
    const raw = await withReadRetry(
      () => user.requestConfluence(route`/wiki/api/v2/pages/${ref.id}?body-format=atlas_doc_format`, { headers: { Accept: 'application/json' } }),
      (j) => j as RawPage,
    );
    const body = parseAdfValue(raw.body?.atlas_doc_format?.value);
    const head = `${raw.title}\n${body.slice(0, 200)}`;
    const status: SourceDoc['status'] = raw.status === 'archived' || /^\s*\[?(superseded|archived)/i.test(raw.title) ? 'archived' : SUPERSEDED_RE.test(head) && /\b(this (?:plan|page|document) is (?:now )?(?:superseded|obsolete|archived))\b/i.test(body) ? 'superseded' : 'active';
    return {
      id: ref.id,
      product: 'confluence',
      title: raw.title,
      team: ref.team,
      role: ref.role,
      text: body,
      status,
      revision: String(raw.version?.number ?? 'unknown'),
      modifiedAt: raw.version?.createdAt,
      observedAt,
      url: raw._links?.webui ? `${siteUrl}/wiki${raw._links.webui}` : undefined,
      mappingConfirmed: ref.mappingConfirmed,
      region: ref.region,
      cohort: ref.cohort,
    };
  } catch (e) {
    if (e instanceof ConnectorError && (e.kind === 'authorization' || e.kind === 'not-found')) return 'unreadable';
    throw e;
  }
}
