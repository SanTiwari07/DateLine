import { useState } from 'react';
import { useApp } from './app-state';
import type { Initiative } from '../../../src/domain';
import { Pill, fmtTime } from './ui';

type Sec = 'Sources' | 'Rules' | 'Data';

export function Settings() {
  const { data, mode, backend, initiativeId, check, session, go, announce } = useApp();
  const [sec, setSec] = useState<Sec>('Sources');
  const [editId, setEditId] = useState<string>();
  const [draft, setDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!data || !initiativeId) return <p className="lead">Choose an initiative first.</p>;
  const { initiative: init, evaluation: ev, sources } = data;
  const isAdmin = mode === 'sample' || !!session?.isAdmin;
  const ro = !isAdmin;

  const patch = async (p: Partial<Initiative>) => {
    backend.updateInitiative?.(initiativeId, p);
    await check();
    announce('Setting changed and sources rechecked.');
  };

  return (
    <div>
      <h1>Settings</h1>
      <p className="lead">{ro ? 'You can view these settings. Only a Jira administrator can change them.' : 'Changes are followed by a recheck.'}</p>
      <div className="subtabs" role="tablist" aria-label="Settings sections">
        {(['Sources', 'Rules', 'Data'] as Sec[]).map((s) => (
          <button key={s} role="tab" aria-selected={sec === s} onClick={() => setSec(s)}>{s}</button>
        ))}
      </div>

      {sec === 'Sources' && (
        <div>
          <p className="hint">
            Connected: Jira{mode === 'live' ? `, Confluence ${session?.confluence === 'connected' ? 'connected' : 'not connected (optional)'}` : ' (sample records, no connection)'} · last successful check {fmtTime(data.checkedAt)} · coverage {ev.coverage.read} of {ev.coverage.selected}
          </p>
          <table className="tbl">
            <thead>
              <tr><th scope="col">Record</th><th scope="col">Team</th><th scope="col" className="hide-narrow">Role</th><th scope="col" className="hide-narrow">Product</th><th scope="col" className="hide-narrow">Status</th><th scope="col">{mode === 'sample' ? 'Edit' : ''}</th></tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td>{s.title}</td>
                  <td>{s.team}</td>
                  <td className="hide-narrow">{s.id === init.baselineSourceId ? 'baseline' : s.role}</td>
                  <td className="hide-narrow">{s.product}</td>
                  <td className="hide-narrow">{s.status === 'active' ? <Pill tone="neutral">Current</Pill> : <Pill tone="check">{s.status}</Pill>}</td>
                  <td>{mode === 'sample' && <button className="btn quiet" onClick={() => { setEditId(s.id); setDraft(s.text); }}>Edit text</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {mode === 'sample' && editId && (
            <div className="panel" style={{ marginTop: 16 }}>
              <label className="lbl" htmlFor="ed">Edit the sample record, then check again</label>
              <p className="hint">This simulates a person editing the source. Only a recheck changes a finding.</p>
              <textarea id="ed" className="inp" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <div className="actions">
                <button className="btn" onClick={() => setEditId(undefined)}>Cancel</button>
                <button className="btn primary" onClick={() => { backend.editSource?.(initiativeId, editId, draft); setEditId(undefined); void check(); }}>Save and check again</button>
              </div>
            </div>
          )}
          {mode === 'live' && (
            <div className="actions">
              <button className="btn" disabled={ro} onClick={() => go({ tab: 'setup' })}>Edit sources and mapping</button>
              {ro && <span className="hint">Read-only for non-administrators.</span>}
            </div>
          )}
          {ev.coverage.unreadableCount > 0 && <p className="err" role="alert">{ev.coverage.unreadableCount} selected source(s) could not be read with your permissions, so the check is incomplete.</p>}
        </div>
      )}

      {sec === 'Rules' && (
        <div>
          <div className="panel">
            <h2>Initiative</h2>
            <div className="row2">
              <div className="field"><span className="lbl">Release</span><span>{init.fullName}</span></div>
              <div className="field"><span className="lbl">Region</span><span>{init.region}</span></div>
              <div className="field"><span className="lbl">Milestone</span><span>{init.milestone}</span></div>
              <div className="field"><span className="lbl">Timezone</span><span>{init.timezone}</span></div>
            </div>
            <div className="row2">
              <div className="field">
                <label htmlFor="loc" className="lbl">Date locale</label>
                <select id="loc" className="sel" disabled={ro || mode === 'live'} value={init.dateLocale} onChange={(e) => void patch({ dateLocale: e.target.value as Initiative['dateLocale'] })}>
                  <option value="DMY">Day first (15/01/2027)</option>
                  <option value="MDY">Month first (01/15/2027)</option>
                  <option value="ISO">ISO (2027-01-15)</option>
                  <option value="unknown">Unknown: reject numeric dates</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="base" className="lbl">Planning baseline</label>
                <select id="base" className="sel" disabled={ro || mode === 'live'} value={init.baselineSourceId ?? ''} onChange={(e) => void patch({ baselineSourceId: e.target.value || undefined })}>
                  <option value="">None</option>
                  {sources.map((s) => <option key={s.id} value={s.id}>{s.team}: {s.title}</option>)}
                </select>
              </div>
              {mode === 'sample' && (
                <div className="field">
                  <label htmlFor="coh" className="lbl">Cohort</label>
                  <select id="coh" className="sel" value={init.cohort} onChange={(e) => void patch({ cohort: e.target.value })}>
                    <option value="all">All customers</option>
                    <option value="pilot">Pilot cohort</option>
                  </select>
                </div>
              )}
            </div>
            <p className="hint">The baseline is a comparison point chosen by the decision owner. It is not proof of the correct value.</p>
            <h3>Approval requirements</h3>
            {init.gates.length === 0 ? <p className="hint">None configured.</p> : <ul>{init.gates.map((g) => <li key={g.id}>{g.label}: {g.blocksSending ? 'required before sending' : 'optional, does not block sending'}</li>)}</ul>}
          </div>
          <div className="panel" style={{ marginTop: 16 }}>
            <h2>Evidence needing review</h2>
            {ev.reviewItems.length === 0 && ev.exclusions.length === 0 ? (
              <p className="hint">Nothing needs review.</p>
            ) : (
              <ul>
                {ev.reviewItems.map((r) => <li key={r.id}>{r.message}</li>)}
                {ev.exclusions.map((e, i) => <li key={i}>{sources.find((s) => s.id === e.sourceId)?.team}: "{e.span.text}" excluded. {e.reason}.</li>)}
              </ul>
            )}
          </div>
          <p className="hint" style={{ marginTop: 16 }}>
            Detection runs without any model. Rules implemented: date, readiness, approval, ownership, requirement, scope, dependency, decision. Parsing limits: English statements in plain sentences, tables and labeled lines; one value per sentence.
          </p>
        </div>
      )}

      {sec === 'Data' && (
        <div className="panel">
          <h2>Data</h2>
          {mode === 'sample' ? (
            <>
              <p>Sample edits and receipts stay in this browser session. Nothing is sent anywhere.</p>
              <button className="btn" onClick={() => { backend.resetSample?.(initiativeId); void check(); announce('Sample reset.'); }}>Reset this sample</button>
            </>
          ) : (
            <>
              <p>Stored in Forge hosted storage for this site: initiative configuration, source references (ids and team mapping), finding history with short evidence lines, and follow-up records. Source documents are read on demand and never stored. Records are shown only to people who can read every source behind them.</p>
              {!confirmDelete ? (
                <button className="btn danger" disabled={ro} onClick={() => setConfirmDelete(true)}>Remove this initiative…</button>
              ) : (
                <div className="banner conflict">
                  <div>
                    <strong>Remove {init.fullName}?</strong>
                    This deletes its configuration, history and follow-up links in Dateline. Jira issues already created stay in Jira. This cannot be undone.
                    <div className="actions">
                      <button className="btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
                      <button className="btn danger" onClick={() => void backend.deleteInitiative?.(initiativeId).then(() => { setConfirmDelete(false); location.reload(); })}>Remove permanently</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
