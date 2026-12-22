import { formatIso } from '../../../src/domain';
import { useApp } from './app-state';
import { buildFindingsCsv, buildReportMarkdown, download, verdictOf } from './insights';
import { RULE_LABEL, buildRows } from './selectors';
import { NavIcon, Pill, fmtTime } from './ui';

export function Report() {
  const { data, mode, notify } = useApp();
  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const ev = data.evaluation;
  const sample = mode === 'sample';
  const v = verdictOf(data, fmtTime);
  const rows = buildRows(data);
  const open = rows.filter((r) => r.workflow === 'Open' || r.workflow === 'In progress' || r.workflow === 'Needs verification');
  const md = buildReportMarkdown(data, sample, fmtTime);
  const slug = data.initiative.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const teamOf = (id: string) => data.sources.find((s) => s.id === id)?.team ?? 'Source';

  const copy = async () => {
    try { await navigator.clipboard.writeText(md); notify('Brief copied as Markdown'); } catch { notify('Copy was blocked. Use Download instead.'); }
  };
  const copyShort = async () => {
    const short = `${data.initiative.decisionQuestion} ${v.headline}. ${v.sentence} (Dateline, checked ${fmtTime(ev.checkedAt)}${sample ? ', sample data' : ''})`;
    try { await navigator.clipboard.writeText(short); notify('One-line summary copied'); } catch { notify('Copy was blocked.'); }
  };

  return (
    <div>
      <div className="no-print">
        <p className="ctx">Report</p>
        <h1>Pre-send brief</h1>
        <p className="lead">A shareable snapshot of what was compared, what disagrees, and what was ignored. Generated from this check only. Nothing is sent anywhere.</p>
        <div className="actions">
          <button className="btn primary" onClick={() => window.print()}><NavIcon name="print" /> Print or save as PDF</button>
          <button className="btn" onClick={() => void copy()}><NavIcon name="copy" /> Copy Markdown</button>
          <button className="btn" onClick={() => void copyShort()}><NavIcon name="copy" /> Copy one-line summary</button>
          <button className="btn" onClick={() => { download(`dateline-${slug}-brief.md`, 'text/markdown', md); notify('Downloaded the brief'); }}><NavIcon name="download" /> Download .md</button>
          <button className="btn" onClick={() => { download(`dateline-${slug}-findings.csv`, 'text/csv', buildFindingsCsv(rows)); notify('Downloaded findings CSV'); }}><NavIcon name="download" /> Findings CSV</button>
        </div>
      </div>

      <article className="paper" aria-label="Pre-send brief">
        {sample && <p className="hint" style={{ marginTop: 0 }}><strong>Sample workspace.</strong> Synthetic records, real engine.</p>}
        <p className="ctx">{data.initiative.fullName} · {data.initiative.region}</p>
        <h1>{data.initiative.decisionQuestion}</h1>
        <p><Pill tone={v.tone === 'ok' ? 'ok' : v.tone === 'conflict' ? 'conflict' : 'check'}>{v.headline}</Pill></p>
        <p>{v.sentence}</p>
        <p className="hint">Checked {fmtTime(ev.checkedAt)} · {ev.coverage.read} of {ev.coverage.selected} sources read{ev.coverage.complete ? '' : ' (incomplete)'}</p>

        <h2>What each team has recorded</h2>
        <table>
          <thead><tr><th scope="col">Team</th><th scope="col">Records</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {ev.baseline && <tr><td>{teamOf(ev.baseline.sourceId)}</td><td>{formatIso(ev.baseline.value)} (baseline)</td><td>Baseline</td></tr>}
            {ev.commitments.map((c) => <tr key={c.claimId}><td>{c.team}</td><td>{formatIso(c.value)}</td><td>{c.state === 'agrees' ? 'Matches baseline' : 'Differs from baseline'}</td></tr>)}
            {ev.gates.map((g) => <tr key={g.gateId}><td>{g.label}</td><td>{g.state}</td><td>{g.blocksSending ? 'Blocks sending' : 'Advisory'}</td></tr>)}
          </tbody>
        </table>

        <h2>Open findings ({open.length})</h2>
        {open.length === 0 ? <p>None.</p> : open.map((r) => (
          <div key={r.id} style={{ margin: '12px 0' }}>
            <strong>{r.title}</strong> <span className="hint">· {RULE_LABEL[r.rule]}{r.mandatory ? ' · mandatory' : ''}</span>
            <div>{r.summary}</div>
            {r.finding?.affected.map((a) => {
              const cl = ev.claims.find((c) => c.id === a.claimId);
              return cl ? <div key={a.claimId} className="hint">{a.team}: “{cl.sentence.text.trim()}”</div> : null;
            })}
          </div>
        ))}

        {rows.some((r) => r.workflow === 'Verified') && (
          <>
            <h2>Verified by recheck</h2>
            <ul>{rows.filter((r) => r.workflow === 'Verified').map((r) => <li key={r.id}>{r.title}</li>)}</ul>
          </>
        )}

        {ev.exclusions.length > 0 && (
          <>
            <h2>Deliberately ignored</h2>
            <ul>{ev.exclusions.map((x, i) => <li key={i}>“{x.span.text}” in {teamOf(x.sourceId)}: {x.reason}</li>)}</ul>
          </>
        )}
        <p className="disclaimer">This brief lists what Dateline compared and when. It is not a launch approval. That decision stays with the people accountable for it.</p>
      </article>
    </div>
  );
}
