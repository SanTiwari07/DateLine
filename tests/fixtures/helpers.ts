import { evaluate } from '../../src/domain';
import type { Initiative, SourceDoc, SourceRole } from '../../src/domain';

export const NOW = '2026-12-20T12:00:00.000Z';

export const baseInit = (over: Partial<Initiative> = {}): Initiative => ({
  id: 't',
  name: 'Zeta',
  fullName: 'Zeta',
  release: 'Zeta',
  region: 'India',
  cohort: 'all',
  milestone: 'launch',
  audience: 'Customers',
  timezone: 'UTC',
  dateLocale: 'DMY',
  decisionQuestion: 'Can we announce Zeta?',
  nameSafeForWiderAudience: true,
  gates: [],
  ...over,
});

export const mk = (id: string, role: SourceRole, text: string, extra: Partial<SourceDoc> = {}): SourceDoc => ({
  id,
  product: 'sample',
  title: `Doc ${id}`,
  team: `Team ${id}`,
  role,
  text,
  status: 'active',
  revision: 'r1',
  observedAt: NOW,
  modifiedAt: '2026-12-18T00:00:00.000Z',
  mappingConfirmed: true,
  ...extra,
});

export const run = (sources: SourceDoc[], init: Partial<Initiative> = {}) => evaluate(baseInit({ baselineSourceId: sources.find((s) => s.role === 'baseline')?.id, ...init }), sources, { now: NOW });
export const rules = (ev: ReturnType<typeof run>) => ev.findings.map((f) => f.rule).sort();
