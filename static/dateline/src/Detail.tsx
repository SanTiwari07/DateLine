import { useMemo, useState } from 'react';
import { buildGraph, diffGraphs, formatIso, relationshipList, scoreFinding } from '../../../src/domain';
import type { Claim, Finding, FollowUp as FollowUpT, Graph, Overrides } from '../../../src/domain';
import type { SourceView } from '../../../src/contract';
import { useApp } from './app-state';
import type { Section } from './app-state';
import { FollowUpSheet, OpenIssue } from './FollowUp';
import { buildRows, RULE_LABEL, workflowTone } from './selectors';
import type { Row } from './selectors';
import { Banner, BigDate, ClaimExcerpt, Pill, Sheet, fmtTime } from './ui';

export function FindingPage() {
  const { data, route, go, preview, cancelPreview, startPreview } = useApp();
  const [sheet, setSheet] = useState(false);
  const [source, setSource] = useState<SourceView>();
  const [why, setWhy] = useState(false);
  const [fu, setFu] = useState<FollowUpT>();
  if (!data || !route.findingId) return null;
  const row = buildRows(data).find((r) => r.id === route.findingId);
  const section: Section = route.section ?? 'compare';
  if (!row) {
    return (
      <div>
        <button className="btn quiet back" onClick={() => go({ tab: 'findings' })}>← Findings</button>
        <h1>Finding not available</h1>
        <p className="lead">It may have been resolved, or you may not have access to every record behind it.</p>
      </div>
    );
  }
  const f = row.finding;
  const ctxLine = `${data.initiative.fullName} · ${data.initiative.region} · ${data.initiative.milestone} · checked ${fmtTime(data.checkedAt)}`;
  const setSection = (s: Section) => go({ tab: 'findings', findingId: row.id, section: s });
  const followUp = row.followUp ?? fu;

  return (
    <div>
      <button className="btn quiet back" onClick={() => go({ tab: 'findings' })}>← Findings</button>
      <p className="ctx">{ctxLine}</p>
      <h1>{row.title}</h1>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '0 0 8px' }}>
        <Pill tone={workflowTone(row.workflow)}>{row.workflow}</Pill>
        <span className="hint">{RULE_LABEL[row.rule]}{row.mandatory ? ' · mandatory prerequisite' : ''}</span>
        {followUp && (<span className="hint">· Follow-up {followUp.issueKey}{followUp.simulated ? ' (sample receipt)' : ''}</span>)}
      </p>
      {row.workflow === 'Verified' && <Banner tone="ok" title="Verified by recheck">{row.record?.events.find((e) => e.kind === 'agreement-verified')?.note}</Banner>}
      {row.workflow === 'Needs verification' && <Banner tone="check" title="Agreement could not be verified">A record is missing, unreadable or no longer comparable. Missing evidence is not agreement.</Banner>}
      {preview.active && <PreviewStrip />}
      <div className="actions hide-focus">
        <button className="btn" onClick={() => setWhy((w) => !w)} aria-expanded={why}>Why flagged?</button>
        {f && !preview.active && <button className="btn" onClick={() => { startPreview(); setSection('impact'); }}>Preview a change</button>}
        {f && preview.active && <button className="btn" onClick={cancelPreview}>Cancel preview</button>}
        {f && !followUp && <button className="btn primary" onClick={() => setSheet(true)}>Create follow-up</button>}
        {followUp && followUp.issueUrl && !followUp.simulated && <OpenIssue url={followUp.issueUrl} />}
      </div>
      {why && f && <WhyFlagged f={f} />}
      <div className="subtabs" role="tablist" aria-label="Finding sections">
        {(['compare', 'impact', 'history'] as Section[]).map((s) => (
          <button key={s} role="tab" aria-selected={section === s} onClick={() => setSection(s)}>{s === 'compare' ? 'Compare' : s === 'impact' ? 'Impact' : 'History'}</button>
        ))}
      </div>
      {section === 'compare' && <CompareView row={row} onSource={setSource} />}
      {section === 'impact' && <ImpactView row={row} onDraft={() => setSheet(true)} />}
      {section === 'history' && <HistoryView row={row} />}
      {row.record && (row.workflow === 'Open' || row.workflow === 'In progress') && <DismissBox row={row} />}
      {row.workflow === 'Dismissed' && <ReopenBox row={row} />}
      {sheet && f && <FollowUpSheet findingId={f.id} proposal={preview.active ? preview.overrides : undefined} onClose={() => setSheet(false)} onDone={(x) => { setFu(x); void 0; }} />}
      {source && <SourceSheet s={source} onClose={() => setSource(undefined)} />}
    </div>
  );
}

