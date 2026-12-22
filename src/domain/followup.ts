import { formatIso } from './dates';
import type { Finding, Initiative, Overrides } from './types';

export interface Destination {
  projectKey: string;
  projectName: string;
  /** True only when the destination's audience was actually established as no wider than the sources. */
  audienceKnown: boolean;
  audienceNote: string;
}

export interface FollowUpDraft {
  summary: string;
  body: string[]; // paragraphs, exactly as written to the issue
  warnings: string[];
  marker: string;
}

/**
 * Builds the exact text that will be written. Source quotations, names and metadata are never copied.
 * When the audience cannot be established the initiative name is withheld and the link is opaque and permission-checked.
 */
export function buildFollowUpDraft(f: Finding, init: Initiative, dest: Destination, token: string, deepLink: string, proposal?: Overrides): FollowUpDraft {
  const safe = init.nameSafeForWiderAudience && dest.audienceKnown;
  const what = f.rule === 'date' ? 'launch date' : f.rule === 'readiness' || f.rule === 'approval' ? 'sign-off' : 'decision';
  const summary = safe ? `Review the ${init.name} ${what}` : 'Review launch decision';
  const marker = `[dateline:${token}]`;
  const body: string[] = [
    'Dateline found a disagreement between records that needs an owner to review.',
    'Open the comparison (access is checked for each viewer): ' + deepLink,
  ];
  if (safe && proposal?.baselineDate) {
    body.push(`Proposed change to check (preview only, nothing was edited): planning baseline ${formatIso(proposal.baselineDate)}.`);
  }
  body.push('Creating this task does not resolve the finding. It closes only after Dateline rechecks the sources.');
  body.push(marker);
  const warnings: string[] = [];
  if (!dest.audienceKnown) warnings.push('Dateline could not establish who can see this project, so the task uses generic wording and an opaque link.');
  warnings.push(`Audience: ${dest.audienceNote}`);
  return { summary, body, warnings, marker };
}
