import { useMemo, useState } from 'react';
import { formatIso } from '../../../src/domain';
import type { Claim, Exclusion } from '../../../src/domain';
import type { SourceView } from '../../../src/contract';
import { useApp } from './app-state';
import { NavIcon, Pill } from './ui';

interface Seg { text: string; kind?: 'claim' | 'ign'; title?: string }

/** Splits text into plain and highlighted segments. Text is rendered as text, never HTML. */
export function segments(text: string, claims: Claim[], ex: Exclusion[]): Seg[] {
  const marks = [
    ...claims.map((c) => ({ s: c.span.start, e: c.span.end, kind: 'claim' as const, title: `${c.kind}: ${c.display}` })),
    ...ex.map((x) => ({ s: x.span.start, e: x.span.end, kind: 'ign' as const, title: `Ignored: ${x.reason}` })),
  ].filter((m) => m.e > m.s && m.s >= 0 && m.e <= text.length).sort((a, b) => a.s - b.s);
  const out: Seg[] = [];
  let at = 0;
  for (const m of marks) {
    if (m.s < at) continue; // overlapping marks: first wins
    if (m.s > at) out.push({ text: text.slice(at, m.s) });
    out.push({ text: text.slice(m.s, m.e), kind: m.kind, title: m.title });
    at = m.e;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

const ROLE: Record<string, string> = { baseline: 'Baseline', commitment: 'Commitment', gate: 'Approval', dependency: 'Dependency', reference: 'Reference' };

export function Sources() {
  const { data, go, mode } = useApp();
  const [only, setOnly] = useState<'all' | 'jira' | 'confluence' | 'sample'>('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => (data?.sources ?? []).filter((s) => (only === 'all' || s.product === only) && (!q.trim() || `${s.title} ${s.team} ${s.key ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))), [data, only, q]);
  if (!data) return <p className="lead">Nothing checked yet.</p>;
  const ev = data.evaluation;
  const products = [...new Set(data.sources.map((s) => s.product))];
  const nClaims = (s: SourceView) => ev.claims.filter((c) => c.sourceId === s.id);
  const nEx = (s: SourceView) => ev.exclusions.filter((x) => x.sourceId === s.id);

  return (
    <div>
      <p className="ctx">Sources</p>
      <h1>What Dateline read</h1>
      <p className="lead">{ev.coverage.read} of {ev.coverage.selected} selected records, read {mode === 'live' ? 'with your own permissions' : 'from the built-in sample'}. Blue marks are statements it extracted. Struck-through marks were ignored on purpose.</p>

      {!ev.coverage.complete && <div className="banner check" role="status"><NavIcon name="flag" /><div><strong>Coverage is incomplete</strong>{ev.coverage.unreadableCount} selected {ev.coverage.unreadableCount === 1 ? 'source' : 'sources'} could not be read with your permissions. Dateline does not say which.</div></div>}

      {ev.reviewItems.length > 0 && (
        <section className="card" style={{ marginBottom: 20 }} aria-labelledby="ri-h">
          <h2 id="ri-h">Needs a person to interpret</h2>
          <ul className="res">
            {ev.reviewItems.map((r) => <li key={r.id}><Pill tone="check">Review</Pill> {r.message}</li>)}
          </ul>
        </section>
      )}

      <div className="filters">
        <label className="sr" htmlFor="sq">Search sources</label>
        <input id="sq" className="inp" type="search" placeholder="Search sources" value={q} onChange={(e) => setQ(e.target.value)} />
        {products.length > 1 && (
          <div className="chipbar" style={{ margin: 0 }} role="group" aria-label="Product">
            {(['all', ...products] as const).map((p) => <button key={p} aria-pressed={only === p} onClick={() => setOnly(p as typeof only)}>{p === 'all' ? 'All' : p[0]!.toUpperCase() + p.slice(1)}</button>)}
          </div>
        )}
        <button className="btn" onClick={() => go({ tab: 'settings' })}>Manage sources</button>
      </div>

      {list.length === 0 ? <div className="empty">No sources match.</div> : (
        <div className="grid c2">
          {list.map((s) => {
            const cl = nClaims(s);
            const ex = nEx(s);
            return (
              <article key={s.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>{s.title}</h3>
                    <div className="srcmeta">{s.team} · {s.key ?? s.product}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <Pill tone="info">{ROLE[s.role] ?? s.role}</Pill>
                    {s.status !== 'active' && <Pill tone="check">{s.status}</Pill>}
                  </div>
                </div>
                <p className="excerpt" style={{ whiteSpace: 'pre-wrap', marginTop: 12 }}>
                  {segments(s.text, cl, ex).map((g, i) => g.kind ? <mark key={i} className={g.kind} title={g.title}>{g.text}</mark> : <span key={i}>{g.text}</span>)}
                </p>
                <div className="chips">
                  {cl.map((c) => <span key={c.id} className="chip good" title={c.sentence.text}>{c.kind === 'date' ? formatIso(c.value) : c.display}</span>)}
                  {ex.map((x, i) => <span key={i} className="chip dim" title={x.reason}>ignored: {x.category.replace(/-/g, ' ')}</span>)}
                  {cl.length === 0 && ex.length === 0 && <span className="hint">No statements extracted from this record.</span>}
                </div>
                {s.url && <a className="hint" href={s.url} target="_blank" rel="noreferrer noopener">Open original ↗</a>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
