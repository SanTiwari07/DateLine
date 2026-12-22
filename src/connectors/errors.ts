import type { ErrorKind } from '../contract';

export class ConnectorError extends Error {
  constructor(
    public readonly kind: ErrorKind,
    message: string,
    public readonly status?: number,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}

export function kindForStatus(status: number): ErrorKind {
  if (status === 401 || status === 403) return 'authorization';
  if (status === 404 || status === 410) return 'not-found';
  if (status === 400 || status === 422) return 'validation';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate-limit';
  return 'transient';
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Reads retry transient failures with bounded backoff and honor Retry-After.
 * Writes are never retried here.
 */
export async function withReadRetry<T>(fn: () => Promise<{ status: number; headers: { get(n: string): string | null }; ok: boolean; json(): Promise<unknown> }>, parse: (j: unknown) => T, attempts = 3): Promise<T> {
  let last: ConnectorError | undefined;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fn();
      if (res.ok) return parse(await res.json());
      const retryAfter = Number(res.headers.get('retry-after')) || undefined;
      last = new ConnectorError(kindForStatus(res.status), `Request failed (${res.status})`, res.status, retryAfter);
      if (last.kind !== 'rate-limit' && last.kind !== 'transient') throw last;
      if (i < attempts - 1) await sleep(Math.min((retryAfter ?? 2 ** i) * 1000, 4000));
    } catch (e) {
      if (e instanceof ConnectorError && e.kind !== 'transient' && e.kind !== 'rate-limit') throw e;
      last = e instanceof ConnectorError ? e : new ConnectorError('transient', 'Network error');
      if (i < attempts - 1) await sleep(Math.min(2 ** i * 500, 3000));
    }
  }
  throw last ?? new ConnectorError('transient', 'Request failed');
}
