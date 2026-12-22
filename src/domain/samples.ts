import type { Initiative, SourceDoc } from './types';

export interface SampleScenario {
  id: string;
  label: string;
  blurb: string;
  initiative: Initiative;
  sources: SourceDoc[];
  /** One editable control per scenario so a judge can change a value and rerun. */
  editHints: string[];
}

const T0 = '2026-12-18T09:00:00.000Z';

function src(p: Partial<SourceDoc> & Pick<SourceDoc, 'id' | 'title' | 'team' | 'role' | 'text'>): SourceDoc {
  return {
    product: 'sample',
    status: 'active',
    revision: 'r1',
    observedAt: T0,
    modifiedAt: '2026-12-15T10:00:00.000Z',
    mappingConfirmed: true,
    ...p,
  };
}

export const ORION: SampleScenario = {
  id: 'orion',
  label: 'Orion Plus, India',
  blurb: 'A campaign promises one date. The delivery record commits to another. Legal has not signed off.',
  editHints: [
    'Change the Operations date to 15 January 2027 and check again.',
    'Record Legal approval by changing "Decision pending" to "Decision approved".',
    'Change the Sales date to 18 January 2027 to reopen the conflict.',
  ],
  initiative: {
    id: 'orion',
    name: 'Orion',
    fullName: 'Orion Plus',
    release: 'Orion Plus',
    region: 'India',
    cohort: 'all',
    milestone: 'general availability',
    audience: 'Customers in India',
    timezone: 'Asia/Kolkata',
    dateLocale: 'DMY',
    decisionQuestion: 'Can we send the Orion announcement today?',
    baselineSourceId: 'ops',
    nameSafeForWiderAudience: true,
    gates: [{ id: 'legal', label: 'Legal sign-off', sourceId: 'legal', reviewer: 'Legal', blocksSending: true }],
  },
  sources: [
    src({ id: 'ops', key: 'OPS-12', title: 'Orion Plus India delivery record', team: 'Operations', role: 'baseline', text: 'Orion Plus will be available in India on 22 January 2027.\nConfirmed general availability date.' }),
    src({ id: 'mkt', key: 'Campaign brief', title: 'Orion Plus India campaign brief', team: 'Marketing', role: 'commitment', product: 'sample', text: 'Orion Plus launches in India on 15 January 2027.\nCampaign marked ready to send.', modifiedAt: '2026-12-17T08:30:00.000Z' }),
    src({ id: 'sales', key: 'SALES-7', title: 'Sales playbook: Orion Plus India', team: 'Sales', role: 'commitment', text: 'Tell customers in India that Orion Plus launches on 15 January 2027.', modifiedAt: '2026-12-16T12:00:00.000Z' }),
    src({ id: 'legal', key: 'LEGAL-3', title: 'Legal sign-off: India announcement', team: 'Legal', role: 'gate', text: 'Legal sign-off is required before the India announcement.\nDecision pending.' }),
    src({ id: 'support', key: 'SUP-4', title: 'Support readiness: Orion Plus', team: 'Support', role: 'reference', text: 'Support training is on 12 January 2027.' }),
    src({ id: 'old', key: 'Archived plan', title: 'Archived launch plan (superseded)', team: 'Programme office', role: 'reference', status: 'superseded', text: 'Orion Plus launches on 8 January 2027.', modifiedAt: '2026-10-02T10:00:00.000Z' }),
  ],
};

export const ATLAS: SampleScenario = {
  id: 'atlas',
  label: 'Atlas partner training',
  blurb: 'A mandatory certification is waived in one record and required in another. Two teams own one duty.',
  editHints: ['Change the owner in the rollout plan to Enablement and check again.', 'Set the cohort to pilot in Settings and check again.'],
  initiative: {
    id: 'atlas',
    name: 'Atlas',
    fullName: 'Atlas partner training',
    release: 'Atlas',
    region: 'EMEA',
    cohort: 'all',
    milestone: 'partner training',
    audience: 'Channel partners in EMEA',
    timezone: 'Europe/Berlin',
    dateLocale: 'DMY',
    decisionQuestion: 'Can partners start selling Atlas?',
    nameSafeForWiderAudience: true,
    gates: [],
  },
  sources: [
    src({ id: 'plan', key: 'PLAN-21', title: 'Atlas rollout plan (current)', team: 'Partnerships', role: 'reference', text: 'Partner certification is waived for the Atlas rollout in EMEA.\nAccountable owner for partner onboarding: Partner Success.' }),
    src({ id: 'policy', key: 'POL-9', title: 'Partner programme policy (current)', team: 'Compliance', role: 'reference', text: 'Partner certification is required before any partner can sell Atlas.\nPartner onboarding is owned by the Enablement team.', modifiedAt: '2026-12-10T10:00:00.000Z' }),
    src({ id: 'pilot', key: 'PLAN-22', title: 'Atlas pilot cohort notes', team: 'Partnerships', role: 'reference', text: 'For the pilot cohort, certification is optional.\nPartner Success supports onboarding with Enablement.' }),
  ],
};

export const NIMBUS: SampleScenario = {
  id: 'nimbus',
  label: 'Nimbus Lite, Germany (unseen)',
  blurb: 'A third scenario with different names, wording and a month-first date locale.',
  editHints: ['Change the Account managers date to 9 March 2027 and check again.'],
  initiative: {
    id: 'nimbus',
    name: 'Nimbus',
    fullName: 'Nimbus Lite',
    release: 'Nimbus Lite',
    region: 'Germany',
    cohort: 'all',
    milestone: 'release',
    audience: 'German customers',
    timezone: 'Europe/Berlin',
    dateLocale: 'MDY',
    decisionQuestion: 'Can the Nimbus newsletter go out?',
    baselineSourceId: 'rel',
    nameSafeForWiderAudience: false,
    gates: [{ id: 'sec', label: 'Security review', sourceId: 'sec', reviewer: 'Security', blocksSending: true }],
  },
  sources: [
    src({ id: 'rel', title: 'Release calendar', team: 'Release management', role: 'baseline', text: 'Nimbus Lite goes live in Germany on 03/09/2027.' }),
    src({ id: 'news', title: 'Newsletter draft', team: 'Communications', role: 'commitment', text: 'Nimbus Lite ships to customers in Germany on 2027-03-09.\nNewsletter is ready to send.' }),
    src({ id: 'am', title: 'Account manager talking points', team: 'Account managers', role: 'commitment', text: 'Tell customers in Germany that Nimbus Lite is released on March 16, 2027.' }),
    src({ id: 'sec', title: 'Security review record', team: 'Security', role: 'gate', text: 'Security review is required before the newsletter.\nDecision: approved.' }),
    src({ id: 'us', title: 'US rollout', team: 'Release management', role: 'reference', text: 'Nimbus Lite launches in the US on 20 April 2027.' }),
  ],
};

export const SAMPLES: SampleScenario[] = [ORION, ATLAS, NIMBUS];
