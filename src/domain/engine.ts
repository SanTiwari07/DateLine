import { daysBetween, formatIso } from './dates';
import { extractClaims, sameThing } from './extract';
import type {
  Claim,
  CommitmentStatus,
  Coverage,
  EvidenceQuality,
  Evaluation,
  Exclusion,
  Finding,
  GateStatus,
  Initiative,
  Overrides,
  PreviewResult,
  ReviewItem,
  Satisfied,
  SourceDoc,
} from './types';

export function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface EvalOptions {
  now: string; // ISO timestamp
  /** Sources the viewer could not read. Only a count is ever kept. */
  unreadableCount?: number;
  overrides?: Overrides;
}

function qualityOf(sources: SourceDoc[]): EvidenceQuality {
  return sources.length > 0 && sources.every((s) => s.mappingConfirmed) ? 'confirmed-mapping' : 'direct-evidence';
}

function teamsOf(ids: string[], byId: Map<string, SourceDoc>): string[] {
  return [...new Set(ids.map((id) => byId.get(id)?.team).filter((t): t is string => !!t))];
}

/** One pure pass over the visible sources. Never mutates its inputs. */
export function evaluate(init: Initiative, sources: readonly SourceDoc[], opts: EvalOptions): Evaluation {
  const byId = new Map(sources.map((s) => [s.id, s]));
  let claims: Claim[] = [];
  const exclusions: Exclusion[] = [];
  const reviewItems: ReviewItem[] = [];
  for (const s of sources) {
    const r = extractClaims(s, init);
    claims.push(...r.claims);
    exclusions.push(...r.exclusions);
    reviewItems.push(...r.reviewItems);
  }

  const baselineSource =
    (init.baselineSourceId ? byId.get(init.baselineSourceId) : undefined) ?? sources.find((s) => s.role === 'baseline');

  // Overlay proposed values on copies of the claims (preview only).
  const ov = opts.overrides;
  if (ov) {
    claims = claims.map((c) => {
      if (c.kind !== 'date') return c;
      if (ov.baselineDate && baselineSource && c.sourceId === baselineSource.id) {
        return { ...c, value: ov.baselineDate, dateEnd: undefined, display: formatIso(ov.baselineDate) };
      }
      const cd = ov.commitmentDates?.[c.sourceId];
      if (cd) return { ...c, value: cd, dateEnd: undefined, display: formatIso(cd) };
      return c;
    });
  }

  const findings: Finding[] = [];
  const satisfied: Satisfied[] = [];
  const claimById = new Map(claims.map((c) => [c.id, c]));
  const active = (c: Claim) => c.modality === 'confirmed';

  // ---------------- Date rule ----------------
  const dateClaims = claims.filter((c) => c.kind === 'date');
  const baselineClaims = baselineSource ? dateClaims.filter((c) => c.sourceId === baselineSource.id && active(c)) : [];
  const distinctBaseline = [...new Set(baselineClaims.map((c) => c.value))];
  let baselineClaim: Claim | undefined;
  if (distinctBaseline.length === 1) baselineClaim = baselineClaims[0];
  else if (distinctBaseline.length > 1) {
    reviewItems.push({
      id: 'baseline-disagree',
      kind: 'baseline-disagree',
      message: 'The baseline record states more than one date, so no baseline was used. Choose one in Settings.',
      sourceIds: baselineSource ? [baselineSource.id] : [],
    });
  }
  const commitmentDateClaims = dateClaims.filter((c) => byId.get(c.sourceId)?.role === 'commitment');
  const confirmedCommitments = commitmentDateClaims.filter(active);
  for (const c of commitmentDateClaims.filter((x) => x.modality === 'target')) {
    reviewItems.push({
      id: `target:${c.id}`,
      kind: 'target-vs-confirmed',
      message: `"${c.display}" is stated as a target, not a confirmed date, so it was not treated as a promise.`,
      sourceIds: [c.sourceId],
      span: c.span,
    });
  }
  // dedupe mirrored statements: one commitment per source and value
  const seenCommit = new Set<string>();
  const commitments: CommitmentStatus[] = [];
  for (const c of confirmedCommitments) {
    const k = `${c.sourceId}|${c.value}`;
    if (seenCommit.has(k)) continue;
    seenCommit.add(k);
    const agrees = baselineClaim
      ? c.value === baselineClaim.value || (!!c.dateEnd && c.value <= baselineClaim.value && baselineClaim.value <= c.dateEnd)
      : true;
    commitments.push({
      sourceId: c.sourceId,
      claimId: c.id,
      team: byId.get(c.sourceId)?.team ?? '',
      value: c.value,
      display: c.display,
      state: agrees ? 'agrees' : 'disagrees',
    });
  }
  if (!baselineClaim && distinctBaseline.length === 0 && commitments.length > 0 && !(baselineSource && ov?.baselineDate)) {
    reviewItems.push({
      id: 'missing-baseline',
      kind: 'missing-baseline',
      message: 'No planning baseline date was found in the baseline record, so promises cannot be compared with it.',
      sourceIds: baselineSource ? [baselineSource.id] : [],
    });
  }
  const dateSubject = `launch:${init.release.toLowerCase()}`;
  if (baselineClaim) {
    const bad = commitments.filter((c) => c.state === 'disagrees');
    const good = commitments.filter((c) => c.state === 'agrees');
    const supporting = [baselineClaim.id, ...commitments.map((c) => c.claimId)];
    const srcIds = [baselineClaim.sourceId, ...commitments.map((c) => c.sourceId)];
    if (bad.length > 0) {
      const teamsAffected = bad.map((b) => b.team).join(' and ');
      findings.push({
        id: `date:${init.id}:${dateSubject}`,
        rule: 'date',
        title: 'Customer launch dates disagree',
        summary: `${bad.length === 1 ? 'One customer-facing commitment depends' : `${bad.length} customer-facing commitments depend`} on this date. ${teamsAffected} ${bad.length === 1 ? 'does' : 'do'} not match the ${baselineClaim.display} baseline.`,
        teams: teamsOf(srcIds, byId),
        sourceIds: [...new Set(srcIds)],
        claimIds: supporting,
        baselineClaimId: baselineClaim.id,
        affected: bad.map((b) => ({ sourceId: b.sourceId, claimId: b.claimId, team: b.team })),
        mandatory: false,
        quality: qualityOf([...new Set(srcIds)].map((id) => byId.get(id)!).filter(Boolean)),
        fingerprint: hash(supporting.map((id) => `${id}=${claimById.get(id)?.value}@${byId.get(claimById.get(id)!.sourceId)?.revision}`).sort().join('|')),
        whyFlagged: [
          `Same release (${init.fullName}), region (${init.region}) and milestone (${init.milestone}) in every record.`,
          `Rule: two active customer commitments for one milestone must carry the same exact date as the chosen baseline.`,
          `Baseline: ${baselineClaim.display} in ${byId.get(baselineClaim.sourceId)?.team}. The baseline is a comparison point chosen by the decision owner, not proof of the correct date.`,
          ...bad.map((b) => `${b.team} says ${b.display}, which differs from the baseline.`),
          'Excluded: other milestones, other regions and superseded plans (see Excluded evidence).',
        ],
      });
    } else if (good.length > 0) {
      satisfied.push({
        id: `date:${init.id}:${dateSubject}`,
        rule: 'date',
        summary: `${good.length} commitment${good.length === 1 ? '' : 's'} match the ${baselineClaim.display} baseline.`,
        claimIds: supporting,
        sourceIds: [...new Set(srcIds)],
      });
    }
  } else if (!baselineSource && confirmedCommitments.length >= 2) {
    // no baseline chosen: commitments may still disagree with each other
    const values = new Set(commitments.map((c) => c.value));
    if (values.size > 1) {
      findings.push({
        id: `date:${init.id}:${dateSubject}`,
        rule: 'date',
        title: 'Customer launch dates disagree',
        summary: `${commitments.length} customer-facing commitments state different dates and no baseline was chosen.`,
        teams: teamsOf(commitments.map((c) => c.sourceId), byId),
        sourceIds: commitments.map((c) => c.sourceId),
        claimIds: commitments.map((c) => c.claimId),
        affected: commitments.map((b) => ({ sourceId: b.sourceId, claimId: b.claimId, team: b.team })),
        mandatory: false,
        quality: 'needs-review',
        fingerprint: hash(commitments.map((c) => `${c.claimId}=${c.value}`).sort().join('|')),
        whyFlagged: ['No baseline was selected, so the commitments were compared with each other.'],
      });
    }
  }

  // ---------------- Gates: readiness and approval ----------------
  const gates: GateStatus[] = [];
  for (const g of init.gates) {
    const gs = byId.get(g.sourceId);
    const stateClaim = claims.filter((c) => c.kind === 'gate-state' && c.sourceId === g.sourceId)[0];
    const overrideState = ov?.gateStates?.[g.id];
    const state: GateStatus['state'] = overrideState ?? (stateClaim ? (stateClaim.value as GateStatus['state']) : 'unknown');
    gates.push({ gateId: g.id, label: g.label, state, claimId: stateClaim?.id, blocksSending: g.blocksSending });
    if (!g.blocksSending || !gs) continue;
    if (state === 'unknown') {
      reviewItems.push({
        id: `gate-unknown:${g.id}`,
        kind: 'missing-gate-state',
        message: `${g.label}: no decision is recorded in the linked record. Unknown is not treated as approved.`,
        sourceIds: [g.sourceId],
      });
      continue;
    }
    const readiness = claims.filter((c) => c.kind === 'readiness');
    const approvalClaims = claims.filter(
      (c) => c.kind === 'approval-claim' && c.subject === g.reviewer.toLowerCase() && c.sourceId !== g.sourceId,
    );
    if (state === 'approved') {
      satisfied.push({
        id: `gate:${init.id}:${g.id}`,
        rule: 'readiness',
        summary: `${g.label} is recorded as approved.`,
        claimIds: stateClaim ? [stateClaim.id] : [],
        sourceIds: [g.sourceId],
      });
      continue;
    }
    // pending or rejected
    const hasReadiness = readiness.length > 0;
    const hasApprovalClaim = approvalClaims.length > 0;
    if (hasReadiness || hasApprovalClaim) {
      const supporting = [...readiness.map((c) => c.id), ...approvalClaims.map((c) => c.id), ...(stateClaim ? [stateClaim.id] : [])];
      const srcIds = [...new Set([...readiness.map((c) => c.sourceId), ...approvalClaims.map((c) => c.sourceId), g.sourceId])];
      const rule = hasReadiness ? 'readiness' : 'approval';
      findings.push({
        id: `gate:${init.id}:${g.id}`,
        rule,
        title: rule === 'readiness' ? `${g.label} is still ${state === 'pending' ? 'pending' : 'rejected'}` : `${g.label} contradicts an approval statement`,
        summary:
          rule === 'readiness'
            ? `The campaign is marked ready to send, but ${g.label} is required before the announcement and the record says ${state}.`
            : `A record says ${g.reviewer} approved, but the ${g.reviewer} record says ${state}.`,
        teams: teamsOf(srcIds, byId),
        sourceIds: srcIds,
        claimIds: supporting,
        affected: [],
        mandatory: true,
        quality: qualityOf(srcIds.map((id) => byId.get(id)!).filter(Boolean)),
        fingerprint: hash(supporting.map((id) => `${id}=${claimById.get(id)?.value}`).sort().join('|') + state),
        gateId: g.id,
        whyFlagged: [
          `Explicit rule configured by the decision owner: ${g.label} must be approved before sending.`,
          hasReadiness ? 'A current record states the campaign is ready to send.' : 'A record claims approval.',
          `The ${g.reviewer} record says "${stateClaim?.display ?? state}".`,
          'This is a readiness check inside your process. It is not a statement about whether anything is legally permitted.',
        ],
      });
    }
  }

  // ---------------- Generic cluster helper ----------------
  const cluster = (cs: Claim[]): Claim[][] => {
    const groups: Claim[][] = [];
    for (const c of cs) {
      const g = groups.find((grp) => sameThing(grp[0]!.subject, c.subject));
      if (g) g.push(c);
      else groups.push([c]);
    }
    return groups;
  };
  const shortest = (g: Claim[]) => g.map((c) => c.subject).sort((a, b) => a.length - b.length)[0]!;
  const slug = (s: string) => s.replace(/\s+/g, '-');
  const mk = (rule: Finding['rule'], key: string, title: string, summary: string, group: Claim[], why: string[], mandatory = false): Finding => {
    const srcIds = [...new Set(group.map((c) => c.sourceId))];
    return {
      id: `${rule}:${init.id}:${slug(key)}`,
      rule,
      title,
      summary,
      teams: teamsOf(srcIds, byId),
      sourceIds: srcIds,
      claimIds: group.map((c) => c.id),
      affected: srcIds.map((id) => ({ sourceId: id, claimId: group.find((c) => c.sourceId === id)!.id, team: byId.get(id)?.team ?? '' })),
      mandatory,
      quality: qualityOf(srcIds.map((id) => byId.get(id)!)),
      fingerprint: hash(group.map((c) => `${c.id}=${c.value}@${byId.get(c.sourceId)?.revision}`).sort().join('|')),
      whyFlagged: why,
    };
  };

  // ---------------- Ownership ----------------
  for (const g of cluster(claims.filter((c) => c.kind === 'owner' && active(c)))) {
    const owners = [...new Set(g.map((c) => c.value))];
    const key = shortest(g);
    if (owners.length > 1) {
      findings.push(
        mk('ownership', key, `Two teams own "${key}"`, `${owners.length} current records name different accountable owners for the same single-owner duty.`, g, [
          'Rule: two current records assign different exclusive accountable owners to the same responsibility.',
          ...g.map((c) => `${byId.get(c.sourceId)?.team}: "${c.display}" is accountable.`),
          'Excluded: contributors, co-owners and owners of other workstreams.',
        ]),
      );
    } else if (g.length > 1) {
      satisfied.push({ id: `ownership:${init.id}:${slug(key)}`, rule: 'ownership', summary: `Records agree that ${g[0]!.display} owns "${key}".`, claimIds: g.map((c) => c.id), sourceIds: [...new Set(g.map((c) => c.sourceId))] });
    }
  }

  // ---------------- Requirement ----------------
  const reqAll = claims.filter((c) => c.kind === 'requirement' && active(c));
  for (const c of reqAll.filter((x) => x.exception)) {
    exclusions.push({ sourceId: c.sourceId, span: c.span, sentence: c.sentence, reason: 'Documented authorized exception', category: 'exception' });
  }
  for (const g of cluster(reqAll.filter((c) => !c.exception))) {
    const hasReq = g.some((c) => c.polarity === 1);
    const hasWaive = g.some((c) => c.polarity === -1);
    const key = shortest(g);
    if (hasReq && hasWaive) {
      findings.push(
        mk('requirement', key, `"${key}" is both required and waived`, 'One current record requires this obligation and another waives it for the same cohort.', g, [
          'Rule: the same obligation is required and explicitly waived or prohibited for the same cohort.',
          ...g.map((c) => `${byId.get(c.sourceId)?.team}: "${c.display}".`),
          'Excluded: other cohorts and documented authorized exceptions.',
        ], true),
      );
    } else if (g.length > 1) {
      satisfied.push({ id: `requirement:${init.id}:${slug(key)}`, rule: 'requirement', summary: `Records agree on "${key}".`, claimIds: g.map((c) => c.id), sourceIds: [...new Set(g.map((c) => c.sourceId))] });
    }
  }

  // ---------------- Scope ----------------
  const inclusions = claims.filter((c) => c.kind === 'inclusion' && active(c));
  const deferrals = claims.filter((c) => c.kind === 'deferral' && active(c));
  for (const d of deferrals) {
    const hit = inclusions.filter((i) => sameThing(i.subject, d.subject));
    if (hit.length > 0) {
      findings.push(
        mk('scope', d.subject, `A promised capability is deferred: ${d.subject}`, 'A promise includes a capability that a current record defers out of this release.', [d, ...hit], [
          'Rule: a promise includes a capability explicitly deferred out of that release.',
          `${byId.get(d.sourceId)?.team}: "${d.sentence.text}"`,
        ]),
      );
    }
  }

  // ---------------- Dependency ----------------
  const avail = claims.filter((c) => c.kind === 'availability' && active(c));
  for (const neg of avail.filter((c) => c.polarity === -1 && byId.get(c.sourceId)?.role === 'dependency')) {
    const pos = avail.filter((c) => c.polarity === 1 && byId.get(c.sourceId)?.role !== 'dependency' && sameThing(c.subject, neg.subject));
    if (pos.length > 0) {
      findings.push(
        mk('dependency', neg.subject, `Dependency unavailable: ${neg.subject}`, 'A deliverable claims a prerequisite is available while the dependency record says it is not.', [neg, ...pos], [
          'Rule: a deliverable claims a prerequisite is available while the authoritative dependency record says unavailable.',
          `Dependency record: "${neg.sentence.text}"`,
        ]),
      );
    }
  }

  // ---------------- Decision ----------------
  for (const g of cluster(claims.filter((c) => c.kind === 'decision' && active(c)))) {
    let live = g;
    const sup = g.filter((c) => c.supersedes);
    if (sup.length > 0) {
      for (const old of g.filter((c) => !c.supersedes)) {
        exclusions.push({ sourceId: old.sourceId, span: old.span, sentence: old.sentence, reason: 'Explicitly replaced by a later decision', category: 'superseded' });
      }
      live = sup;
    }
    const answers = [...new Set(live.map((c) => c.value))];
    if (answers.length > 1) {
      const key = shortest(live);
      findings.push(
        mk('decision', key, `Two decisions on "${key}"`, 'Two incompatible active decisions on the same question coexist.', live, [
          'Rule: two incompatible active decisions on one question, with no explicit replacement.',
          ...live.map((c) => `${byId.get(c.sourceId)?.team}: "${c.display}".`),
        ]),
      );
    }
  }

  // Stable order: mandatory first, then rule priority, then id
  const prio: Record<string, number> = { readiness: 0, approval: 1, requirement: 2, date: 3, ownership: 4, dependency: 5, scope: 6, decision: 7 };
  findings.sort((a, b) => Number(b.mandatory) - Number(a.mandatory) || prio[a.rule]! - prio[b.rule]! || a.id.localeCompare(b.id));

  const unreadable = opts.unreadableCount ?? 0;
  const coverage: Coverage = {
    selected: sources.length + unreadable,
    read: sources.length,
    unreadableCount: unreadable,
    complete: unreadable === 0 && sources.length > 0,
  };
  if (satisfied.length === 0 && findings.length === 0 && coverage.read > 0) {
    reviewItems.push({ id: 'no-comparisons', kind: 'no-commitments', message: 'Add another source to compare. Nothing comparable was found yet.', sourceIds: [] });
  }

  const gatesApproved = gates.filter((g) => g.blocksSending).every((g) => g.state === 'approved');
  const allConfiguredChecksPassed = coverage.complete && findings.length === 0 && reviewItems.length === 0 && gatesApproved && satisfied.length > 0;

  return {
    initiativeId: init.id,
    checkedAt: opts.now,
    claims,
    exclusions,
    reviewItems,
    findings,
    satisfied,
    coverage,
    gates,
    baseline: baselineClaim ? { sourceId: baselineClaim.sourceId, claimId: baselineClaim.id, value: baselineClaim.value, display: baselineClaim.display } : undefined,
    commitments,
    allConfiguredChecksPassed,
    scope: `${init.fullName}, ${init.region}, ${init.milestone}`,
  };
}

