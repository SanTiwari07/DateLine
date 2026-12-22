// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
const ctx = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@forge/bridge', () => ({ invoke, view: { getContext: async () => ctx.value, theme: { enable: async () => {} } } }));

import { App } from '../static/dateline/src/App';
import { createLiveBackend } from '../static/dateline/src/backend';

describe('first open inside Jira', () => {
  beforeEach(() => {
    window.scrollTo = () => {};
    (window as unknown as Record<string, unknown>).__bridge = {};
    invoke.mockReset();
    invoke.mockImplementation(async (fn: string) =>
      fn === 'bootstrap'
        ? { ok: true, data: { initiatives: [], isAdmin: true, confluence: 'connected', accountId: 'a1', siteUrl: 'https://example.atlassian.net' } }
        : { ok: false, kind: 'not-found', message: 'That initiative no longer exists.', traceId: 't' });
  });
  afterEach(() => {
    cleanup();
    delete (window as unknown as Record<string, unknown>).__bridge;
  });

  it('shows the welcome screen without checking the sample initiative', async () => {
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Connect sources' })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 50));
    expect(invoke.mock.calls.map((c) => c[0])).not.toContain('check');
    expect(screen.queryByText(/no longer exists/)).toBeNull();
  });

  it('links a follow-up to the Dateline page, not the Jira home page', async () => {
    const app = '8c48f3aa-f131-4d72-999d-cf7880bc4f35';
    const env = 'b65ef124-b084-4306-b003-1af222985d14';
    invoke.mockImplementation(async () => ({ ok: true, prepared: {} }));
    ctx.value = { siteUrl: 'https://example.atlassian.net', localId: `ari:cloud:ecosystem::extension/${app}/${env}/static/dateline-global-page` };
    await createLiveBackend().prepareFollowUp('orion', 'date:1', {});
    ctx.value = { siteUrl: 'https://example.atlassian.net' };
    await createLiveBackend().prepareFollowUp('orion', 'date:1', {});
    expect(invoke.mock.calls.map((c) => (c[1] as { link: string }).link)).toEqual([`https://example.atlassian.net/jira/apps/${app}/${env}`, 'https://example.atlassian.net']);
  });
});
