// Pure helpers shared by the dashboard, checklist and report. No React, no I/O.
import { daysBetween, formatIso } from '../../../src/domain';
import type { WorkspaceData } from './backend';
import type { Route } from './app-state';
import { RULE_LABEL, buildRows } from './selectors';
import type { Row } from './selectors';

export type VerdictTone = 'conflict' | 'ok' | 'check';

export interface Verdict {
  tone: VerdictTone;
  label: string; // short chip text
  headline: string;
  sentence: string;
}

export function verdictOf(d: WorkspaceData, fmt: (iso?: string) => string): Verdict {
  const ev = d.evaluation;
  const dateFinding = ev.findings.find((f) => f.rule === 'date');
  if (!ev.coverage.complete) {
    return {
      tone: 'check',
      label: 'Incomplete',
      headline: 'Check incomplete',
      sentence: `${ev.coverage.unreadableCount} of ${ev.coverage.selected} selected sources could not be read, so this result is not complete. Nothing is described as aligned.`,
    };
  }
  if (ev.allConfiguredChecksPassed) {
    return {
      tone: 'ok',
      label: 'Checks passed',
      headline: 'All configured checks passed',
      sentence: `Every configured check passed for ${ev.scope} across ${ev.coverage.read} sources at ${fmt(ev.checkedAt)}. This is not permission to launch.`,
    };
  }
  if (ev.findings.length > 0) {
    const parts = [
      dateFinding ? `${dateFinding.affected.length} customer-facing ${dateFinding.affected.length === 1 ? 'promise carries' : 'promises carry'} a date that differs from the baseline.` : '',
      ...ev.findings.filter((f) => f.gateId).map((f) => {
        const g = ev.gates.find((x) => x.gateId === f.gateId);
        return `${g?.label} is still ${g?.state}.`;
      }),
      ...(dateFinding ? [] : ev.findings.filter((f) => !f.gateId).map((f) => f.summary)),
    ];
    return { tone: 'conflict', label: 'Hold', headline: 'Review before sending', sentence: parts.filter(Boolean).join(' ') };
  }
  return { tone: 'check', label: 'Not enough to compare', headline: 'Nothing to compare yet', sentence: ev.reviewItems[0]?.message ?? 'Add another source to compare.' };
}

export type CheckTone = 'ok' | 'bad' | 'wait';
export interface ChecklistItem {
  id: string;
  tone: CheckTone;
  title: string;
  sub: string;
  target: Route;
}

export function buildChecklist(d: WorkspaceData): ChecklistItem[] {
  const ev = d.evaluation;
  const dateFinding = ev.findings.find((f) => f.rule === 'date');
  const items: ChecklistItem[] = [];
  const team = (id: string) => d.sources.find((s) => s.id === id)?.team ?? 'Source';
  if (ev.baseline) {
    items.push({ id: 'baseline', tone: 'ok', title: `Baseline date is ${formatIso(ev.baseline.value)}`, sub: `Set by ${team(ev.baseline.sourceId)}`, target: { tab: 'timeline' } });
  } else {
    items.push({ id: 'baseline', tone: 'wait', title: 'No baseline date found', sub: 'Mark which record holds the delivery date in Settings.', target: { tab: 'settings' } });
  }
  for (const c of ev.commitments) {
    const target: Route = dateFinding ? { tab: 'findings', findingId: dateFinding.id, section: 'compare' } : { tab: 'timeline' };
    items.push(
      c.state === 'agrees'
        ? { id: `c-${c.claimId}`, tone: 'ok', title: `${c.team} matches the baseline`, sub: formatIso(c.value), target }
        : { id: `c-${c.claimId}`, tone: 'bad', title: `${c.team} promises ${formatIso(c.value)}`, sub: ev.baseline ? `${Math.abs(daysBetween(ev.baseline.value, c.value))} days ${daysBetween(ev.baseline.value, c.value) > 0 ? 'after' : 'before'} the baseline` : 'Differs from baseline', target },
    );
  }
  for (const g of ev.gates.filter((x) => x.blocksSending)) {
    const f = ev.findings.find((x) => x.gateId === g.gateId);
    const target: Route = f ? { tab: 'findings', findingId: f.id, section: 'compare' } : { tab: 'sources' };
    items.push({
      id: `g-${g.gateId}`,
      tone: g.state === 'approved' ? 'ok' : g.state === 'rejected' ? 'bad' : 'wait',
      title: `${g.label}: ${g.state === 'approved' ? 'approved' : g.state === 'rejected' ? 'rejected' : g.state === 'pending' ? 'still pending' : 'no decision recorded'}`,
      sub: 'Independent of dates',
      target,
    });
  }
  items.push(
    ev.coverage.complete
      ? { id: 'coverage', tone: 'ok', title: 'All selected sources were readable', sub: `${ev.coverage.read} of ${ev.coverage.selected} read`, target: { tab: 'sources' } }
      : { id: 'coverage', tone: 'bad', title: 'Some sources could not be read', sub: `${ev.coverage.read} of ${ev.coverage.selected} read with your permissions`, target: { tab: 'sources' } },
  );
  items.push(
    ev.reviewItems.length === 0
      ? { id: 'review', tone: 'ok', title: 'Nothing needs a person to interpret', sub: 'No ambiguous dates or unclear statuses', target: { tab: 'sources' } }
      : { id: 'review', tone: 'wait', title: `${ev.reviewItems.length} ${ev.reviewItems.length === 1 ? 'item needs' : 'items need'} a person to review`, sub: ev.reviewItems[0]?.message ?? '', target: { tab: 'sources' } },
  );
  return items;
}

