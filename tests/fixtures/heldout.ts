import type { RuleId } from '../../src/domain';
import { mk } from './helpers';
import type { SourceDoc, Initiative } from '../../src/domain';

export interface Case {
  id: string;
  sources: SourceDoc[];
  init?: Partial<Initiative>;
  expect: RuleId[]; // expected open finding rules (sorted)
}
const g = { id: 'g', label: 'Finance approval', sourceId: 'g', reviewer: 'Finance', blocksSending: true };
const B = (t: string) => mk('b', 'baseline', t);
const C = (id: string, t: string) => mk(id, 'commitment', t);

/** Held-out paraphrased cases, written after the rules were fixed and not used while tuning. Synthetic. */
export const HELDOUT: Case[] = [
  { id: 'd1', sources: [B('Delivery confirms Zeta goes live in India on 12 April 2027.'), C('c', 'Zeta ships to Indian customers on April 14th, 2027 (launch).')], init: { region: 'India' }, expect: ['date'] },
  { id: 'd2', sources: [B('Zeta general availability in India: 2027-04-12.'), C('c', 'The Zeta rollout date for India is 12 Apr 2027.')], expect: [] },
  { id: 'd3', sources: [B('Zeta will be released in India on 12 April 2027.'), C('c', 'Zeta is released in Brazil on 20 April 2027.')], expect: [] },
  { id: 'd4', sources: [B('Zeta will be released in India on 12 April 2027.'), C('c', 'Kick-off workshop for Zeta is on 20 April 2027.')], expect: [] },
  { id: 'd5', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Zeta might launch on 30 April 2027.')], expect: [] },
  { id: 'd6', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Zeta launches in India on 12 April 2027.'), C('e', 'Zeta is available in India from 13 April 2027.')], expect: ['date'] },
  { id: 'd7', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Customers are told Zeta goes live on 12-14 April 2027.')], expect: [] },
  { id: 'r1', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Zeta launches in India on 12 April 2027. Newsletter cleared to send.'), mk('g', 'gate', 'Finance approval is required first. Approval status: pending.')], init: { gates: [g] }, expect: ['readiness'] },
  { id: 'r2', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Zeta launches in India on 12 April 2027. Newsletter cleared to send.'), mk('g', 'gate', 'Finance approval is required first. Decision: approved.')], init: { gates: [g] }, expect: [] },
  { id: 'r3', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Zeta launches in India on 12 April 2027. Newsletter cleared to send.'), mk('g', 'gate', 'Finance approval is optional. Decision pending.')], init: { gates: [{ ...g, blocksSending: false }] }, expect: [] },
  { id: 'a1', sources: [B('Zeta launches in India on 12 April 2027.'), C('c', 'Finance approved the Zeta messaging.'), mk('g', 'gate', 'Decision: rejected.')], init: { gates: [g] }, expect: ['approval'] },
  { id: 'o1', sources: [mk('a', 'reference', 'The accountable owner for vendor onboarding is Procurement.'), mk('b', 'reference', 'Vendor onboarding is managed by the Finance team.')], expect: ['ownership'] },
  { id: 'o2', sources: [mk('a', 'reference', 'Accountable owner for vendor onboarding: Procurement.'), mk('b', 'reference', 'Finance collaborates on vendor onboarding.')], expect: [] },
  { id: 'q1', sources: [mk('a', 'reference', 'Background checks are mandatory for contractors.'), mk('b', 'reference', 'Background checks are not required for contractors.')], expect: ['requirement'] },
  { id: 'q2', sources: [mk('a', 'reference', 'Background checks are mandatory for contractors.'), mk('b', 'reference', 'For the pilot group, background checks are waived.')], expect: [] },
  { id: 's1', sources: [C('a', 'The Zeta launch includes single sign-on for customers.'), mk('b', 'reference', 'Single sign-on is descoped from Zeta.')], expect: ['scope'] },
  { id: 'p1', sources: [C('a', 'Payments gateway is ready.'), mk('d', 'dependency', 'Payments gateway is blocked.')], expect: ['dependency'] },
  { id: 'k1', sources: [mk('a', 'reference', 'Decision on refund policy: thirty days.'), mk('b', 'reference', 'Decision on refund policy: fourteen days.')], expect: ['decision'] },
  { id: 'k2', sources: [mk('a', 'reference', 'Decision on refund policy: thirty days.'), mk('b', 'reference', 'Decision on refund policy: thirty days.')], expect: [] },
  { id: 'n1', sources: [B('Zeta launches in India on 01/02/2027.'), C('c', 'Zeta launches in India on 02/01/2027.')], init: { dateLocale: 'unknown' }, expect: [] },
];
