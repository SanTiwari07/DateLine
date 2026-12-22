import { describe, expect, it } from 'vitest';
import { ATLAS, NIMBUS, ORION, SampleWorkspace, evaluate, preview } from '../src/domain';
import type { SourceDoc } from '../src/domain';

const NOW = '2026-12-20T12:00:00.000Z';
const clone = <T,>(x: T): T => structuredClone(x);
const deepFreeze = <T,>(o: T): T => {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
  }
  return o;
};

describe('Orion initial scan', () => {
  const ev = evaluate(ORION.initiative, ORION.sources, { now: NOW });
  it('produces exactly two open findings', () => {
    expect(ev.findings.map((f) => f.rule).sort()).toEqual(['date', 'readiness']);
  });
  it('groups the date conflict over Marketing and Sales, counted once each', () => {
    const f = ev.findings.find((x) => x.rule === 'date')!;
    expect(f.affected.map((a) => a.team).sort()).toEqual(['Marketing', 'Sales']);
    expect(f.title).toBe('Customer launch dates disagree');
  });
  it('support training and the archived plan create no live conflicts', () => {
    const f = ev.findings.find((x) => x.rule === 'date')!;
    expect(f.sourceIds).not.toContain('support');
    expect(f.sourceIds).not.toContain('old');
    const reasons = ev.exclusions.map((e) => `${e.sourceId}:${e.category}`);
    expect(reasons).toContain('support:different-milestone');
    expect(reasons).toContain('old:superseded');
  });
  it('legal readiness is mandatory and separate', () => {
    const g = ev.findings.find((x) => x.rule === 'readiness')!;
    expect(g.mandatory).toBe(true);
    expect(ev.gates[0]!.state).toBe('pending');
  });
  it('never claims all checks passed', () => expect(ev.allConfiguredChecksPassed).toBe(false));
  it('highlights the exact conflicting span', () => {
    const mkt = ev.claims.find((c) => c.sourceId === 'mkt' && c.kind === 'date')!;
    expect(mkt.span.text).toBe('15 January 2027');
    expect(ORION.sources.find((s) => s.id === 'mkt')!.text.slice(mkt.span.start, mkt.span.end)).toBe('15 January 2027');
  });
});

describe('Orion preview', () => {
  const frozen = deepFreeze(clone(ORION));
  it('baseline to 15 January clears the date finding and leaves Legal', () => {
    const p = preview(frozen.initiative, frozen.sources, { baselineDate: '2027-01-15' }, { now: NOW });
    expect(p.wouldAgree.map((c) => c.team).sort()).toEqual(['Marketing', 'Sales']);
    expect(p.stillDisagree).toHaveLength(0);
    expect(p.clearedFindingIds.some((id) => id.startsWith('date:'))).toBe(true);
    expect(p.stillRequired.map((g) => g.label)).toEqual(['Legal sign-off']);
    expect(p.persisted).toBe(false);
  });
  it('baseline to 18 January leaves both promises disagreeing', () => {
    const p = preview(frozen.initiative, frozen.sources, { baselineDate: '2027-01-18' }, { now: NOW });
    expect(p.stillDisagree).toHaveLength(2);
    expect(p.wouldAgree).toHaveLength(0);
    expect(p.stillRequired).toHaveLength(1);
  });
  it('keeping 22 January and revising Marketing alone leaves the finding open', () => {
    const p = preview(frozen.initiative, frozen.sources, { commitmentDates: { mkt: '2027-01-22' } }, { now: NOW });
    expect(p.wouldAgree.map((c) => c.team)).toEqual(['Marketing']);
    expect(p.stillDisagree.map((c) => c.team)).toEqual(['Sales']);
    expect(p.remainingFindingIds.some((id) => id.startsWith('date:'))).toBe(true);
  });
  it('does not mutate inputs (frozen) and is reversible', () => {
    const before = JSON.stringify(evaluate(frozen.initiative, frozen.sources, { now: NOW }).findings.map((f) => f.id));
    preview(frozen.initiative, frozen.sources, { baselineDate: '2027-01-15' }, { now: NOW });
    expect(JSON.stringify(evaluate(frozen.initiative, frozen.sources, { now: NOW }).findings.map((f) => f.id))).toBe(before);
  });
});

