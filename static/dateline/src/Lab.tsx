import { useEffect, useMemo, useState } from 'react';
import { formatIso, isValidIso } from '../../../src/domain';
import type { PreviewResult } from '../../../src/domain';
import { useApp } from './app-state';
import { NavIcon, Pill } from './ui';

interface Cand {
  iso: string;
  result?: PreviewResult;
  stale?: boolean;
  failed?: boolean;
}

/** What-if lab: try every date already on the table, see who would agree. Reads only; nothing is written. */
export function Lab() {
  const { data, backend, initiativeId, go, startPreview, setOverrides, announce } = useApp();
  const [custom, setCustom] = useState('');
  const [added, setAdded] = useState<string[]>([]);
  const [cands, setCands] = useState<Record<string, Cand>>({});

  const baseDates = useMemo(() => {
    if (!data) return [];
    const ev = data.evaluation;
    return [...new Set([...(ev.baseline ? [ev.baseline.value] : []), ...ev.commitments.map((c) => c.value)])].sort();
  }, [data]);
  const dates = useMemo(() => [...new Set([...baseDates, ...added])].sort(), [baseDates, added]);

  useEffect(() => {
    if (!data || !initiativeId) return;
    let live = true;
    void Promise.all(
      dates.map(async (iso): Promise<Cand> => {
        try {
          const r = await backend.preview(initiativeId, { baselineDate: iso }, data.snapshot);
          return { iso, result: r.preview, stale: r.stale };
        } catch {
          return { iso, failed: true };
        }
      }),
    ).then((list) => { if (live) setCands(Object.fromEntries(list.map((c) => [c.iso, c]))); });
    return () => { live = false; };
  }, [data, initiativeId, backend, dates]);

  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const ev = data.evaluation;
  const total = ev.commitments.length;
  const dateFinding = ev.findings.find((f) => f.rule === 'date');
  const scored = dates.map((d) => ({ d, c: cands[d], agree: cands[d]?.result?.wouldAgree.length ?? -1 }));
  const bestScore = Math.max(...scored.map((s) => s.agree), -1);
  const addCustom = () => {
    if (!isValidIso(custom)) return;
    setAdded((a) => (a.includes(custom) ? a : [...a, custom]));
    announce(`Added ${formatIso(custom)} to the comparison.`);
    setCustom('');
  };
  const open = (iso: string, section: 'impact') => {
    if (!dateFinding) return;
    startPreview();
    setOverrides({ baselineDate: iso });
    go({ tab: 'findings', findingId: dateFinding.id, section });
  };

  return (
    <div>
      <p className="ctx">What-if lab</p>
      <h1>If the baseline moved, who would agree?</h1>
      <p className="lead">Dateline tries each date already on the table as the baseline and recounts, in memory. Nothing in Jira or Confluence changes. Approvals are not affected by dates and stay as they are.</p>

      <div className="banner info" role="note"><NavIcon name="spark" /><div><strong>Preview only · No sources changed</strong>Counts below come from the same engine that produced the findings.</div></div>

      {total === 0 ? <div className="empty">No customer promises to compare yet.</div> : (
        <div style={{ display: 'grid', gap: 14 }}>
          {scored.map(({ d, c, agree }) => {
            const r = c?.result;
            const isBest = agree === bestScore && bestScore >= 0 && agree > 0;
            const current = ev.baseline?.value === d;
            return (
              <div key={d} className={`cand ${isBest ? 'best' : ''}`}>
                <div className="d">{formatIso(d).slice(0, -5)}<small>{formatIso(d).slice(-4)}{current ? ' · current baseline' : ''}</small></div>
                <div>
                  {!c ? <span className="hint">Working it out…</span> : c.failed ? <span className="err">Could not preview this date.</span> : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontWeight: 700 }}>
                        <span>{agree} of {total} promises would agree</span>
                        {isBest && <Pill tone="ok">Most agreement</Pill>}
                      </div>
                      <div className={`bar ${agree === total ? '' : agree === 0 ? 'bad' : 'warn'}`} role="img" aria-label={`${agree} of ${total}`}><i style={{ width: `${total ? (agree / total) * 100 : 0}%` }} /></div>
                      <div className="chips">
                        {r?.wouldAgree.map((x) => <span key={x.claimId} className="chip good">✓ {x.team}</span>)}
                        {r?.stillDisagree.map((x) => <span key={x.claimId} className="chip bad">✕ {x.team} ({formatIso(x.value).slice(0, -5)})</span>)}
                        {r?.stillRequired.map((g) => <span key={g.gateId} className="chip dim">{g.label}: {g.state}</span>)}
                      </div>
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn" disabled={!dateFinding || !r} onClick={() => open(d, 'impact')}>Open preview <NavIcon name="arrow" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="sec card" style={{ maxWidth: 520 }}>
        <h3>Try another date</h3>
        <p className="hint">Add any date to compare it alongside the others.</p>
        <div className="actions" style={{ margin: '8px 0 0' }}>
          <label className="sr" htmlFor="lab-date">Date to try</label>
          <input id="lab-date" className="inp" type="date" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button className="btn primary" disabled={!isValidIso(custom)} onClick={addCustom}><NavIcon name="plus" /> Add</button>
          {added.length > 0 && <button className="btn quiet" onClick={() => setAdded([])}>Clear added</button>}
        </div>
      </section>
      <p className="hint" style={{ marginTop: 16 }}>“Most agreement” counts matching promises only. It is not a recommendation: the right date depends on what can actually be delivered.</p>
    </div>
  );
}