export function csvEscape(v: string): string {
  // Neutralize spreadsheet formulas as well as quoting.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildFindingsCsv(rows: Row[]): string {
  const head = ['id', 'type', 'title', 'state', 'mandatory', 'teams', 'affected_commitments', 'summary'];
  const lines = rows.map((r) => [r.id, RULE_LABEL[r.rule], r.title, r.workflow, r.mandatory ? 'yes' : 'no', r.teams.join('; '), String(r.affectedCount), r.summary].map(csvEscape).join(','));
  return [head.join(','), ...lines].join('\n') + '\n';
}

export function buildReportMarkdown(d: WorkspaceData, sample: boolean, fmt: (iso?: string) => string): string {
  const ev = d.evaluation;
  const v = verdictOf(d, fmt);
  const rows = buildRows(d);
  const text = (id: string) => d.sources.find((s) => s.id === id);
  const out: string[] = [];
  out.push(`# Pre-send brief: ${d.initiative.fullName} (${d.initiative.region})`);
  out.push('');
  if (sample) out.push('> Sample workspace: synthetic records, real engine. Not a Jira or Confluence record.', '');
  out.push(`**Decision:** ${d.initiative.decisionQuestion}`);
  out.push(`**Status:** ${v.headline}. ${v.sentence}`);
  out.push(`**Checked:** ${fmt(ev.checkedAt)} · ${ev.coverage.read} of ${ev.coverage.selected} sources read${ev.coverage.complete ? '' : ' (incomplete)'}`);
  out.push('');
  out.push('## What each team has recorded', '');
  if (ev.baseline) out.push(`- **${text(ev.baseline.sourceId)?.team ?? 'Baseline'} (baseline):** ${formatIso(ev.baseline.value)}`);
  for (const c of ev.commitments) out.push(`- **${c.team}:** ${formatIso(c.value)} (${c.state === 'agrees' ? 'matches baseline' : 'differs from baseline'})`);
  for (const g of ev.gates) out.push(`- **${g.label}:** ${g.state}${g.blocksSending ? ' (blocks sending)' : ''}`);
  out.push('');
  out.push('## Open findings', '');
  const open = rows.filter((r) => r.workflow === 'Open' || r.workflow === 'In progress' || r.workflow === 'Needs verification');
  if (open.length === 0) out.push('None.');
  for (const r of open) {
    out.push(`### ${r.title}`, `${RULE_LABEL[r.rule]} · ${r.workflow}${r.mandatory ? ' · mandatory' : ''}`, '', r.summary, '');
    for (const w of r.finding?.whyFlagged ?? []) out.push(`- ${w}`);
    for (const a of r.finding?.affected ?? []) {
      const cl = ev.claims.find((c) => c.id === a.claimId);
      if (cl) out.push(`- ${a.team}: "${cl.sentence.text.trim()}"`);
    }
    out.push('');
  }
  const verified = rows.filter((r) => r.workflow === 'Verified');
  if (verified.length) {
    out.push('## Verified by recheck', '');
    for (const r of verified) out.push(`- ${r.title}`);
    out.push('');
  }
  if (ev.exclusions.length) {
    out.push('## Deliberately ignored', '');
    for (const x of ev.exclusions) out.push(`- "${x.span.text}" in ${text(x.sourceId)?.team ?? 'a source'}: ${x.reason}`);
    out.push('');
  }
  out.push('---', 'This brief lists what Dateline compared and when. It is not a launch approval; that decision stays with the people accountable for it.', '');
  return out.join('\n');
}

export function download(name: string, mime: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
