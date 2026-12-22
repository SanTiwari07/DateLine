import { describe, expect, it } from 'vitest';
import { buildChecklist, buildFindingsCsv, buildReportMarkdown, csvEscape, verdictOf } from '../static/dateline/src/insights';
import { buildRows } from '../static/dateline/src/selectors';
import { segments } from '../static/dateline/src/Sources';
import { createSampleBackend } from '../static/dateline/src/backend';
import { hashToRoute, routeToHash } from '../static/dateline/src/app-state';

async function orion() {
  const b = createSampleBackend();
  return b.check('orion');
}
const fmt = (iso?: string) => (iso ? 'T' : 'never');

describe('insights', () => {
  it('Orion verdict is Hold with the exact counts and a checklist that points at real findings', async () => {
    const d = await orion();
    const v = verdictOf(d, fmt);
    expect(v.tone).toBe('conflict');
    expect(v.label).toBe('Hold');
    expect(v.sentence).toContain('2 customer-facing promises');
    expect(v.sentence).toContain('Legal sign-off is still pending');
    const list = buildChecklist(d);
    expect(list.filter((c) => c.tone === 'ok').map((c) => c.id)).toEqual(expect.arrayContaining(['baseline', 'coverage', 'review']));
    expect(list.filter((c) => c.tone === 'bad')).toHaveLength(2);
    expect(list.find((c) => c.id.startsWith('g-'))?.tone).toBe('wait');
  });

  it('the report states what was compared, quotes sources, lists ignored dates, and disclaims approval', async () => {
    const d = await orion();
    const md = buildReportMarkdown(d, true, fmt);
    expect(md).toContain('# Pre-send brief: Orion Plus (India)');
    expect(md).toContain('Sample workspace');
    expect(md).toContain('**Marketing:** 15 Jan 2027 (differs from baseline)');
    expect(md).toContain('Orion Plus launches in India on 15 January 2027.');
    expect(md).toContain('## Deliberately ignored');
    expect(md).toContain('12 January 2027');
    expect(md).toMatch(/not a launch approval/);
  });

  it('CSV neutralizes spreadsheet formulas and quotes commas', () => {
    expect(csvEscape('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvEscape('+1')).toBe("'+1");
    expect(csvEscape('a,b')).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
  });

  it('findings CSV has one row per finding with a header', async () => {
    const d = await orion();
    const csv = buildFindingsCsv(buildRows(d));
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('id,type,title,state,mandatory,teams,affected_commitments,summary');
    expect(lines).toHaveLength(3);
  });

  it('an incomplete check never reads as aligned', async () => {
    const d = await orion();
    const broken = { ...d, evaluation: { ...d.evaluation, coverage: { ...d.evaluation.coverage, complete: false, unreadableCount: 1, read: d.evaluation.coverage.selected - 1 }, allConfiguredChecksPassed: false } };
    expect(verdictOf(broken, fmt).tone).toBe('check');
    expect(buildChecklist(broken).find((c) => c.id === 'coverage')?.tone).toBe('bad');
  });

  it('source highlighting splits text at claim and exclusion spans without losing characters', async () => {
    const d = await orion();
    const s = d.sources.find((x) => x.id === 'ops')!;
    const claims = d.evaluation.claims.filter((c) => c.sourceId === s.id);
    const segs = segments(s.text, claims, []);
    expect(segs.map((g) => g.text).join('')).toBe(s.text);
    expect(segs.some((g) => g.kind === 'claim' && g.text.includes('22 January 2027'))).toBe(true);
    const sup = d.sources.find((x) => x.id === 'support')!;
    const ex = d.evaluation.exclusions.filter((x) => x.sourceId === sup.id);
    const segs2 = segments(sup.text, [], ex);
    expect(segs2.map((g) => g.text).join('')).toBe(sup.text);
    expect(segs2.some((g) => g.kind === 'ign')).toBe(true);
  });

  it('routes round-trip through the URL hash and reject unknown pages', () => {
    const r = { tab: 'findings' as const, findingId: 'a/b c', section: 'impact' as const };
    expect(hashToRoute(routeToHash(r))).toEqual(r);
    expect(hashToRoute('#/nope')).toBeUndefined();
    expect(hashToRoute('#/lab')).toEqual({ tab: 'lab', findingId: undefined, section: undefined });
  });
});
