import { useApp } from './app-state';
import { NavIcon } from './ui';

const RULES: { name: string; q: string; ex: string }[] = [
  { name: 'Date', q: 'Do customer-facing promises match the delivery baseline?', ex: 'Marketing says 22 Jan, Operations says 15 Jan.' },
  { name: 'Readiness', q: 'Is something described as ready while its approval is still pending?', ex: '“Ready to send” next to “Decision pending”.' },
  { name: 'Approval', q: 'Has the required reviewer actually approved?', ex: 'Legal sign-off: pending, approved or rejected.' },
  { name: 'Ownership', q: 'Do two records name different single owners?', ex: '“Owner: Priya” versus “Accountable owner: Dev”.' },
  { name: 'Requirement', q: 'Does one record require what another waives?', ex: '“Training required” versus “Training optional”.' },
  { name: 'Scope', q: 'Is something included in one record and deferred in another?', ex: '“Includes SSO” versus “SSO deferred”.' },
  { name: 'Dependency', q: 'Does a plan rely on something marked unavailable?', ex: '“Depends on the billing API” versus “billing API unavailable”.' },
  { name: 'Decision', q: 'Does a newer decision replace an older one?', ex: '“This replaces the earlier decision.”' },
];

const KEYS: [string, string][] = [['Ctrl K  /  ⌘ K', 'Search and jump anywhere'], ['?', 'Show this page'], ['Esc', 'Close dialogs, exit focus view'], ['g then o', 'Go to Overview'], ['g then f', 'Go to Findings'], ['g then l', 'Go to What-if lab'], ['g then r', 'Go to Report']];

export function Help() {
  const { go } = useApp();
  return (
    <div>
      <p className="ctx">Help</p>
      <h1>How Dateline works</h1>
      <p className="lead">Dateline reads the records you choose, pulls out dates and approvals with the exact words that say them, and lines them up. It never guesses silently: what it ignores, it tells you.</p>

      <div className="grid c3" style={{ marginBottom: 12 }}>
        <div className="card"><h3>1. Read</h3><p className="hint">Jira issues and optional same-site Confluence pages, read as you. A page you can’t open is dropped, and coverage says the result is incomplete.</p></div>
        <div className="card"><h3>2. Compare</h3><p className="hint">Deterministic rules, no AI model. The same input always gives the same answer, with the quoted source text beside it.</p></div>
        <div className="card"><h3>3. Verify</h3><p className="hint">A finding closes only when a recheck of the real sources no longer shows the disagreement. A finished task does not close it.</p></div>
      </div>

      <section className="sec">
        <h2>What it checks</h2>
        <div className="grid c2">
          {RULES.map((r) => (
            <div key={r.name} className="card rulecard">
              <h3><NavIcon name="check" /> {r.name}</h3>
              <div>{r.q}</div>
              <div className="ex">{r.ex}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <h2>What it ignores on purpose</h2>
        <div className="card">
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>Dates for a different milestone (training, kickoff, due dates) are not launch dates.</li>
            <li>Dates for another region or a pilot cohort.</li>
            <li>Archived or superseded plans, and text marked withdrawn.</li>
            <li>Target or tentative wording is sent to review instead of being treated as a promise.</li>
          </ul>
        </div>
      </section>

      <div className="grid c2 sec">
        <section className="card">
          <h2>Safety</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>Preview never writes anything.</li>
            <li>The only write is one Jira follow-up, after you confirm, created once even on a double click.</li>
            <li>All reads use your own permissions. Hidden sources are never named.</li>
            <li>“All checks passed” is a statement about what was compared, never a launch approval.</li>
          </ul>
        </section>
        <section className="card">
          <h2>Keyboard</h2>
          {KEYS.map(([k, v]) => <div key={k} className="kbdrow"><span>{v}</span><kbd>{k}</kbd></div>)}
        </section>
      </div>

      <section className="sec">
        <h2>Honest limits</h2>
        <p className="lead">Detection is pattern-based and tuned for English. Unusual phrasing can be missed, which is why every result shows its evidence. Measured results on a held-out set are published in the repository.</p>
        <div className="actions"><button className="btn primary" onClick={() => go({ tab: 'overview' })}>Back to the overview</button></div>
      </section>
    </div>
  );
}