/** Preview: re-run the same rules on an overlay. Sources and stored state are never touched. */
export function preview(init: Initiative, sources: readonly SourceDoc[], overrides: Overrides, opts: EvalOptions): PreviewResult {
  const base = evaluate(init, sources, { ...opts, overrides: undefined });
  const next = evaluate(init, sources, { ...opts, overrides });
  const wouldAgree = next.commitments.filter((c) => {
    const before = base.commitments.find((b) => b.sourceId === c.sourceId);
    return c.state === 'agrees' && before?.state === 'disagrees';
  });
  const stillDisagree = next.commitments.filter((c) => c.state === 'disagrees');
  const stillRequired = next.gates.filter((g) => g.blocksSending && g.state !== 'approved');
  const baseIds = new Set(base.findings.map((f) => f.id));
  const nextIds = new Set(next.findings.map((f) => f.id));
  const commitSources = sources.filter((s) => s.role === 'commitment').map((s) => s.id);
  const withClaim = new Set(next.commitments.map((c) => c.sourceId));
  return {
    overrides,
    evaluation: next,
    wouldAgree,
    stillDisagree,
    stillRequired,
    cannotVerify: commitSources.filter((id) => !withClaim.has(id)),
    clearedFindingIds: [...baseIds].filter((id) => !nextIds.has(id)),
    remainingFindingIds: [...nextIds],
    persisted: false,
  };
}

