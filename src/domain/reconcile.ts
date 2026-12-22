import { formatIso } from './dates';
import type { Evaluation, Finding, FindingRecord, HistoryEvent, SourceDoc } from './types';

export type Records = Record<string, FindingRecord>;

/** Short evidence lines used for before/after history. */
export function evidenceLines(f: Finding, ev: Evaluation, sources: readonly SourceDoc[]): string[] {
  const byId = new Map(sources.map((s) => [s.id, s]));
  return f.claimIds
    .map((id) => ev.claims.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map((c) => `${byId.get(c.sourceId)?.team ?? 'Source'}: ${c.kind === 'date' ? formatIso(c.value) : c.display}`);
}

export function satisfiedLines(id: string, ev: Evaluation, sources: readonly SourceDoc[]): string[] {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const sat = ev.satisfied.find((s) => s.id === id);
  if (!sat) return [];
  return sat.claimIds
    .map((cid) => ev.claims.find((c) => c.id === cid))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map((c) => `${byId.get(c.sourceId)?.team ?? 'Source'}: ${c.kind === 'date' ? formatIso(c.value) : c.display}`);
}

function sourceChange(f: { sourceIds: string[] }, sources: readonly SourceDoc[]): string | undefined {
  const stamps = f.sourceIds.map((id) => sources.find((s) => s.id === id)?.modifiedAt).filter((x): x is string => !!x).sort();
  return stamps[stamps.length - 1];
}

/**
 * Fold a fresh evaluation into stored finding records. Only a real recheck can resolve a finding.
 * A finding that disappears is verified only if the same group is now positively satisfied.
 * A deleted or unreadable source is "insufficient evidence", never agreement.
 */
export function reconcile(records: Records, ev: Evaluation, sources: readonly SourceDoc[], now: string, actor: string): { records: Records; events: Array<{ id: string; event: HistoryEvent }> } {
  const next: Records = JSON.parse(JSON.stringify(records)) as Records;
  const emitted: Array<{ id: string; event: HistoryEvent }> = [];
  const push = (rec: FindingRecord, event: HistoryEvent) => {
    rec.events.push(event);
    emitted.push({ id: rec.id, event });
  };
  const currentIds = new Set(ev.findings.map((f) => f.id));

  for (const f of ev.findings) {
    const lines = evidenceLines(f, ev, sources);
    const prev = next[f.id];
    if (!prev) {
      const rec: FindingRecord = {
        id: f.id,
        rule: f.rule,
        title: f.title,
        state: 'open',
        fingerprint: f.fingerprint,
        involvedSourceIds: f.sourceIds,
        firstDetectedAt: now,
        lastCheckedAt: now,
        lastEvidence: lines,
        events: [],
      };
      next[f.id] = rec;
      push(rec, { at: now, kind: 'first-detected', note: f.summary, sourceChangedAt: sourceChange(f, sources), actor, after: lines });
      continue;
    }
    prev.lastCheckedAt = now;
    prev.involvedSourceIds = f.sourceIds;
    if (prev.state === 'verified') {
      prev.state = 'open';
      prev.fingerprint = f.fingerprint;
      push(prev, { at: now, kind: 'recurred', note: 'The disagreement came back after it was verified. The earlier resolution stays in history.', sourceChangedAt: sourceChange(f, sources), actor, before: prev.lastEvidence, after: lines });
      prev.lastEvidence = lines;
    } else if (prev.state === 'dismissed') {
      if (prev.dismissal && prev.dismissal.fingerprint !== f.fingerprint) {
        prev.state = 'open';
        prev.fingerprint = f.fingerprint;
        push(prev, { at: now, kind: 'returned-for-review', note: 'Evidence changed after dismissal, so this returned for review.', sourceChangedAt: sourceChange(f, sources), actor, before: prev.lastEvidence, after: lines });
        prev.lastEvidence = lines;
      }
    } else {
      if (prev.state === 'insufficient-evidence') prev.state = 'open';
      if (prev.fingerprint !== f.fingerprint) {
        push(prev, { at: now, kind: 'evidence-changed', note: 'Evidence changed but the disagreement remains.', sourceChangedAt: sourceChange(f, sources), actor, before: prev.lastEvidence, after: lines });
        prev.fingerprint = f.fingerprint;
        prev.lastEvidence = lines;
      } else {
        push(prev, { at: now, kind: 'rechecked', note: 'Rechecked against current sources. Still open.', actor });
      }
    }
    prev.title = f.title;
  }

  for (const rec of Object.values(next)) {
    if (currentIds.has(rec.id) || rec.state === 'verified' || rec.state === 'dismissed') continue;
    const sat = ev.satisfied.find((s) => s.id === rec.id);
    const readable = new Set(sources.map((s) => s.id));
    const allReadable = rec.involvedSourceIds.every((id) => readable.has(id));
    rec.lastCheckedAt = now;
    if (sat && ev.coverage.complete && allReadable) {
      const after = satisfiedLines(rec.id, ev, sources);
      rec.state = 'verified';
      push(rec, {
        at: now,
        kind: 'agreement-verified',
        note: `Verified by rechecking current sources. ${sat.summary}`,
        sourceChangedAt: sourceChange(sat, sources),
        actor,
        before: rec.lastEvidence,
        after,
      });
      rec.lastEvidence = after;
    } else if (rec.state !== 'insufficient-evidence') {
      rec.state = 'insufficient-evidence';
      push(rec, {
        at: now,
        kind: 'insufficient-evidence',
        note: 'The disagreement is no longer detected, but agreement could not be verified (a record is missing, unreadable or no longer comparable).',
        actor,
      });
    }
  }
  return { records: next, events: emitted };
}

export function dismiss(records: Records, id: string, reason: string, actor: string, now: string): Records {
  const next = JSON.parse(JSON.stringify(records)) as Records;
  const rec = next[id];
  if (!rec || rec.state === 'verified') return next;
  if (!reason.trim()) throw new Error('A reason is required to dismiss a finding.');
  rec.state = 'dismissed';
  rec.dismissal = { reason: reason.trim(), fingerprint: rec.fingerprint, at: now, actor };
  rec.events.push({ at: now, kind: 'dismissed', note: `Dismissed for this evidence version: ${reason.trim()}`, actor });
  return next;
}

export function reopen(records: Records, id: string, actor: string, now: string): Records {
  const next = JSON.parse(JSON.stringify(records)) as Records;
  const rec = next[id];
  if (!rec || rec.state !== 'dismissed') return next;
  rec.state = 'open';
  rec.dismissal = undefined;
  rec.events.push({ at: now, kind: 'reopened', note: 'Reopened by a reviewer.', actor });
  return next;
}
