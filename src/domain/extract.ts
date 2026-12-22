import { findDates } from './dates';
import type { Claim, ClaimKind, Exclusion, Initiative, Modality, ReviewItem, SourceDoc, Span } from './types';

/** Deterministic, model-off extraction. Every claim carries the exact source span that supports it. */

export type Sentence = Span;

export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = [];
  let start = 0;
  const push = (end: number) => {
    let s = start;
    let e = end;
    while (s < e && /\s/.test(text[s]!)) s++;
    while (e > s && /\s/.test(text[e - 1]!)) e--;
    if (e > s) out.push({ start: s, end: e, text: text.slice(s, e) });
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '\n') {
      push(i);
      start = i + 1;
    } else if ((ch === '.' || ch === '!' || ch === '?') && (i + 1 >= text.length || /\s/.test(text[i + 1]!))) {
      // keep the terminator inside the sentence; avoid splitting "e.g." style single letters
      const prev = text.slice(Math.max(0, i - 3), i);
      if (/\b[A-Za-z]$/.test(prev) && /(?:e\.g|i\.e)$/i.test(text.slice(Math.max(0, i - 3), i + 1))) continue;
      push(i + 1);
      start = i + 1;
    }
  }
  push(text.length);
  return out;
}

const KNOWN_REGIONS = [
  'India', 'EMEA', 'EU', 'Europe', 'US', 'USA', 'United States', 'APAC', 'Germany', 'France', 'UK',
  'United Kingdom', 'Japan', 'Brazil', 'Canada', 'Australia', 'Singapore', 'LATAM', 'Middle East', 'Africa',
  'Mexico', 'Spain', 'Italy', 'China', 'Korea', 'Netherlands',
];

