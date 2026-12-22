import { useState } from 'react';
import type { HistoryKind } from '../../../src/domain';
import { useApp } from './app-state';
import { NavIcon, fmtTime } from './ui';

const LABEL: Record<HistoryKind, string> = {
  'first-detected': 'Detected',
  'evidence-changed': 'Evidence changed',
  'mapping-confirmed': 'Mapping confirmed',
  'follow-up-created': 'Follow-up created',
  rechecked: 'Rechecked',
  'agreement-verified': 'Verified',
  recurred: 'Recurred',
  'insufficient-evidence': 'Needs verification',
  dismissed: 'Dismissed',
  'returned-for-review': 'Returned for review',
  reopened: 'Reopened',
};
const TONE: Partial<Record<HistoryKind, string>> = { 'agreement-verified': 'ok', recurred: 'bad', 'first-detected': 'warn', dismissed: '', 'follow-up-created': '' };
const ICON: Partial<Record<HistoryKind, string>> = { 'agreement-verified': 'check', recurred: 'flag', 'first-detected': 'findings', 'follow-up-created': 'plus', dismissed: 'decisions' };

export function Activity() {
  const { data, go } = useApp();
  const [kind, setKind] = useState<'all' | HistoryKind>('all');
  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const all = Object.values(data.records)
    .flatMap((r) => r.events.map((e) => ({ e, r })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at));
  const kinds = [...new Set(all.map((x) => x.e.kind))];
  const list = all.filter((x) => kind === 'all' || x.e.kind === kind);
  return (
    <div>
      <p className="ctx">Activity</p>
      <h1>What has happened</h1>
      <p className="lead">Every detection, follow-up, recheck and verification for this initiative, newest first. A finding is only marked verified by a recheck of the real sources.</p>
      <div className="chipbar" role="group" aria-label="Event type">
        <button aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All ({all.length})</button>
        {kinds.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{LABEL[k]} ({all.filter((x) => x.e.kind === k).length})</button>)}
      </div>
      {list.length === 0 ? <div className="empty">No activity yet. Check again after a source changes.</div> : (
        <div className="card" style={{ marginTop: 12 }}>
          <ul className="feed">
            {list.map(({ e, r }, i) => (
              <li key={i}>
                <span className={`av ${TONE[e.kind] ?? ''}`}><NavIcon name={ICON[e.kind] ?? 'activity'} /></span>
                <div>
                  <strong>{LABEL[e.kind]}</strong> · <button className="btn quiet sm" onClick={() => go({ tab: 'findings', findingId: r.id, section: 'history' })}>{r.title}</button>
                  <div className="hint">{e.note}</div>
                  {e.before && e.after && <div className="ba" style={{ marginTop: 6 }}><div className="chip bad">{e.before.join('; ')}</div><div className="chip good">{e.after.join('; ')}</div></div>}
                </div>
                <span className="hint">{fmtTime(e.at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
