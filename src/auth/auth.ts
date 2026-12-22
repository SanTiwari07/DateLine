import api from '@forge/api';
import { ConnectorError } from '../connectors/errors';
import { myPermission } from '../connectors/jira';

export interface Caller {
  accountId: string;
  siteUrl: string;
  user: ReturnType<typeof api.asUser>;
}

/** Caller identity always comes from the Forge context, never from the payload. */
export function callerFrom(ctx: Record<string, unknown>): Caller {
  const accountId = typeof ctx.accountId === 'string' ? ctx.accountId : '';
  if (!accountId) throw new ConnectorError('authorization', 'Sign in to Jira to use Dateline.');
  const siteUrl = typeof ctx.siteUrl === 'string' ? ctx.siteUrl.replace(/\/$/, '') : '';
  return { accountId, siteUrl, user: api.asUser() };
}

export async function requireAdmin(c: Caller): Promise<void> {
  const ok = await myPermission(c.user, 'ADMINISTER').catch(() => false);
  if (!ok) throw new ConnectorError('authorization', 'Only a Jira administrator can change global Dateline settings.');
}
