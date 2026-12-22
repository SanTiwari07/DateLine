import { daysBetween, findDates, formatIso, formatIsoShort } from '../../../src/domain';
import { useApp } from './app-state';
import { Pill } from './ui';

interface Pt {
  iso: string;
  labels: string[];
  kind: 'base' | 'bad' | 'good' | 'ghost';
  reasons: string[];
}

export function usePoints(): { points: Pt[]; ignored: { iso: string; team: string; reason: string; text: string }[] } {
  const { data } = useApp();
  if (!data) return { points: [], ignored: [] };
  const ev = data.evaluation;
  const teamOf = (id: string) => data.sources.find((s) => s.id === id)?.team ?? 'Source';
  const map = new Map<string, Pt>();
  const add = (iso: string, label: string, kind: Pt['kind'], reason?: string) => {
    const cur = map.get(iso);
    const rank = { base: 3, bad: 2, good: 1, ghost: 0 } as const;
    if (!cur) { map.set(iso, { iso, labels: [label], kind, reasons: reason ? [reason] : [] }); return; }
    cur.labels.push(label);
    if (reason) cur.reasons.push(reason);
    if (rank[kind] > rank[cur.kind]) cur.kind = kind;
  };
  if (ev.baseline) add(ev.baseline.value, `${teamOf(ev.baseline.sourceId)} (baseline)`, 'base');
  for (const c of ev.commitments) add(c.value, c.team, c.state === 'agrees' ? 'good' : 'bad');
  const ignored: { iso: string; team: string; reason: string; text: string }[] = [];
  for (const x of ev.exclusions) {
    const f = findDates(x.span.text, data.initiative.dateLocale).find((d) => d.iso);
    if (!f?.iso) continue;
    ignored.push({ iso: f.iso, team: teamOf(x.sourceId), reason: x.reason, text: x.span.text });
    add(f.iso, `${teamOf(x.sourceId)} (ignored)`, 'ghost', x.reason);
  }
  return { points: [...map.values()].sort((a, b) => a.iso.localeCompare(b.iso)), ignored };
}

export function DateAxis({ compact }: { compact?: boolean }) {
  const { data, go } = useApp();
  const { points } = usePoints();
  if (!data || points.length === 0) return <p className="hint">No dates to place yet.</p>;
  const today = new Date().toISOString().slice(0, 10);
  let min = points[0]!.iso;
  const max = points[points.length - 1]!.iso;
  const withToday = daysBetween(today, min) <= 60 && daysBetween(today, min) >= 0;
  if (withToday) min = today;
  const span = Math.max(7, daysBetween(min, max));
  const pos = (iso: string) => 7 + (daysBetween(min, iso) / span) * 86;
  const dateFinding = data.evaluation.findings.find((f) => f.rule === 'date');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => new Date(Date.parse(`${min}T00:00:00Z`) + t * span * 86400000).toISOString().slice(0, 10));
  return (
    <div className={`axis${compact ? ' compact' : ''}`} role="group" aria-label="Dates on a timeline">
      <div className="rail" />
      {ticks.map((t, i) => (
        <span key={t}>
          <span className="tickmark" style={{ left: `${7 + i * 21.5}%` }} />
          <span className="tick" style={{ left: `${7 + i * 21.5}%` }}>{formatIsoShort(t)}</span>
        </span>
      ))}
      {withToday && <div className="today" style={{ left: `${pos(today)}%` }}><span>Today</span></div>}
      {points.map((p, i) => (
        <button
          key={p.iso}
          className={`pt ${i % 2 === 0 ? 'up' : 'down'} ${p.kind}`}
          style={{ left: `${pos(p.iso)}%` }}
          onClick={() => (p.kind === 'ghost' ? go({ tab: 'sources' }) : go({ tab: 'findings', findingId: dateFinding?.id, section: 'compare' }))}
          aria-label={`${formatIso(p.iso)}: ${p.labels.join(', ')}`}
          title={p.reasons.join('; ') || undefined}
        >
          <span className="tag">{formatIsoShort(p.iso)} {formatIso(p.iso).slice(-4)}<small>{p.labels.join(', ')}</small></span>
          <span className="dot" />
        </button>
      ))}
    </div>
  );
}

export function Timeline() {
  const { data, go } = useApp();
  const { points, ignored } = usePoints();
  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const ev = data.evaluation;
  const today = new Date().toISOString().slice(0, 10);
  const base = ev.baseline?.value;
  const rows = ev.commitments.map((c) => ({ ...c, delta: base ? daysBetween(base, c.value) : 0 }));
  const spread = rows.length ? Math.max(...rows.map((r) => Math.abs(r.delta))) : 0;
  return (
    <div>
      <p className="ctx">Timeline</p>
      <h1>When is everyone promising it?</h1>
      <p className="lead">Every launch date Dateline found, on one line. Hollow markers are dates it deliberately ignored because they describe something else.</p>
      <div className="grid c3" style={{ marginBottom: 20 }}>
        <div className="card stat"><div className="num">{base ? Math.max(0, daysBetween(today, base)) : '–'}</div><div><div className="lbl2" style={{ marginTop: 0 }}>Days to baseline</div><div className="sub">{base ? `from today to ${formatIso(base)}` : 'no baseline yet'}</div></div></div>
        <div className="card stat"><div className="num" style={{ color: spread ? 'var(--c-conflict)' : 'var(--c-ok)' }}>{spread}</div><div><div className="lbl2" style={{ marginTop: 0 }}>Days of widest gap</div><div className="sub">between a promise and the baseline</div></div></div>
        <div className="card stat"><div className="num">{ignored.length}</div><div><div className="lbl2" style={{ marginTop: 0 }}>Dates ignored</div><div className="sub">different region, cohort or milestone</div></div></div>
      </div>
      <div className="card"><DateAxis /></div>

      <section className="sec">
        <h2>Promises against the baseline</h2>
        {rows.length === 0 ? <div className="empty">No customer-facing promises found yet.</div> : (
          <table className="tbl">
            <thead><tr><th scope="col">Team</th><th scope="col">Date</th><th scope="col">Versus baseline</th><th scope="col">State</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.claimId}>
                  <td><strong>{r.team}</strong></td>
                  <td>{formatIso(r.value)}</td>
                  <td>{r.delta === 0 ? 'Same day' : `${Math.abs(r.delta)} days ${r.delta > 0 ? 'later' : 'earlier'}`}</td>
                  <td><Pill tone={r.state === 'agrees' ? 'ok' : 'conflict'}>{r.state === 'agrees' ? 'Matches' : 'Differs'}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="sec">
        <h2>Dates Dateline ignored, and why</h2>
        {ignored.length === 0 ? <div className="empty">Nothing was ignored.</div> : (
          <table className="tbl">
            <thead><tr><th scope="col">Date in text</th><th scope="col">Where</th><th scope="col">Why it was ignored</th></tr></thead>
            <tbody>
              {ignored.map((x, i) => <tr key={i}><td>{x.text}</td><td>{x.team}</td><td>{x.reason}</td></tr>)}
            </tbody>
          </table>
        )}
        <p className="hint" style={{ marginTop: 10 }}>{points.length} distinct dates on the line. <button className="btn quiet sm" onClick={() => go({ tab: 'help' })}>How exclusions work</button></p>
      </section>
    </div>
  );
}
