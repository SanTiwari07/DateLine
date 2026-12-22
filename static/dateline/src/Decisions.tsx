import { useState } from 'react';
import { useApp } from './app-state';
import { buildRows, RULE_LABEL } from './selectors';
import { OpenIssue } from './FollowUp';
import { Pill, fmtTime } from './ui';

type View = 'Active' | 'Needs verification' | 'Verified' | 'Dismissed';

export function Decisions() {
  const { data, go } = useApp();
  const [view, setView] = useState<View>('Active');
  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const rows = buildRows(data);
  const pick = (v: View) => rows.filter((r) => (v === 'Active' ? r.workflow === 'Open' || r.workflow === 'In progress' : r.workflow === v));
  const list = pick(view);
  return (
    <div>
      <h1>Decisions</h1>
      <p className="lead">Follow-ups and their evidence state. A completed task never closes a finding: only a recheck does.</p>
      <div className="subtabs" role="tablist" aria-label="Decision views">
        {(['Active', 'Needs verification', 'Verified', 'Dismissed'] as View[]).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}>{v} ({pick(v).length})</button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="empty">{view === 'Active' ? 'No active decisions. Create a follow-up from a finding.' : `Nothing is ${view.toLowerCase()}.`}</div>
      ) : (
        <table className="tbl">
          <thead><tr><th scope="col">Decision</th><th scope="col" className="hide-narrow">Type</th><th scope="col">Follow-up task</th><th scope="col">Evidence</th><th scope="col" className="hide-narrow">Updated</th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td><button className="ttl" onClick={() => go({ tab: 'findings', findingId: r.id, section: 'compare' })}>{r.title}</button></td>
                <td className="hide-narrow">{RULE_LABEL[r.rule]}</td>
                <td>{r.followUp ? <span>{r.followUp.issueKey}{r.followUp.simulated ? ' (sample receipt)' : ''} <Pill tone="info">In progress</Pill>{r.followUp.issueUrl && !r.followUp.simulated && <> <OpenIssue url={r.followUp.issueUrl} /></>}</span> : <span className="hint">None yet</span>}</td>
                <td><Pill tone={r.workflow === 'Verified' ? 'ok' : r.workflow === 'Open' || r.workflow === 'In progress' ? 'conflict' : r.workflow === 'Dismissed' ? 'neutral' : 'check'}>{r.workflow === 'Open' || r.workflow === 'In progress' ? 'Conflict open' : r.workflow}</Pill></td>
                <td className="hide-narrow">{fmtTime(r.lastChange)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
