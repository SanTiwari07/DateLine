import { useEffect, useState } from 'react';
import type { PrepareFollowUpResponse } from '../../../src/contract';
import type { FollowUp as FollowUpT, Overrides } from '../../../src/domain';
import { ApiError } from './backend';
import { useApp } from './app-state';
import { Sheet } from './ui';

export function FollowUpSheet({ findingId, proposal, onClose, onDone }: { findingId: string; proposal?: Overrides; onClose: () => void; onDone: (f: FollowUpT) => void }) {
  const { backend, initiativeId, mode, announce } = useApp();
  const [prep, setPrep] = useState<PrepareFollowUpResponse>();
  const [project, setProject] = useState<string>();
  const [type, setType] = useState<string>();
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [uncertain, setUncertain] = useState(false);
  const [receipt, setReceipt] = useState<FollowUpT>();

  useEffect(() => {
    let live = true;
    setPrep(undefined);
    setErr(undefined);
    backend.prepareFollowUp(initiativeId!, findingId, { projectKey: project, issueTypeId: type, proposal }).then((p) => { if (live) { setPrep(p); setProject(p.destination.projectKey); } }).catch((e: unknown) => { if (live) setErr(e instanceof ApiError ? e.message : 'Could not prepare the follow-up.'); });
    return () => { live = false; };
  }, [project, type]);

  const proj = prep?.projects.find((p) => p.key === prep.destination.projectKey);
  const needsConfirm = prep ? !prep.destination.audienceKnown : false;
  const blocked = (prep?.requiredFieldsUnsupported.length ?? 0) > 0;

  async function create() {
    if (!prep || !proj) return;
    setBusy(true);
    setErr(undefined);
    try {
      const r = await backend.createFollowUp({ initiativeId: initiativeId!, findingId, token: prep.token, projectKey: prep.destination.projectKey, issueTypeId: type ?? proj.issueTypes.find((t) => /task/i.test(t.name))?.id ?? proj.issueTypes[0]!.id, confirmedAudience: confirmed || !needsConfirm, proposal });
      setReceipt(r.followUp);
      announce(mode === 'sample' ? 'Simulated task recorded locally.' : `Created ${r.followUp.issueKey}.`);
      onDone(r.followUp);
    } catch (e) {
      if (e instanceof ApiError && e.kind === 'uncertain-write') setUncertain(true);
      setErr(e instanceof ApiError ? e.message + (e.traceId ? ` (ref ${e.traceId})` : '') : 'Could not create the task.');
    } finally {
      setBusy(false);
    }
  }

  async function reconcile() {
    if (!prep || !backend.reconcileFollowUp) return;
    setBusy(true);
    try {
      const r = await backend.reconcileFollowUp(initiativeId!, prep.token);
      if (r.followUp) { setReceipt(r.followUp); setUncertain(false); setErr(undefined); onDone(r.followUp); }
      else { setUncertain(false); setErr('No task was created. You can create it again.'); }
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Could not reconcile.'); }
    finally { setBusy(false); }
  }

  if (receipt) {
    return (
      <Sheet title={mode === 'sample' ? 'Simulated task recorded' : 'Follow-up created'} onClose={onClose}>
        <p><strong>{receipt.issueKey}</strong>{receipt.simulated ? ' (sample receipt)' : ''}</p>
        {receipt.simulated ? <p className="hint">This is a local sample receipt. No Jira issue exists and nothing left your browser.</p> : <p>The finding stays open. It closes only after Dateline rechecks the sources.</p>}
        <div className="actions">
          {!receipt.simulated && receipt.issueUrl && <OpenIssue url={receipt.issueUrl} />}
          <button className="btn" onClick={onClose}>Done</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={mode === 'sample' ? 'Simulate a Jira follow-up' : 'Create a Jira follow-up'} onClose={onClose}>
      {mode === 'sample' && <p className="hint">Sample workspace: this records a local receipt only. No external ticket is opened.</p>}
      {!prep && !err && <p className="hint">Preparing…</p>}
      {prep && (
        <>
          <div className="field">
            <label htmlFor="fu-proj">Destination project</label>
            <select id="fu-proj" className="sel" value={prep.destination.projectKey} onChange={(e) => { setProject(e.target.value); setType(undefined); }} disabled={busy}>
              {prep.projects.map((p) => <option key={p.key} value={p.key}>{p.name} ({p.key})</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="fu-type">Issue type</label>
            <select id="fu-type" className="sel" value={type ?? proj?.issueTypes.find((t) => /task/i.test(t.name))?.id ?? proj?.issueTypes[0]?.id} onChange={(e) => setType(e.target.value)} disabled={busy}>
              {proj?.issueTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          {blocked && <p className="err" role="alert">This issue type needs fields Dateline cannot fill: {prep.requiredFieldsUnsupported.join(', ')}. Choose another type.</p>}
          <div className="field">
            <span className="lbl">Exactly what will be written</span>
            <div className="draft" aria-label="Draft text">
              <p><strong>{prep.draft.summary}</strong></p>
              {prep.draft.body.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
          {prep.draft.warnings.map((w, i) => <p key={i} className="hint">{w}</p>)}
          {needsConfirm && (
            <label style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              <span>I understand who can see the destination project.</span>
            </label>
          )}
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
      {uncertain && <div className="actions"><button className="btn" onClick={() => void reconcile()} disabled={busy}>Check whether it was created</button></div>}
      <div className="actions">
        <button className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn primary" onClick={() => void create()} disabled={busy || !prep || blocked || (needsConfirm && !confirmed) || uncertain}>{busy ? 'Creating…' : mode === 'sample' ? 'Simulate task' : 'Create task'}</button>
      </div>
    </Sheet>
  );
}

function OpenIssue({ url }: { url: string }) {
  return (
    <button className="btn primary" onClick={() => { void import('@forge/bridge').then(({ router }) => router.open(url)).catch(() => window.open(url, '_blank', 'noopener')); }}>
      Open in Jira
    </button>
  );
}
export { OpenIssue };
