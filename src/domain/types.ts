// Shared domain types. No I/O and no product-specific names live in this layer.

export type Product = 'jira' | 'confluence' | 'sample';
export type SourceRole = 'baseline' | 'commitment' | 'gate' | 'dependency' | 'reference';
export type SourceStatus = 'active' | 'superseded' | 'archived';
export type DateLocale = 'DMY' | 'MDY' | 'ISO' | 'unknown';

export type RuleId =
  | 'date'
  | 'readiness'
  | 'approval'
  | 'ownership'
  | 'requirement'
  | 'scope'
  | 'dependency'
  | 'decision';

export interface SourceDoc {
  id: string; // immutable id (issue id, page id or sample id)
  product: Product;
  key?: string; // human key such as ORN-12, never used by rules
  title: string;
  team: string;
  role: SourceRole;
  text: string; // sanitized plain text, offsets refer to this string
  status: SourceStatus;
  revision: string;
  modifiedAt?: string; // source timestamp (ISO)
  observedAt: string; // Dateline observation time (ISO)
  url?: string;
  mappingConfirmed: boolean;
  region?: string;
  cohort?: string;
}

export interface GateConfig {
  id: string;
  label: string; // e.g. "Legal sign-off"
  sourceId: string; // the record that holds the decision
  reviewer: string; // word used to match "Legal approved" claims
  blocksSending: boolean; // explicit rule that links the gate to sending
}

export interface Initiative {
  id: string;
  name: string; // safe display name, e.g. "Orion"
  fullName: string; // e.g. "Orion Plus"
  release: string;
  region: string;
  cohort: string; // 'all' by default
  milestone: string; // e.g. "general availability"
  audience: string;
  timezone: string;
  dateLocale: DateLocale;
  decisionQuestion: string;
  baselineSourceId?: string;
  gates: GateConfig[];
  nameSafeForWiderAudience: boolean;
}

export interface Span {
  start: number;
  end: number;
  text: string;
}

export type ClaimKind =
  | 'date'
  | 'readiness'
  | 'gate-state'
  | 'approval-claim'
  | 'owner'
  | 'requirement'
  | 'inclusion'
  | 'deferral'
  | 'availability'
  | 'decision';

export type Modality = 'confirmed' | 'target' | 'withdrawn';
export type EvidenceQuality = 'confirmed-mapping' | 'direct-evidence' | 'needs-review';

export interface Claim {
  id: string;
  sourceId: string;
  kind: ClaimKind;
  subject: string; // normalized subject key
  attribute: string;
  value: string; // normalized value (ISO date, owner name, answer, pending...)
  display: string; // human readable value
  polarity: 1 | -1;
  modality: Modality;
  region: string;
  cohort: string;
  span: Span; // exact span inside source text that carries the value
  sentence: Span;
  exclusive?: boolean;
  supersedes?: boolean;
  exception?: boolean;
  dateEnd?: string; // for ranges
  quality: EvidenceQuality;
}

export interface Exclusion {
  sourceId: string;
  span: Span;
  sentence: Span;
  reason: string;
  category:
    | 'different-milestone'
    | 'different-region'
    | 'different-cohort'
    | 'superseded'
    | 'not-confirmed'
    | 'withdrawn'
    | 'exception'
    | 'contributor'
    | 'ambiguous';
}

export interface ReviewItem {
  id: string;
  kind: 'ambiguous-date' | 'target-vs-confirmed' | 'missing-baseline' | 'missing-gate-state' | 'no-commitments' | 'baseline-disagree';
  message: string;
  sourceIds: string[];
  span?: Span;
}

export interface Finding {
  id: string; // stable group id
  rule: RuleId;
  title: string;
  summary: string;
  teams: string[];
  sourceIds: string[]; // every source that carries supporting evidence
  claimIds: string[];
  baselineClaimId?: string;
  affected: { sourceId: string; claimId: string; team: string }[]; // each commitment counted once
  mandatory: boolean;
  quality: EvidenceQuality;
  fingerprint: string;
  whyFlagged: string[];
  gateId?: string;
}

export interface Satisfied {
  id: string; // same group id the finding would have
  rule: RuleId;
  summary: string;
  claimIds: string[];
  sourceIds: string[];
}

export interface Coverage {
  selected: number;
  read: number;
  complete: boolean;
  unreadableCount: number; // never identifies which
}

export interface Evaluation {
  initiativeId: string;
  checkedAt: string;
  claims: Claim[];
  exclusions: Exclusion[];
  reviewItems: ReviewItem[];
  findings: Finding[];
  satisfied: Satisfied[];
  coverage: Coverage;
  gates: GateStatus[];
  baseline?: { sourceId: string; claimId: string; value: string; display: string };
  commitments: CommitmentStatus[];
  allConfiguredChecksPassed: boolean;
  scope: string;
}

export interface GateStatus {
  gateId: string;
  label: string;
  state: 'approved' | 'pending' | 'rejected' | 'unknown';
  claimId?: string;
  blocksSending: boolean;
}

export interface CommitmentStatus {
  sourceId: string;
  claimId: string;
  team: string;
  value: string;
  display: string;
  state: 'agrees' | 'disagrees';
}

export interface Overrides {
  baselineDate?: string; // ISO
  commitmentDates?: Record<string, string>; // sourceId -> ISO
  gateStates?: Record<string, GateStatus['state']>; // not exposed in UI for Orion
}

export interface PreviewResult {
  overrides: Overrides;
  evaluation: Evaluation;
  wouldAgree: CommitmentStatus[];
  stillDisagree: CommitmentStatus[];
  stillRequired: GateStatus[];
  cannotVerify: string[]; // source ids lacking a comparable claim
  clearedFindingIds: string[];
  remainingFindingIds: string[];
  persisted: false;
}

export type FindingState = 'open' | 'verified' | 'dismissed' | 'insufficient-evidence';

export type HistoryKind =
  | 'first-detected'
  | 'evidence-changed'
  | 'mapping-confirmed'
  | 'follow-up-created'
  | 'rechecked'
  | 'agreement-verified'
  | 'recurred'
  | 'insufficient-evidence'
  | 'dismissed'
  | 'returned-for-review'
  | 'reopened';

export interface HistoryEvent {
  at: string; // Dateline observation time
  kind: HistoryKind;
  note: string;
  sourceChangedAt?: string; // source timestamp when known
  actor?: string;
  before?: string[]; // short evidence lines
  after?: string[];
}

export interface FindingRecord {
  id: string;
  rule: RuleId;
  title: string;
  state: FindingState;
  fingerprint: string;
  involvedSourceIds: string[];
  firstDetectedAt: string;
  lastCheckedAt: string;
  lastEvidence: string[]; // short lines, for before/after
  followUpToken?: string;
  dismissal?: { reason: string; fingerprint: string; at: string; actor: string };
  events: HistoryEvent[];
}

export interface FollowUp {
  token: string; // idempotency token
  findingId: string;
  status: 'preparing' | 'created' | 'failed' | 'uncertain';
  issueKey?: string;
  issueUrl?: string;
  summary: string;
  createdAt: string;
  actor: string;
  simulated: boolean;
}
