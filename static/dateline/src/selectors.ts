import type { Finding, FindingRecord, FollowUp, RuleId } from '../../../src/domain';
import type { WorkspaceData } from './backend';
import type { Filters } from './app-state';

export const RULE_LABEL: Record<RuleId, string> = {
  date: 'Date conflict',
  readiness: 'Readiness check',
  approval: 'Approval',
  ownership: 'Ownership',
  requirement: 'Requirement',
  scope: 'Scope',
  dependency: 'Dependency',
  decision: 'Decision',
};

export type Workflow = 'Open' | 'In progress' | 'Verified' | 'Dismissed' | 'Needs verification';

export interface Row {
  id: string;
  rule: RuleId;
  title: string;
  summary: string;
  teams: string[];
  mandatory: boolean;
  finding?: Finding;
  record?: FindingRecord;
  followUp?: FollowUp;
  workflow: Workflow;
  lastChange: string;
  affectedCount: number;
}

export function buildRows(d: WorkspaceData): Row[] {
  const fus = new Map(d.followUps.filter((f) => f.status === 'created').map((f) => [f.findingId, f]));
  const rows: Row[] = [];
  const seen = new Set<string>();
  for (const f of d.evaluation.findings) {
    seen.add(f.id);
    const rec = d.records[f.id];
    const fu = fus.get(f.id);
    const workflow: Workflow = rec?.state === 'dismissed' ? 'Dismissed' : rec?.state === 'insufficient-evidence' ? 'Needs verification' : fu ? 'In progress' : 'Open';
    rows.push({ id: f.id, rule: f.rule, title: f.title, summary: f.summary, teams: f.teams, mandatory: f.mandatory, finding: f, record: rec, followUp: fu, workflow, lastChange: rec?.events[rec.events.length - 1]?.at ?? d.checkedAt, affectedCount: f.affected.length });
  }
  for (const rec of Object.values(d.records)) {
    if (seen.has(rec.id)) continue;
    const workflow: Workflow = rec.state === 'verified' ? 'Verified' : rec.state === 'dismissed' ? 'Dismissed' : 'Needs verification';
    rows.push({ id: rec.id, rule: rec.rule, title: rec.title, summary: rec.events[rec.events.length - 1]?.note ?? '', teams: [], mandatory: rec.rule === 'readiness' || rec.rule === 'approval', record: rec, followUp: fus.get(rec.id), workflow, lastChange: rec.events[rec.events.length - 1]?.at ?? rec.lastCheckedAt, affectedCount: 0 });
  }
  return rows;
}

const WORKFLOW_ORDER: Record<Workflow, number> = { Open: 0, 'In progress': 1, 'Needs verification': 2, Dismissed: 3, Verified: 4 };

export function applyFilters(rows: Row[], f: Filters): Row[] {
  const q = f.q.trim().toLowerCase();
  let out = rows.filter((r) => {
    if (f.rule && r.rule !== f.rule) return false;
    if (f.team && !r.teams.includes(f.team)) return false;
    if (f.state && r.workflow !== f.state) return false;
    if (q && !`${r.title} ${r.summary} ${r.teams.join(' ')} ${RULE_LABEL[r.rule]}`.toLowerCase().includes(q)) return false;
    return true;
  });
  out = [...out].sort((a, b) => {
    if (f.sort === 'title') return a.title.localeCompare(b.title);
    if (f.sort === 'type') return RULE_LABEL[a.rule].localeCompare(RULE_LABEL[b.rule]);
    if (f.sort === 'changed') return b.lastChange.localeCompare(a.lastChange);
    return WORKFLOW_ORDER[a.workflow] - WORKFLOW_ORDER[b.workflow] || Number(b.mandatory) - Number(a.mandatory) || b.affectedCount - a.affectedCount || a.id.localeCompare(b.id);
  });
  return out;
}

export const TEAM_OPTIONS = (rows: Row[]) => [...new Set(rows.flatMap((r) => r.teams))].sort();

export function workflowTone(w: Workflow): 'conflict' | 'check' | 'ok' | 'info' | 'neutral' {
  return w === 'Open' ? 'conflict' : w === 'In progress' ? 'info' : w === 'Verified' ? 'ok' : w === 'Needs verification' ? 'check' : 'neutral';
}