function PreviewStrip() {
  const { preview, cancelPreview } = useApp();
  return (
    <div className="strip-preview" role="status">
      <span>Preview only · No sources changed</span>
      {preview.stale && <span className="pill conflict">A source changed since this preview. Check again and redo it.</span>}
      <button className="btn" onClick={cancelPreview}>Cancel</button>
    </div>
  );
}

function WhyFlagged({ f }: { f: Finding }) {
  const { data } = useApp();
  if (!data) return null;
  const sc = scoreFinding(f, data.evaluation, data.sources, data.checkedAt);
  const excl = data.evaluation.exclusions.slice(0, 8);
  return (
    <section className="why" aria-label="Why flagged">
      <h3>Why flagged</h3>
      <ul>{f.whyFlagged.map((w, i) => <li key={i}>{w}</li>)}</ul>
      <h3 style={{ marginTop: 12 }}>Evidence quality</h3>
      <p style={{ margin: 0 }}>{f.quality === 'confirmed-mapping' ? 'Confirmed mapping: a person confirmed which team and role each record has.' : f.quality === 'direct-evidence' ? 'Direct evidence: the values are stated in the records. Mapping not yet confirmed by a person.' : 'Needs review.'}</p>
      <h3 style={{ marginTop: 12 }}>Priority (configurable heuristic)</h3>
      {sc.score === null ? (
        <p style={{ margin: 0 }}>Not scored: an input is missing ({sc.factors.filter((x) => x.band === null).map((x) => x.name.toLowerCase()).join(', ')}).</p>
      ) : (
        <p style={{ margin: 0 }}>{sc.score} of 100 ({sc.level}). {sc.factors.map((x) => `${x.name} ${Math.round(((x.band ?? 0) * x.weight) / 100)}/${x.weight}`).join(', ')}.</p>
      )}
      {excl.length > 0 && (
        <>
          <h3 style={{ marginTop: 12 }}>Excluded evidence</h3>
          <ul>
            {excl.map((e, i) => (
              <li key={i}>{data.sources.find((s) => s.id === e.sourceId)?.team ?? 'Source'}: "{e.span.text}". {e.reason}.</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function CompareView({ row, onSource }: { row: Row; onSource: (s: SourceView) => void }) {
  const { data } = useApp();
  if (!data) return null;
  const ev = data.evaluation;
  const f = row.finding;
  const sv = (id: string) => data.sources.find((s) => s.id === id);
  if (!f) {
    const last = row.record?.lastEvidence ?? [];
    return (
      <div className="panel">
        <h2>Last recorded evidence</h2>
        <ul>{last.map((l, i) => <li key={i}>{l}</li>)}</ul>
        <p className="hint">This finding is not open in the current check. See History for the before and after.</p>
      </div>
    );
  }
  if (f.rule === 'date' && f.baselineClaimId) {
    const b = ev.claims.find((c) => c.id === f.baselineClaimId)!;
    const commits = ev.commitments;
    return (
      <div className="cmp">
        <div>
          <h2>Baseline</h2>
          <SourceCard claim={b} s={sv(b.sourceId)} kind="base" onSource={onSource} label="Baseline" />
        </div>
        <div>
          <h2>Commitments</h2>
          <div className="cmpgrp">
            {commits.map((c) => {
              const cl = ev.claims.find((x) => x.id === c.claimId)!;
              return <SourceCard key={c.claimId} claim={cl} s={sv(c.sourceId)} kind={c.state === 'disagrees' ? 'bad' : 'good'} onSource={onSource} label={c.state === 'disagrees' ? 'Differs from baseline' : 'Matches baseline'} />;
            })}
          </div>
        </div>
      </div>
    );
  }
  const claims = f.claimIds.map((id) => ev.claims.find((c) => c.id === id)).filter((c): c is Claim => !!c);
  return (
    <div className="cmpgrp" style={{ marginTop: 16 }}>
      {claims.map((c) => <SourceCard key={c.id} claim={c} s={sv(c.sourceId)} kind={f.mandatory ? 'gate' : 'bad'} onSource={onSource} label={RULE_LABEL[f.rule]} />)}
    </div>
  );
}

function SourceCard({ claim, s, kind, onSource, label }: { claim: Claim; s?: SourceView; kind: 'base' | 'bad' | 'good' | 'gate'; onSource: (s: SourceView) => void; label: string }) {
  const tone = kind === 'bad' ? 'bad' : kind === 'good' ? 'good' : undefined;
  return (
    <article className={`src ${kind}`}>
      <span className="team">{s?.team ?? 'Source'}</span>
      {claim.kind === 'date' ? <BigDate iso={claim.value} tone={tone} /> : <div style={{ fontSize: 20, fontWeight: 700 }}>{claim.display}</div>}
      <ClaimExcerpt claim={claim} text={s?.text ?? ''} tone={tone} />
      <div className="srcmeta">{s?.title} · {s?.product === 'sample' ? 'Sample record' : s?.product === 'jira' ? 'Jira' : 'Confluence'} · changed {fmtTime(s?.modifiedAt)} · v{s?.revision}</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Pill tone={kind === 'bad' ? 'conflict' : kind === 'good' ? 'ok' : kind === 'gate' ? 'check' : 'info'}>{label}</Pill>
        {s && <button className="btn quiet" onClick={() => onSource(s)}>Open source</button>}
      </div>
    </article>
  );
}

function SourceSheet({ s, onClose }: { s: SourceView; onClose: () => void }) {
  const { mode } = useApp();
  return (
    <Sheet title={s.title} onClose={onClose}>
      <p className="hint">{s.team} · {s.product === 'sample' ? 'Sample record' : s.product} · version {s.revision} · fetched {fmtTime(s.observedAt)} · mapping {s.mappingConfirmed ? 'confirmed by a person' : 'not yet confirmed'}</p>
      <pre className="draft" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{s.text}</pre>
      <div className="actions">
        {mode === 'live' && s.url && <OpenIssue url={s.url} />}
        <button className="btn" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

// ------------------------------------------------------------------ Impact + Preview
const NW = 250, NH = 80, COLX = [16, 346, 676], GAP = 112, W = 16 + 676 + NW + 16;

function ImpactMap({ graph, changed, scale, onSelect, selected }: { graph: Graph; changed: Set<string>; scale: number | 'fit'; onSelect: (id?: string) => void; selected?: string }) {
  const H = 16 + (graph.maxRow + 1) * GAP + 12;
  const pos = new Map(graph.nodes.map((n) => [n.id, { x: COLX[n.x]!, y: 16 + n.y * GAP }]));
  const linked = new Set<string>();
  if (selected) { linked.add(selected); for (const e of graph.edges) if (e.from === selected || e.to === selected) { linked.add(e.from); linked.add(e.to); } }
  return (
    <svg className="map" viewBox={`0 0 ${W} ${H}`} style={{ width: scale === 'fit' ? '100%' : W * scale, height: 'auto', display: 'block' }} role="group" aria-label="Impact map">
      {graph.edges.map((e) => {
        const a = pos.get(e.from)!, b = pos.get(e.to)!;
        const forward = a.x < b.x;
        const x1 = forward ? a.x + NW : a.x, x2 = forward ? b.x : b.x + NW;
        const y1 = a.y + NH / 2, y2 = b.y + NH / 2;
        const mx = (x1 + x2) / 2;
        const dim = selected && !(linked.has(e.from) && linked.has(e.to));
        return (
          <g key={e.id} opacity={dim ? 0.25 : 1}>
            <path className={`edge ${e.state} ${changed.has(e.id) ? 'changed' : ''}`} d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} />
            <text className="verb" x={mx} y={(y1 + y2) / 2 - 6} textAnchor="middle">{e.verb}</text>
            {e.verb !== 'sets date' && e.verb !== 'sets position' && <text className="verb" x={mx} y={(y1 + y2) / 2 + 10} textAnchor="middle">{e.state === 'agrees' ? 'agrees' : e.state === 'disagrees' ? 'disagrees' : e.state === 'approved' ? 'approved' : e.state === 'pending' ? 'pending' : e.state === 'rejected' ? 'rejected' : 'not compared'}</text>}
          </g>
        );
      })}
      {graph.nodes.map((n) => {
        const p = pos.get(n.id)!;
        const dim = selected && !linked.has(n.id);
        return (
          <g key={n.id} className={`node ${n.kind} ${dim ? 'dim' : ''}`} transform={`translate(${p.x},${p.y})`} tabIndex={0} role="button" aria-pressed={selected === n.id} aria-label={`${n.team} ${n.label} ${n.detail}`} onClick={() => onSelect(selected === n.id ? undefined : n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(selected === n.id ? undefined : n.id); } }}>
            <rect width={NW} height={NH} rx={8} />
            <text x={12} y={22} fontSize={12} fontWeight={600} style={{ fill: 'var(--c-fg2)' }}>{(n.team || (n.kind === 'decision' ? 'Decision' : '')).slice(0, 30)}</text>
            {n.kind === 'decision' ? (
              <text x={12} y={44} fontSize={13} fontWeight={700}><tspan x={12} dy={0}>{n.label.slice(0, 30)}</tspan><tspan x={12} dy={15}>{n.label.slice(30, 60)}</tspan></text>
            ) : (
              <text x={12} y={46} fontSize={20} fontWeight={700}>{n.detail.slice(0, 18)}</text>
            )}
            {n.kind !== 'decision' && <text x={12} y={66} fontSize={12} style={{ fill: 'var(--c-fg2)' }}>{n.label.slice(0, 36)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function ImpactView({ row, onDraft }: { row: Row; onDraft: () => void }) {
  const { data, preview, startPreview, cancelPreview, setOverrides } = useApp();
  const [scale, setScale] = useState<number | 'fit'>('fit');
  const [selected, setSelected] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const baseGraph = useMemo(() => (data ? buildGraph(data.initiative, data.sources, data.evaluation, 6, expanded) : undefined), [data, expanded]);
  if (!data || !baseGraph) return null;
  const docs = data.sources;
  const shown = preview.active && preview.result ? buildGraph(data.initiative, docs, preview.result.evaluation, 6, expanded) : baseGraph;
  const changed = new Set(preview.active && preview.result ? diffGraphs(baseGraph, shown).changedEdgeIds : []);
  const z = (d: number) => setScale((s) => Math.min(2, Math.max(0.5, (s === 'fit' ? 1 : s) + d)));
  const canPreview = !!row.finding && (row.finding.rule === 'date');

  return (
    <div className="impact">
      <div>
        <div className="mapbox">
          <div className="maptools" role="toolbar" aria-label="Map controls">
            <button className="btn" onClick={() => z(0.15)} aria-label="Zoom in">+</button>
            <button className="btn" onClick={() => z(-0.15)} aria-label="Zoom out">−</button>
            <button className="btn" onClick={() => setScale('fit')}>Fit</button>
            <button className="btn" onClick={() => { setSelected(undefined); setScale('fit'); }}>Reset</button>
            {baseGraph.nodes.some((n) => n.kind === 'group') && <button className="btn" onClick={() => setExpanded((x) => !x)}>{expanded ? 'Collapse branches' : 'Expand branches'}</button>}
            <span className="hint">Select a node to focus its path. A path shows dependency, not cause.</span>
          </div>
          <div style={{ overflow: 'auto', padding: 12 }}>
            <ImpactMap graph={shown} changed={changed} scale={scale} onSelect={setSelected} selected={selected} />
          </div>
          <div className="legend" aria-label="Key">
            <span><i style={{ color: 'var(--c-ok)' }} />Agrees or approved</span>
            <span><i style={{ color: 'var(--c-conflict)' }} />Disagrees or rejected</span>
            <span><i style={{ color: 'var(--c-check)', borderTopStyle: 'dashed' }} />Pending</span>
            <span><i style={{ color: 'var(--c-fg2)', borderTopStyle: 'dotted' }} />Not compared</span>
          </div>
        </div>
        <details style={{ marginTop: 12 }} open>
          <summary>Relationships as a list</summary>
          <ul>{relationshipList(shown).map((l, i) => <li key={i}>{l}</li>)}</ul>
        </details>
      </div>
      <aside className="panel" aria-label="Preview a change">
        <h2>Preview a change</h2>
        {!canPreview ? (
          <p className="hint">Previews change a proposed date. This finding is not a date finding, so change the underlying record and check again.</p>
        ) : !preview.active ? (
          <>
            <p className="hint">Try a proposed baseline or revise one promise in memory. Nothing is written anywhere.</p>
            <button className="btn primary" onClick={startPreview}>Preview a change</button>
          </>
        ) : (
          <PreviewPanel onDraft={onDraft} onCancel={cancelPreview} setOverrides={setOverrides} />
        )}
      </aside>
    </div>
  );
}

function PreviewPanel({ onDraft, onCancel, setOverrides }: { onDraft: () => void; onCancel: () => void; setOverrides: (o: Overrides) => void }) {
  const { data, preview } = useApp();
  const [kind, setKind] = useState<'baseline' | 'promise'>('baseline');
  if (!data) return null;
  const ev = data.evaluation;
  const current = ev.baseline?.value ?? '';
  const options = [...new Set([ev.baseline?.value, ...ev.commitments.map((c) => c.value)].filter((x): x is string => !!x))].sort();
  const proposed = preview.overrides.baselineDate ?? current;
  const r = preview.result;
  const apply = (o: Overrides) => setOverrides(o);

  return (
    <div>
      <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
        <legend className="lbl">What would you change?</legend>
        <label style={{ display: 'block' }}><input type="radio" name="pk" checked={kind === 'baseline'} onChange={() => { setKind('baseline'); apply({}); }} /> The planning baseline</label>
        <label style={{ display: 'block' }}><input type="radio" name="pk" checked={kind === 'promise'} onChange={() => { setKind('promise'); apply({}); }} /> A specific promise</label>
      </fieldset>
      {kind === 'baseline' ? (
        <div className="field">
          <span className="lbl">Baseline date</span>
          <div className="ba">
            <div><span className="hint">Current</span><BigDate iso={current} /></div>
            <div><span className="hint">Proposed</span><BigDate iso={proposed || current} tone={proposed && proposed !== current ? 'good' : undefined} /></div>
          </div>
          <label className="sr" htmlFor="pv-sel">Choose an existing date</label>
          <select id="pv-sel" className="sel" value={options.includes(proposed) ? proposed : ''} onChange={(e) => apply(e.target.value === current || !e.target.value ? {} : { baselineDate: e.target.value })}>
            <option value="">Choose an existing date</option>
            {options.map((o) => <option key={o} value={o}>{formatIso(o)}</option>)}
          </select>
          <label htmlFor="pv-date" className="hint">Or enter a date</label>
          <input id="pv-date" className="inp" type="date" value={proposed} onChange={(e) => { const v = e.target.value; if (v) apply(v === current ? {} : { baselineDate: v }); }} />
        </div>
      ) : (
        ev.commitments.map((c) => (
          <div className="field" key={c.claimId}>
            <label htmlFor={`pv-${c.sourceId}`}>{c.team} promise (now {formatIso(c.value)})</label>
            <select id={`pv-${c.sourceId}`} className="sel" value={preview.overrides.commitmentDates?.[c.sourceId] ?? c.value} onChange={(e) => { const m = { ...(preview.overrides.commitmentDates ?? {}) }; if (e.target.value === c.value) delete m[c.sourceId]; else m[c.sourceId] = e.target.value; apply(Object.keys(m).length ? { commitmentDates: m } : {}); }}>
              {options.map((o) => <option key={o} value={o}>{formatIso(o)}</option>)}
            </select>
          </div>
        ))
      )}
      <p className="hint">Changing fewer records does not decide the correct business date. The baseline is a comparison point you chose.</p>
      {preview.busy && <p className="hint" role="status">Recalculating…</p>}
      {r && (
        <div role="region" aria-label="Preview result" aria-live="polite">
          <ResultGroup tone="ok" title="Would agree" items={r.wouldAgree.map((c) => `${c.team}: ${formatIso(c.value)}`)} empty="No promise would newly agree." />
          <ResultGroup tone="conflict" title="Still disagree" items={r.stillDisagree.map((c) => `${c.team}: ${formatIso(c.value)}`)} empty="No promise disagrees." />
          <ResultGroup tone="check" title="Still required" items={r.stillRequired.map((g) => `${g.label} (${g.state})`)} empty="No mandatory approval remains." />
          <ResultGroup tone="neutral" title="Cannot verify" items={r.cannotVerify.map((id) => data.sources.find((s) => s.id === id)?.team ?? 'Source')} empty="Everything could be compared." />
          <p className="hint">{r.clearedFindingIds.length > 0 ? `${r.clearedFindingIds.length} finding(s) would clear in this preview.` : `${r.remainingFindingIds.length} finding(s) remain.`} Only a recheck of the real sources can confirm a correction.</p>
        </div>
      )}
      <div className="actions">
        <button className="btn" onClick={() => apply({})}>Reset</button>
        <button className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn primary" onClick={onDraft} disabled={!!preview.stale}>Draft follow-up</button>
      </div>
    </div>
  );
}

function ResultGroup({ tone, title, items, empty }: { tone: 'ok' | 'conflict' | 'check' | 'neutral'; title: string; items: string[]; empty: string }) {
  return (
    <div>
      <h3><Pill tone={tone}>{title}</Pill></h3>
      <ul className="res">
        {items.length === 0 ? <li className="hint">{empty}</li> : items.map((x, i) => <li key={i}>{x}</li>)}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ History
function HistoryView({ row }: { row: Row }) {
  const events = row.record?.events ?? [];
  if (events.length === 0) return <div className="empty">No history yet. Check again after a source changes.</div>;
  const verified = events.filter((e) => e.kind === 'agreement-verified').slice(-1)[0];
  return (
    <div>
      {verified && (
        <div className="panel" style={{ marginBottom: 16 }}>
          <h2>Before and after</h2>
          <div className="ba">
            <div><Pill tone="conflict">Before</Pill><ul>{(verified.before ?? []).map((l, i) => <li key={i}>{l}</li>)}</ul></div>
            <div><Pill tone="ok">After (verified)</Pill><ul>{(verified.after ?? []).map((l, i) => <li key={i}>{l}</li>)}</ul></div>
          </div>
        </div>
      )}
      <ol className="timeline">
        {[...events].reverse().map((e, i) => (
          <li key={i} className={e.kind === 'agreement-verified' ? 'ok' : e.kind === 'recurred' || e.kind === 'first-detected' ? 'bad' : ''}>
            <strong>{LABEL[e.kind]}</strong> <span className="hint">· observed by Dateline {fmtTime(e.at)}{e.sourceChangedAt ? ` · source changed ${fmtTime(e.sourceChangedAt)}` : ''}</span>
            <div>{e.note}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
const LABEL: Record<string, string> = {
  'first-detected': 'First detected', 'evidence-changed': 'Evidence changed', 'mapping-confirmed': 'Mapping confirmed', 'follow-up-created': 'Follow-up created', rechecked: 'Rechecked',
  'agreement-verified': 'Agreement verified', recurred: 'Recurred', 'insufficient-evidence': 'Insufficient evidence', dismissed: 'Dismissed', 'returned-for-review': 'Returned for review', reopened: 'Reopened',
};

function DismissBox({ row }: { row: Row }) {
  const { backend, initiativeId, check } = useApp();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  if (!open) return <p><button className="btn quiet" onClick={() => setOpen(true)}>Dismiss with a reason</button></p>;
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <label htmlFor="dm" className="lbl">Reason for dismissing (applies to this evidence version only)</label>
      <textarea id="dm" className="inp" value={reason} onChange={(e) => setReason(e.target.value)} />
      {err && <p className="err" role="alert">{err}</p>}
      <div className="actions">
        <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn danger" onClick={() => { if (!reason.trim()) { setErr('A reason is required.'); return; } void backend.dismiss(initiativeId!, row.id, reason).then(() => check()).catch((e: Error) => setErr(e.message)); }}>Dismiss</button>
      </div>
    </div>
  );
}

function ReopenBox({ row }: { row: Row }) {
  const { backend, initiativeId, check } = useApp();
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <p style={{ margin: 0 }}>Dismissed: {row.record?.dismissal?.reason}. A dismissed finding is never reported as verified.</p>
      <div className="actions"><button className="btn" onClick={() => void backend.reopen(initiativeId!, row.id).then(() => check())}>Reopen</button></div>
    </div>
  );
}
