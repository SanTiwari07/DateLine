// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { App } from '../static/dateline/src/App';

beforeAll(() => {
  window.scrollTo = () => {};
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = '';
});

describe('sample workspace UI', () => {
  it('opens on the decision with two findings and the Legal row', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Can we send the Orion announcement today?' })).toBeTruthy();
    expect(screen.getByText(/Review before sending/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Open findings/ }).textContent).toContain('2');
    expect(screen.getByText('Legal sign-off pending')).toBeTruthy();
    expect(screen.getAllByText('Sample workspace', { selector: 'strong' }).length).toBeGreaterThan(0);
    expect(screen.getByText('Pre-send checklist')).toBeTruthy();
  });

  it('previews a change without altering sources, then cancels instantly', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Review date conflict' }));
    expect(await screen.findByRole('heading', { name: 'Customer launch dates disagree' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Preview a change' }));
    expect(screen.getAllByText('Preview only · No sources changed').length).toBeGreaterThan(0);
    await user.selectOptions(await screen.findByLabelText('Choose an existing date'), '2027-01-15');
    const region = await screen.findByRole('region', { name: 'Preview result' });
    await waitFor(() => expect(within(region).getByText('Marketing: 15 Jan 2027')).toBeTruthy());
    expect(within(region).getByText('Sales: 15 Jan 2027')).toBeTruthy();
    expect(within(region).getByText('Legal sign-off (pending)')).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!);
    expect(screen.queryByText('Preview only · No sources changed')).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Compare' }));
    expect(screen.getAllByText('Differs from baseline')).toHaveLength(2);
  });

  it('simulated follow-up leaves the conflict open and labels the receipt', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Review date conflict' }));
    await user.click(await screen.findByRole('button', { name: 'Create follow-up' }));
    await user.click(await screen.findByRole('button', { name: 'Simulate task' }));
    expect((await screen.findAllByText(/SAMPLE-1/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/No Jira issue exists/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getAllByText('Open').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/In progress|sample receipt/).length).toBeGreaterThan(0);
  });

  it('a source edit plus recheck verifies the date finding, and Findings shows state filters', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Can we send the Orion announcement today?' });
    await user.click(screen.getByRole('button', { name: /^Settings/ }));
    const row = (await screen.findByText('Orion Plus India delivery record')).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: 'Edit text' }));
    const ta = screen.getByLabelText('Edit the sample record, then check again');
    await user.clear(ta);
    await user.type(ta, 'Orion Plus will be available in India on 15 January 2027.');
    await user.click(screen.getByRole('button', { name: 'Save and check again' }));
    await user.click(screen.getByRole('button', { name: /^Findings/ }));
    await waitFor(() => expect(within(screen.getByRole('table')).getByText('Verified')).toBeTruthy());
    expect(within(screen.getByRole('table')).getByText('Legal sign-off is still pending')).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('State'), 'Open');
    expect(within(screen.getByRole('table')).queryByText('Customer launch dates disagree')).toBeNull();
    await user.type(screen.getByLabelText('Search findings'), 'zzzz');
    expect(screen.getByText('No matches for these filters.')).toBeTruthy();
  });

  it('navigates every page from the sidebar and keeps the URL hash in step', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Can we send the Orion announcement today?' });
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    const heads: [RegExp, string][] = [
      [/^Timeline/, 'When is everyone promising it?'],
      [/^What-if lab/, 'If the baseline moved, who would agree?'],
      [/^Sources/, 'What Dateline read'],
      [/^Decisions/, 'Decisions'],
      [/^Activity/, 'What has happened'],
      [/^Report/, 'Pre-send brief'],
      [/^Help/, 'How Dateline works'],
    ];
    for (const [label, h] of heads) {
      await user.click(within(nav).getByRole('button', { name: label }));
      expect((await screen.findAllByRole('heading', { name: h })).length).toBeGreaterThan(0);
    }
    expect(window.location.hash).toBe('#/help');
  });

  it('what-if lab shows that 15 Jan would make both promises agree and Legal stays pending', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Can we send the Orion announcement today?' });
    await user.click(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('button', { name: /^What-if lab/ }));
    expect(await screen.findByText('2 of 2 promises would agree')).toBeTruthy();
    expect(screen.getByText('0 of 2 promises would agree')).toBeTruthy();
    expect(screen.getByText('Most agreement')).toBeTruthy();
    expect(screen.getAllByText(/Legal sign-off: pending/).length).toBeGreaterThan(0);
  });

  it('opens the search palette with Ctrl K and jumps to a page', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Can we send the Orion announcement today?' });
    await user.keyboard('{Control>}k{/Control}');
    const box = await screen.findByRole('combobox', { name: 'Search' });
    await user.type(box, 'report');
    await user.keyboard('{Enter}');
    expect((await screen.findAllByRole('heading', { name: 'Pre-send brief' })).length).toBeGreaterThan(0);
    expect(screen.queryByRole('combobox', { name: 'Search' })).toBeNull();
  });
});
