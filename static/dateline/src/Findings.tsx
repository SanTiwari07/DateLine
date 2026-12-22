import { useApp } from './app-state';
import type { Filters } from './app-state';
import { applyFilters, buildRows, RULE_LABEL, TEAM_OPTIONS, workflowTone } from './selectors';
import type { Row } from './selectors';
import { Pill, fmtTime } from './ui';
import { ClaimExcerpt } from './ui';

export function Findings() {
  const { data, filters, setFilters, route, loading } = useApp();
  if (!data) return <p className="lead">{loading ? 'Reading your sources…' : 'Nothing checked yet.'}</p>;
  const all = buildRows(data);
  const rows = applyFilters(all, filters);
  const selected = rows.find((r) => r.id === route.findingId);
  const set = (p: Partial<Filters>) => setFilters({ ...filters, ...p });
  const hasFilter = !!(filters.q || filters.rule || filters.team || filters.state);
  const nothingChecked = data.evaluation.coverage.read === 0;
  const sortBtn = (s: Filters['sort'], label: string) => <button onClick={() => set({ sort: s })} aria-label={`Sort by ${label}`}>{label}{filters.sort === s ? ' ▾' : ''}</button>;

  return (
    <div className={selected ? 'main withpane' : ''} style={selected ? { padding: 0, maxWidth: 'none' } : undefined}>
      <div>
        <h1>Findings</h1>
        <p className="lead">Disagreements and unmet checks for {data.initiative.fullName}.</p>
        <div className="chipbar" role="group" aria-label="Quick state filter">
          {['', 'Open', 'In progress', 'Needs verification', 'Verified', 'Dismissed'].map((st) => (
            <button key={st || 'all'} aria-pressed={filters.state === st} onClick={() => set({ state: st })}>{st || 'All'} ({st ? all.filter((r) => r.workflow === st).length : all.length})</button>
          ))}
        </div>
        <div className="filters" role="search" aria-label="Filter findings">
          <label className="sr" htmlFor="fq">Search findings</label>
          <input id="fq" className="inp" type="search" placeholder="Search findings" value={filters.q} onChange={(e) => set({ q: e.target.value })} />
          <select className="sel" aria-label="Type" value={filters.rule} onChange={(e) => set({ rule: e.target.value })}>
            <option value="">All types</option>
            {[...new Set(all.map((r) => r.rule))].map((r) => <option key={r} value={r}>{RULE_LABEL[r]}</option>)}
          </select>
          <select className="sel" aria-label="Team" value={filters.team} onChange={(e) => set({ team: e.target.value })}>
            <option value="">All teams</option>
            {TEAM_OPTIONS(all).map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className="sel" aria-label="State" value={filters.state} onChange={(e) => set({ state: e.target.value })}>
            <option value="">All states</option>
            {['Open', 'In progress', 'Needs verification', 'Verified', 'Dismissed'].map((s) => <option key={s}>{s}</option>)}
          </select>
          {hasFilter && <button className="btn quiet" onClick={() => setFilters({ q: '', rule: '', team: '', state: '', sort: filters.sort })}>Clear all</button>}
        </div>
        {rows.length === 0 ? (
          <div className="empty">
            {nothingChecked ? 'Nothing checked. Select sources in Settings, then check again.' : hasFilter ? 'No matches for these filters.' : 'No findings. See Overview for what was compared.'}
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{sortBtn('title', 'Finding')}</th>
                <th scope="col" className="hide-narrow">{sortBtn('type', 'Type')}</th>
                <th scope="col" className="hide-narrow">Teams</th>
                <th scope="col" className="hide-narrow">Impact</th>
                <th scope="col">State</th>
                <th scope="col" className="hide-narrow">{sortBtn('changed', 'Last change')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => <FindingRow key={r.id} r={r} selected={route.findingId === r.id} />)}
            </tbody>
          </table>
        )}
      </div>
      {selected && <Inspector r={selected} />}
    </div>
  );
}

function FindingRow({ r, selected }: { r: Row; selected: boolean }) {
  const { go, route } = useApp();
  return (
    <tr className={selected ? 'sel' : ''}>
      <td>
        <button className="ttl" onClick={() => go({ tab: 'findings', findingId: r.id, section: route.section ?? 'compare' })} aria-current={selected ? 'true' : undefined}>{r.title}</button>
        {r.mandatory && <div className="hint">Mandatory</div>}
      </td>
      <td className="hide-narrow">{RULE_LABEL[r.rule]}</td>
      <td className="hide-narrow">{r.teams.join(', ') || '—'}</td>
      <td className="hide-narrow">{r.rule === 'date' ? `${r.affectedCount} commitments` : r.mandatory ? 'Blocks sending' : `${r.affectedCount} records`}</td>
      <td><Pill tone={workflowTone(r.workflow)}>{r.workflow}</Pill></td>
      <td className="hide-narrow">{fmtTime(r.lastChange)}</td>
    </tr>
  );
}

/** Short evidence pair and next action. */
function Inspector({ r }: { r: Row }) {
  const { data, go } = useApp();
  if (!data || !r.finding) return null;
  const f = r.finding;
  const claims = f.claimIds.map((id) => data.evaluation.claims.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c).slice(0, 2);
  return (
    <aside className="pane" aria-label="Finding summary">
      <h2>{f.title}</h2>
      <p className="lead">{f.summary}</p>
      {claims.map((c) => (
        <div key={c.id} style={{ marginBottom: 12 }}>
          <div className="team">{data.sources.find((s) => s.id === c.sourceId)?.team}</div>
          <ClaimExcerpt claim={c} text={data.sources.find((s) => s.id === c.sourceId)?.text ?? ''} tone={c.kind === 'date' ? 'bad' : undefined} />
        </div>
      ))}
      <button className="btn primary" onClick={() => go({ tab: 'findings', findingId: r.id, section: 'compare' })}>Open comparison</button>
    </aside>
  );
}