export function mentionedRegions(sentence: string, extra: string[] = []): string[] {
  const list = [...KNOWN_REGIONS, ...extra];
  const hits: string[] = [];
  for (const r of list) {
    const re = new RegExp(`(?<![A-Za-z])${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, r.length <= 3 ? '' : 'i');
    if (re.test(sentence)) hits.push(r);
  }
  return hits;
}

export function sameRegion(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

const LAUNCH_RE = /\b(launch(?:es|ed|ing)?|available|availability|go[- ]?live|goes live|general availability|ga|ships?|shipping|released?|release date|rollout date|rolls? out)\b/gi;
const OTHER_MILESTONE_RE = /\b(training|enablement|kick-?off|workshop|webinar|code freeze|freeze|beta|rehearsal|retro(?:spective)?|deadline|due|review meeting|onboarding session)\b/gi;
const TARGET_RE = /\b(target(?:ed|ing)?|tentative(?:ly)?|tbc|tbd|proposed|estimate[ds]?|draft|aiming|hoping|might|may|could|provisional|if possible)\b/i;
const WITHDRAWN_RE = /\b(no longer|withdrawn|cancel(?:l)?ed|postponed|not launching|called off|dropped)\b/i;
const PILOT_RE = /\b(pilot|beta|early[- ]access|preview)\s+(?:cohort|group|customers|partners|users|programme|program|rollout)\b|\bfor the (?:pilot|beta)\b|\bpilot only\b/i;
const EXCEPTION_RE = /\b(authori[sz]ed|approved|documented|formal)\s+exception\b/i;
const CONTRIBUTOR_RE = /\b(supports?|contribut(?:es|ing|or)|co-?own(?:s|ed|er)?|assists?|consulted|collaborat(?:es|ing)|helps?|shared with|joint(?:ly)?)\b/i;

function nearestKeyword(sentence: string, dateStart: number): 'launch' | 'other' | 'none' {
  let best: { kind: 'launch' | 'other'; dist: number } | undefined;
  const scan = (re: RegExp, kind: 'launch' | 'other') => {
    re.lastIndex = 0;
    for (const m of sentence.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))) {
      const dist = Math.abs(m.index! - dateStart);
      if (!best || dist < best.dist) best = { kind, dist };
    }
  };
  scan(LAUNCH_RE, 'launch');
  scan(OTHER_MILESTONE_RE, 'other');
  return best ? (best as { kind: 'launch' | 'other' }).kind : 'none';
}

function normalizeKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/^(?:for|the|a|an|that|our|any)\s+/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\b(the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeOwner(s: string): string {
  return s
    .toLowerCase()
    .replace(/\bteam\b/g, '')
    .replace(/[^a-z0-9\s&-]/g, ' ')
    .replace(/^(?:the)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokensOf(key: string): string[] {
  return key.split(' ').filter((t) => t.length > 2);
}

/** Two normalized keys name the same thing when one token set contains the other. */
export function sameThing(a: string, b: string): boolean {
  if (a === b) return true;
  const ta = tokensOf(a);
  const tb = tokensOf(b);
  if (ta.length === 0 || tb.length === 0) return false;
  const [small, big] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return small.every((t) => big.includes(t));
}

export interface ExtractResult {
  claims: Claim[];
  exclusions: Exclusion[];
  reviewItems: ReviewItem[];
}

function cid(source: SourceDoc, kind: ClaimKind, at: number): string {
  return `${source.id}:${kind}:${at}`;
}

export function extractClaims(source: SourceDoc, init: Initiative): ExtractResult {
  const claims: Claim[] = [];
  const exclusions: Exclusion[] = [];
  const reviewItems: ReviewItem[] = [];
  const quality = source.mappingConfirmed ? 'confirmed-mapping' : 'direct-evidence';
  const sourceActive = source.status === 'active';
  const defaultRegion = source.region ?? init.region;
  const defaultCohort = source.cohort ?? 'all';

  const regionFor = (sentence: string): { region: string; mismatch?: string } => {
    const regions = mentionedRegions(sentence, [init.region]);
    if (regions.length === 0) return { region: defaultRegion };
    if (regions.some((r) => sameRegion(r, init.region))) return { region: init.region };
    return { region: regions[0]!, mismatch: regions[0]! };
  };
  const cohortFor = (sentence: string): string => (PILOT_RE.test(sentence) ? 'pilot' : defaultCohort);
  const cohortMatches = (c: string) => c === 'all' || c === init.cohort;

  const makeBase = (kind: ClaimKind, sent: Span, span: Span, sentenceText: string) => {
    const { region } = regionFor(sentenceText);
    const modality: Modality = WITHDRAWN_RE.test(sentenceText) ? 'withdrawn' : TARGET_RE.test(sentenceText) ? 'target' : 'confirmed';
    return {
      id: cid(source, kind, span.start),
      sourceId: source.id,
      kind,
      region,
      cohort: cohortFor(sentenceText),
      span,
      sentence: sent,
      modality,
      quality: quality as Claim['quality'],
    };
  };

  let lastDecision: Claim | undefined;
  for (const sent of splitSentences(source.text)) {
    const s = sent.text;
    if (lastDecision && /^(?:this|it)\s+(?:decision\s+)?(?:replaces|supersedes|overrides)\b/i.test(s)) lastDecision.supersedes = true;

    // ---------- Dates ----------
    const dates = findDates(s, init.dateLocale);
    for (const d of dates) {
      const span: Span = { start: sent.start + d.start, end: sent.start + d.end, text: d.text };
      if (d.ambiguous) {
        if (nearestKeyword(s, d.start) !== 'none') {
          reviewItems.push({
            id: `${source.id}:amb:${span.start}`,
            kind: 'ambiguous-date',
            message:
              d.ambiguous === 'year'
                ? `"${d.text}" has no year, so it was not compared.`
                : `"${d.text}" could be day-first or month-first. Set a date locale in Settings to compare it.`,
            sourceIds: [source.id],
            span,
          });
          exclusions.push({ sourceId: source.id, span, sentence: sent, reason: 'Ambiguous date format', category: 'ambiguous' });
        }
        continue;
      }
      const near = nearestKeyword(s, d.start);
      if (near === 'none') continue; // a date with no milestone words (for example a task due date) is never a launch date
      if (near === 'other') {
        const w = /\b(training|enablement|kick-?off|workshop|webinar|code freeze|freeze|beta|rehearsal|retro(?:spective)?|deadline|due|review meeting|onboarding session)\b/i.exec(s)?.[0] ?? 'another milestone';
        exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Different milestone: ${w.toLowerCase()} is not the ${init.milestone} date`, category: 'different-milestone' });
        continue;
      }
      const { region, mismatch } = regionFor(s);
      if (mismatch) {
        exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Different region: ${mismatch}`, category: 'different-region' });
        continue;
      }
      const cohort = cohortFor(s);
      if (!cohortMatches(cohort)) {
        exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Different cohort: ${cohort}`, category: 'different-cohort' });
        continue;
      }
      if (!sourceActive) {
        exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Source is ${source.status}, so it is not a current commitment`, category: 'superseded' });
        continue;
      }
      const base = makeBase('date', sent, span, s);
      if (base.modality === 'withdrawn') {
        exclusions.push({ sourceId: source.id, span, sentence: sent, reason: 'Statement is withdrawn or negated', category: 'withdrawn' });
        continue;
      }
      claims.push({
        ...base,
        subject: `launch:${normalizeKey(init.release)}`,
        attribute: 'launch-date',
        value: d.iso!,
        display: d.text,
        polarity: 1,
        region,
        dateEnd: d.isoEnd,
      });
    }

    // ---------- Readiness (ready to send) ----------
    const ready = /\b(ready to send|ready to launch|cleared to send|approved to send|ready for (?:send|announcement|distribution)|\bmarked ready\b(?!\s+to))\b/i.exec(s);
    if (ready && !/\b(not|isn't|is not|never)\s+(?:yet\s+)?(?:marked\s+)?ready\b/i.test(s) && sourceActive) {
      const span: Span = { start: sent.start + ready.index, end: sent.start + ready.index + ready[0].length, text: ready[0] };
      claims.push({
        ...makeBase('readiness', sent, span, s),
        subject: 'send-readiness',
        attribute: 'ready-to-send',
        value: 'ready',
        display: ready[0],
        polarity: 1,
      });
    }

    // ---------- Gate state (approval records) ----------
    const gate =
      /\bdecision\s*[:-]?\s*(pending|approved|rejected|declined|signed off|not approved)\b/i.exec(s) ||
      /\b(?:sign-?off|approval|review)\s+(?:is\s+|status\s*[:-]\s*)?(pending|approved|rejected|declined|granted|recorded)\b/i.exec(s);
    if (gate && sourceActive) {
      const word = gate[1]!.toLowerCase();
      const state = /pending/.test(word) ? 'pending' : /(rejected|declined|not approved)/.test(word) ? 'rejected' : 'approved';
      const idx = gate.index + gate[0].toLowerCase().lastIndexOf(word);
      const span: Span = { start: sent.start + idx, end: sent.start + idx + word.length, text: s.slice(idx, idx + word.length) };
      claims.push({
        ...makeBase('gate-state', sent, span, s),
        subject: 'gate-state',
        attribute: 'decision',
        value: state,
        display: gate[1]!,
        polarity: 1,
      });
    }

    // ---------- Approval claims in artifacts ("Legal approved") ----------
    const appr = /\b([A-Z][A-Za-z&]+)\s+(?:has\s+)?(?:approved|signed off)\b|\bapproved by\s+([A-Z][A-Za-z&]+)\b|\b([A-Z][A-Za-z&]+)\s+approval\s+(?:received|granted)\b/.exec(s);
    if (appr && sourceActive && !/\bnot\b/i.test(s)) {
      const reviewer = (appr[1] ?? appr[2] ?? appr[3])!;
      const span: Span = { start: sent.start + appr.index, end: sent.start + appr.index + appr[0].length, text: appr[0] };
      claims.push({
        ...makeBase('approval-claim', sent, span, s),
        subject: reviewer.toLowerCase(),
        attribute: 'approval-claimed',
        value: 'approved',
        display: appr[0],
        polarity: 1,
      });
    }

    // ---------- Ownership ----------
    if (sourceActive) {
      const contrib = /^(?:the\s+)?([A-Z][\w&\s-]+?)\s+(?:team\s+)?(supports|contributes to|assists|helps|co-owns|collaborates on)\s+(.+?)\.?$/.exec(s);
      if (contrib) {
        exclusions.push({ sourceId: source.id, span: { start: sent.start, end: sent.end, text: s }, sentence: sent, reason: 'Contributor or co-owner, not the single accountable owner', category: 'contributor' });
      }
      const own =
        /^(?:the\s+)?(?:accountable owner(?: for| of)?|owner(?: for| of)?)\s+(.+?)\s*(?:is|:)\s*(?:the\s+)?(.+?)\.?$/i.exec(s) ||
        /^(.+?)\s+(?:is|are)\s+(?:owned|run|managed|led)\s+by\s+(?:the\s+)?(.+?)\.?$/i.exec(s);
      const own2 = /^(?:the\s+)?([A-Z][\w&\s-]+?)\s+(?:team\s+)?(?:owns|is accountable for|is solely accountable for|is responsible for)\s+(.+?)\.?$/.exec(s);
      let duty: string | undefined;
      let owner: string | undefined;
      let ownerIdx = 0;
      if (own) {
        // first pattern: duty then owner. second pattern: duty then owner. both capture duty first.
        duty = own[1];
        owner = own[2];
        ownerIdx = s.lastIndexOf(own[2]!);
      } else if (own2) {
        owner = own2[1];
        duty = own2[2];
        ownerIdx = s.indexOf(own2[1]!);
      }
      if (duty && owner) {
        if (CONTRIBUTOR_RE.test(s)) {
          exclusions.push({ sourceId: source.id, span: { start: sent.start, end: sent.end, text: s }, sentence: sent, reason: 'Contributor or co-owner, not the single accountable owner', category: 'contributor' });
        } else {
          const ownerNorm = normalizeOwner(owner);
          const span: Span = { start: sent.start + ownerIdx, end: sent.start + ownerIdx + owner.length, text: owner };
          const base = makeBase('owner', sent, span, s);
          const cohort = cohortFor(s);
          if (cohortMatches(cohort) && !regionFor(s).mismatch) {
            claims.push({
              ...base,
              subject: normalizeKey(duty),
              attribute: 'accountable-owner',
              value: ownerNorm,
              display: owner.replace(/^the\s+/i, ''),
              polarity: 1,
              exclusive: true,
            });
          } else {
            exclusions.push({ sourceId: source.id, span, sentence: sent, reason: cohortMatches(cohort) ? 'Different region' : `Different cohort: ${cohort}`, category: cohortMatches(cohort) ? 'different-region' : 'different-cohort' });
          }
        }
      }
    }

    // ---------- Requirement (required vs waived) ----------
    {
      const req =
        /^(?:for\s+the\s+[\w\s-]+?,\s*)?(.+?)\s+(?:is|are)\s+(?:currently\s+|now\s+)?(required|mandatory|waived|optional|not required|exempt(?:ed)?|prohibited)\b(.*)$/i.exec(s) ||
        /^(?:for\s+the\s+[\w\s-]+?,\s*)?(.+?)\s+(?:has been|was)\s+(waived|made mandatory|made optional)\b(.*)$/i.exec(s);
      if (req && !/^(?:decision|owner|accountable)/i.test(s)) {
        const word = req[2]!.toLowerCase();
        const polarity: 1 | -1 = /(required|mandatory)/.test(word) && !/not required/.test(word) ? 1 : -1;
        const subject = normalizeKey(req[1]!.replace(/^for the [\w\s-]+?,\s*/i, ''));
        const idx = s.toLowerCase().indexOf(word, req[1]!.length);
        const span: Span = { start: sent.start + idx, end: sent.start + idx + word.length, text: s.slice(idx, idx + word.length) };
        const { region, mismatch } = regionFor(s);
        const cohort = cohortFor(s);
        if (!sourceActive) {
          exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Source is ${source.status}`, category: 'superseded' });
        } else if (mismatch) {
          exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Different region: ${mismatch}`, category: 'different-region' });
        } else if (!cohortMatches(cohort)) {
          exclusions.push({ sourceId: source.id, span, sentence: sent, reason: `Different cohort: ${cohort}`, category: 'different-cohort' });
        } else if (subject.length > 2 && !/\b(sign-?off|approval)\b/.test(subject)) {
          const base = makeBase('requirement', sent, span, s);
          claims.push({
            ...base,
            subject,
            attribute: 'requirement',
            value: polarity === 1 ? 'required' : 'not-required',
            display: req[2]!,
            polarity,
            region,
            exception: EXCEPTION_RE.test(s),
          });
        }
      }
    }

    // ---------- Scope: inclusion and deferral ----------
    if (sourceActive) {
      const inc = /\b(?:includes?|will include|ships with|comes with|promises?)\s+(.+?)(?:\s+(?:on|in|at|from|by)\b.*|[.,]|$)/i.exec(s);
      if (inc && !/^(?:decision)/i.test(s) && /\b(customers?|launch|release|includes?)\b/i.test(s)) {
        const idx = s.indexOf(inc[1]!);
        claims.push({
          ...makeBase('inclusion', sent, { start: sent.start + idx, end: sent.start + idx + inc[1]!.length, text: inc[1]! }, s),
          subject: normalizeKey(inc[1]!),
          attribute: 'included',
          value: 'included',
          display: inc[1]!,
          polarity: 1,
        });
      }
      const def = /^(.+?)\s+(?:is|are|has been|was)\s+(deferred|descoped|out of scope|moved out of|pushed out of)\b(.*)$/i.exec(s);
      if (def) {
        const mentionsRelease = new RegExp(`\\b(?:${init.fullName}|${init.name}|${init.release}|this release|the release)\\b`, 'i').test(s);
        if (mentionsRelease) {
          const idx = s.indexOf(def[1]!);
          claims.push({
            ...makeBase('deferral', sent, { start: sent.start + idx, end: sent.start + idx + def[1]!.length, text: def[1]! }, s),
            subject: normalizeKey(def[1]!),
            attribute: 'deferred',
            value: 'deferred',
            display: def[2]!,
            polarity: -1,
          });
        }
      }
    }

    // ---------- Dependency availability ----------
    if (sourceActive) {
      const av = /^(.+?)\s+(?:is|are)\s+(not available|unavailable|not ready|blocked|available|ready|live|in place)\b(.*)$/i.exec(s);
      if (av && !/\b(?:required|waived|mandatory|optional)\b/i.test(s) && !LAUNCH_RE.test(av[1]!) && !/\bwill be\b/i.test(s)) {
        LAUNCH_RE.lastIndex = 0;
        const word = av[2]!.toLowerCase();
        const polarity: 1 | -1 = /^(available|ready|live|in place)$/.test(word) ? 1 : -1;
        const idx = s.toLowerCase().indexOf(word, av[1]!.length);
        claims.push({
          ...makeBase('availability', sent, { start: sent.start + idx, end: sent.start + idx + word.length, text: s.slice(idx, idx + word.length) }, s),
          subject: normalizeKey(av[1]!),
          attribute: 'availability',
          value: polarity === 1 ? 'available' : 'unavailable',
          display: av[2]!,
          polarity,
        });
      }
      LAUNCH_RE.lastIndex = 0;
    }

    // ---------- Decisions ----------
    {
      const dec = /^decision\s+(?:on|about|for)\s+(.+?)\s*[:-]\s*(.+?)\.?$/i.exec(s);
      if (dec && sourceActive) {
        const idx = s.lastIndexOf(dec[2]!);
        const dc: Claim = {
          ...makeBase('decision', sent, { start: sent.start + idx, end: sent.start + idx + dec[2]!.length, text: dec[2]! }, s),
          subject: normalizeKey(dec[1]!),
          attribute: 'decision',
          value: normalizeKey(dec[2]!),
          display: dec[2]!,
          polarity: 1,
          supersedes: /\b(replaces|supersedes|overrides)\b/i.test(s),
        };
        claims.push(dc);
        lastDecision = dc;
      }
    }
  }
  return { claims, exclusions, reviewItems };
}