describe('Orion lifecycle with real rechecks', () => {
  it('follow-up leaves both findings open, edit verifies date, approval verifies all, Sales change reopens', () => {
    const ws = new SampleWorkspace(ORION);
    ws.check(NOW);
    const dateId = Object.keys(ws.records).find((k) => k.startsWith('date:'))!;
    const fu = ws.simulateTask(dateId, 'Review the Orion launch date', 'Test', NOW, 'tok-1');
    expect(fu.issueKey).toMatch(/^SAMPLE-/);
    expect(ws.simulateTask(dateId, 'again', 'Test', NOW, 'tok-1')).toBe(fu); // idempotent
    ws.check('2026-12-20T12:05:00.000Z');
    expect(Object.values(ws.records).every((r) => r.state === 'open')).toBe(true);

    ws.editSource('ops', 'Orion Plus will be available in India on 15 January 2027.\nConfirmed general availability date.', '2026-12-20T13:00:00.000Z');
    const ev2 = ws.check('2026-12-20T13:01:00.000Z');
    expect(ev2.findings).toHaveLength(1);
    expect(ws.records[dateId]!.state).toBe('verified');
    expect(ev2.allConfiguredChecksPassed).toBe(false);
    const ver = ws.records[dateId]!.events.find((e) => e.kind === 'agreement-verified')!;
    expect(ver.before!.join()).toContain('22 Jan 2027');
    expect(ver.after!.join()).toContain('15 Jan 2027');

    ws.editSource('legal', 'Legal sign-off is required before the India announcement.\nDecision approved.', '2026-12-20T14:00:00.000Z');
    const ev3 = ws.check('2026-12-20T14:01:00.000Z');
    expect(ev3.findings).toHaveLength(0);
    expect(ev3.allConfiguredChecksPassed).toBe(true);
    expect(ev3.coverage.complete).toBe(true);

    ws.editSource('sales', 'Tell customers in India that Orion Plus launches on 18 January 2027.', '2026-12-21T09:00:00.000Z');
    const ev4 = ws.check('2026-12-21T09:01:00.000Z');
    expect(ev4.findings.map((f) => f.rule)).toEqual(['date']);
    expect(ws.records[dateId]!.state).toBe('open');
    const kinds = ws.records[dateId]!.events.map((e) => e.kind);
    expect(kinds).toContain('agreement-verified');
    expect(kinds).toContain('recurred');
  });

  it('rescan does not duplicate findings', () => {
    const ws = new SampleWorkspace(ORION);
    ws.check(NOW);
    ws.check(NOW);
    expect(Object.keys(ws.records)).toHaveLength(2);
  });

  it('a deleted record is insufficient evidence, never agreement', () => {
    const ws = new SampleWorkspace(ORION);
    ws.check(NOW);
    ws.sources = ws.sources.filter((s) => s.id !== 'sales');
    const ev = ws.check(NOW);
    const dateId = Object.keys(ws.records).find((k) => k.startsWith('date:'))!;
    expect(ev.findings.some((f) => f.rule === 'date')).toBe(true); // Marketing still disagrees
    ws.sources = ws.sources.filter((s) => s.id !== 'mkt');
    ws.check(NOW);
    expect(ws.records[dateId]!.state).toBe('insufficient-evidence');
  });

  it('dismissal applies to that evidence version only', () => {
    const ws = new SampleWorkspace(ORION);
    ws.check(NOW);
    const dateId = Object.keys(ws.records).find((k) => k.startsWith('date:'))!;
    expect(() => ws.dismiss(dateId, '  ', 'T', NOW)).toThrow();
    ws.dismiss(dateId, 'Known, accepted', 'T', NOW);
    ws.check(NOW);
    expect(ws.records[dateId]!.state).toBe('dismissed');
    ws.editSource('sales', 'Tell customers in India that Orion Plus launches on 19 January 2027.', NOW);
    ws.check(NOW);
    expect(ws.records[dateId]!.state).toBe('open');
  });
});

describe('Other scenarios share the same engine', () => {
  it('Atlas: requirement conflict and ownership conflict, pilot excluded', () => {
    const ev = evaluate(ATLAS.initiative, ATLAS.sources, { now: NOW });
    expect(ev.findings.map((f) => f.rule).sort()).toEqual(['ownership', 'requirement']);
    expect(ev.exclusions.some((e) => e.sourceId === 'pilot' && e.category === 'different-cohort')).toBe(true);
    expect(ev.exclusions.some((e) => e.sourceId === 'pilot' && e.category === 'contributor')).toBe(true);
  });
  it('Atlas: changing the owner resolves ownership only', () => {
    const src = ATLAS.sources.map((s) => (s.id === 'plan' ? { ...s, text: s.text.replace('Partner Success', 'Enablement') } : s));
    const ev = evaluate(ATLAS.initiative, src, { now: NOW });
    expect(ev.findings.map((f) => f.rule)).toEqual(['requirement']);
    expect(ev.satisfied.some((s) => s.rule === 'ownership')).toBe(true);
  });
  it('Atlas: requirement agreement across records passes all checks', () => {
    const src = ATLAS.sources.map((s) => (s.id === 'plan' ? { ...s, text: 'Partner certification is required for the Atlas rollout in EMEA.\nAccountable owner for partner onboarding: Enablement.' } : s));
    const ev = evaluate(ATLAS.initiative, src, { now: NOW });
    expect(ev.findings).toHaveLength(0);
    expect(ev.allConfiguredChecksPassed).toBe(true);
  });
  it('Nimbus: month-first locale, one affected commitment, approved gate satisfied', () => {
    const ev = evaluate(NIMBUS.initiative, NIMBUS.sources, { now: NOW });
    expect(ev.baseline!.value).toBe('2027-03-09');
    expect(ev.findings.map((f) => f.rule)).toEqual(['date']);
    expect(ev.findings[0]!.affected).toHaveLength(1);
    expect(ev.gates[0]!.state).toBe('approved');
    expect(ev.exclusions.some((e) => e.sourceId === 'us' && e.category === 'different-region')).toBe(true);
  });
  it('names and ids never drive a rule: rename everything, same result', () => {
    const rename = (s: SourceDoc, i: number): SourceDoc => ({ ...s, id: `zz${i}`, title: `Doc ${i}`, team: `Team ${i}`, key: `K-${i}` });
    const map = new Map(ORION.sources.map((s, i) => [s.id, `zz${i}`]));
    const init = clone(ORION.initiative);
    init.baselineSourceId = map.get('ops');
    init.gates[0]!.sourceId = map.get('legal')!;
    const ev = evaluate(init, ORION.sources.map(rename), { now: NOW });
    expect(ev.findings.map((f) => f.rule).sort()).toEqual(['date', 'readiness']);
    expect(ev.findings.find((f) => f.rule === 'date')!.affected).toHaveLength(2);
  });
});