// ---------------- Optional heuristic priority ----------------
export interface Score {
  score: number | null; // null when any input is missing
  level: 'critical' | 'high' | 'medium' | 'low' | 'unrated';
  provisional: boolean;
  method: string;
  factors: { name: string; weight: number; band: number | null; note: string }[];
}

const band = (n: number) => (n <= 0 ? 0 : n === 1 ? 40 : n === 2 ? 70 : 100);

export function scoreFinding(f: Finding, ev: Evaluation, sources: readonly SourceDoc[], now: string): Score {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const involved = f.sourceIds.map((id) => byId.get(id)).filter((s): s is SourceDoc => !!s);
  const impact = band(f.affected.length || (f.mandatory ? 1 : 0));
  const claims = f.claimIds.map((id) => ev.claims.find((c) => c.id === id)).filter((c): c is Claim => !!c);
  const contradiction = f.rule === 'date' || f.rule === 'requirement' || f.rule === 'ownership' ? 100 : f.mandatory ? 85 : 60;
  const dependents = band(f.sourceIds.length - 1);
  const dates = claims.filter((c) => c.kind === 'date').map((c) => c.value).sort();
  const today = now.slice(0, 10);
  let time: number | null = null;
  let timeNote = 'No dated record: unscored';
  if (dates.length > 0) {
    const d = daysBetween(today, dates[0]!);
    time = d <= 14 ? 100 : d <= 45 ? 70 : d <= 120 ? 40 : 10;
    timeNote = `Earliest date is ${d} days away`;
  }
  const stamps = involved.map((s) => s.modifiedAt).filter((x): x is string => !!x).sort();
  let fresh: number | null = null;
  let freshNote = 'No modified time: unscored';
  if (stamps.length > 0) {
    const age = -daysBetween(today, stamps[stamps.length - 1]!.slice(0, 10));
    fresh = age <= 3 ? 100 : age <= 14 ? 70 : age <= 60 ? 40 : 10;
    freshNote = `Newest evidence changed ${Math.max(age, 0)} days ago`;
  }
  const factors = [
    { name: 'Impact', weight: 30, band: impact, note: `${f.affected.length} affected commitment(s)` },
    { name: 'Contradiction strength', weight: 25, band: contradiction, note: 'Direct statements from current records' },
    { name: 'Affected dependencies', weight: 20, band: dependents, note: `${Math.max(f.sourceIds.length - 1, 0)} dependent record(s)` },
    { name: 'Time sensitivity', weight: 15, band: time, note: timeNote },
    { name: 'Freshness', weight: 10, band: fresh, note: freshNote },
  ];
  const missing = factors.some((x) => x.band === null);
  const score = missing ? null : Math.round(factors.reduce((a, x) => a + (x.band! * x.weight) / 100, 0));
  const level = score === null ? 'unrated' : score >= 85 ? 'critical' : score >= 65 ? 'high' : score >= 40 ? 'medium' : 'low';
  return { score, level, provisional: missing, method: 'Configurable heuristic: weights 30/25/20/15/10, bands documented in docs/verification.md', factors };
}
