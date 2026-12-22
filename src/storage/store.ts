import { kvs } from '@forge/kvs';
import type { StoredInitiative } from '../contract';
import type { FollowUp } from '../domain/types';
import type { Records } from '../domain/reconcile';

/** Forge-hosted storage. Stores configuration, minimal finding records and follow-up intents. No raw source text. */
export interface Config {
  version: 1;
  initiatives: StoredInitiative[];
}

/**
 * Account ids are personal data, so they are never stored: every write goes through here,
 * which replaces who-did-it fields with a neutral label (this also cleans older records).
 */
const put = (key: string, value: unknown): Promise<void> => kvs.set(key, withoutPeople(value));
function withoutPeople<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (k, v: unknown) => (k === 'actor' || k === 'updatedBy' ? 'site user' : v))) as T;
}

const EMPTY: Config = { version: 1, initiatives: [] };

export async function getConfig(): Promise<Config> {
  return (await kvs.get<Config>('config')) ?? EMPTY;
}
export async function setConfig(c: Config): Promise<void> {
  await put('config', c);
}
export async function getRecords(initiativeId: string): Promise<Records> {
  return (await kvs.get<Records>(`records:${initiativeId}`)) ?? {};
}
export async function setRecords(initiativeId: string, r: Records): Promise<void> {
  await put(`records:${initiativeId}`, r);
}
export async function getFollowUps(initiativeId: string): Promise<FollowUp[]> {
  return (await kvs.get<FollowUp[]>(`followups:${initiativeId}`)) ?? [];
}
export async function setFollowUps(initiativeId: string, f: FollowUp[]): Promise<void> {
  await put(`followups:${initiativeId}`, f);
}
export async function getLastScan(initiativeId: string): Promise<string | undefined> {
  return kvs.get<string>(`scan:${initiativeId}`);
}
export async function setLastScan(initiativeId: string, startedAt: string): Promise<void> {
  await put(`scan:${initiativeId}`, startedAt);
}

/**
 * Atomically claim an idempotency token. Returns true when this call created the intent.
 * FAIL_IF_EXISTS makes concurrent double-clicks and retries safe: only one caller can win.
 */
export async function claimIntent(token: string, intent: FollowUp): Promise<boolean> {
  try {
    await kvs.set(`intent:${token}`, withoutPeople(intent), { keyPolicy: 'FAIL_IF_EXISTS' });
    return true;
  } catch {
    return false;
  }
}
export async function getIntent(token: string): Promise<FollowUp | undefined> {
  return kvs.get<FollowUp>(`intent:${token}`);
}
export async function putIntent(token: string, intent: FollowUp): Promise<void> {
  await put(`intent:${token}`, intent);
}
export async function deleteInitiativeData(initiativeId: string): Promise<void> {
  const tokens = (await getFollowUps(initiativeId)).map((f) => f.token);
  await Promise.all([...tokens.map((t) => kvs.delete(`intent:${t}`)), kvs.delete(`records:${initiativeId}`), kvs.delete(`followups:${initiativeId}`), kvs.delete(`scan:${initiativeId}`)]);
}
