// Contract shared by resolvers (server) and the Custom UI. Typed inputs and outputs only.
import type { Evaluation, FollowUp, Initiative, Overrides, PreviewResult, SourceDoc, SourceRole } from './domain/types';
import type { Records } from './domain/reconcile';
import type { Destination, FollowUpDraft } from './domain/followup';

export type ErrorKind = 'validation' | 'authorization' | 'not-found' | 'obsolete' | 'disconnected' | 'rate-limit' | 'transient' | 'uncertain-write' | 'conflict';

export interface ApiFailure {
  ok: false;
  kind: ErrorKind;
  message: string; // safe to show
  traceId: string; // non-sensitive
  retryAfterSeconds?: number;
}
export type ApiResult<T> = ({ ok: true } & T) | ApiFailure;

export interface SourceRef {
  id: string; // immutable id: Jira issue id or Confluence page id
  product: 'jira' | 'confluence';
  key?: string;
  team: string;
  role: SourceRole;
  mappingConfirmed: boolean;
  region?: string;
  cohort?: string;
}

export interface StoredInitiative {
  initiative: Initiative;
  sources: SourceRef[];
  updatedAt: string;
  updatedBy: string;
}

export interface SourceView {
  id: string;
  key?: string;
  title: string;
  team: string;
  role: SourceRole;
  product: SourceDoc['product'];
  url?: string;
  text: string;
  status: SourceDoc['status'];
  revision: string;
  modifiedAt?: string;
  observedAt: string;
  mappingConfirmed: boolean;
}

export interface Bootstrap {
  mode: 'live';
  accountId: string;
  isAdmin: boolean;
  siteUrl: string;
  confluence: 'connected' | 'not-connected' | 'unknown';
  initiatives: StoredInitiative[];
}

export interface CheckResponse {
  initiativeId: string;
  initiative: Initiative;
  checkedAt: string;
  evaluation: Evaluation;
  sources: SourceView[];
  records: Records;
  followUps: FollowUp[];
  snapshot: string; // fingerprint of source revisions used
  persisted: boolean; // false when coverage was incomplete or another scan was newer
  traceId: string;
}

export interface PreviewResponse {
  preview: PreviewResult;
  snapshot: string;
  stale: boolean; // true when a source changed since the snapshot the UI holds
}

export interface IssueHit {
  id: string;
  key: string;
  summary: string;
  project: string;
  status: string;
}
export interface PageHit {
  id: string;
  title: string;
  space: string;
}

export interface ProjectOption {
  key: string;
  name: string;
  issueTypes: { id: string; name: string }[];
}

export interface PrepareFollowUpResponse {
  destination: Destination;
  draft: FollowUpDraft;
  token: string;
  projects: ProjectOption[];
  requiredFieldsUnsupported: string[]; // names of required fields the app cannot fill
}

export interface CreateFollowUpResponse {
  followUp: FollowUp;
  reused: boolean;
}

export interface DatelineApi {
  mode: 'sample' | 'live';
  bootstrap(): Promise<ApiResult<{ data: Bootstrap }>>;
}

export type { Destination, FollowUp, FollowUpDraft, Initiative, Overrides, PreviewResult };
