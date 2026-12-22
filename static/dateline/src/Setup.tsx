import { useState } from 'react';
import type { IssueHit, PageHit, SourceRef } from '../../../src/contract';
import type { GateConfig, Initiative, SourceRole } from '../../../src/domain';
import { useApp } from './app-state';
import { ApiError } from './backend';
import { Banner } from './ui';

interface Picked extends SourceRef {
  title: string;
}

const ROLES: { v: SourceRole; label: string }[] = [
  { v: 'baseline', label: 'Planning baseline' },
  { v: 'commitment', label: 'Customer promise' },
  { v: 'gate', label: 'Approval record' },
  { v: 'dependency', label: 'Dependency record' },
  { v: 'reference', label: 'Reference' },
];

function suggestRole(title: string): SourceRole {
  const t = title.toLowerCase();
  if (/(delivery|operations|ga date|roadmap|release plan)/.test(t)) return 'baseline';
  if (/(sign-?off|approval|legal|review)/.test(t)) return 'gate';
  if (/(campaign|playbook|announcement|brief|sales|customer)/.test(t)) return 'commitment';
  return 'reference';
}

export function Setup() {
  const { backend, session, go, refreshSession, selectInitiative, announce } = useApp();
  const [step, setStep] = useState(0);
  const [init, setInit] = useState({
    name: '', fullName: '', region: '', milestone: 'general availability', audience: 'Customers',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', dateLocale: 'DMY' as Initiative['dateLocale'], safe: false,
  });
  const [picked, setPicked] = useState<Picked[]>([]);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<(IssueHit | PageHit)[]>([]);
  const [searching, setSearching] = useState(false);
  const [err, setErr] = useState<string>();
  const [baseline, setBaseline] = useState<string>();
  const [gates, setGates] = useState<Record<string, { label: string; reviewer: string; blocks: boolean }>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const confluence = session?.confluence === 'connected';
  const valid0 = init.name.trim() && init.region.trim() && init.milestone.trim();
  const valid1 = picked.length > 0;
  const valid2 = confirmed && picked.some((p) => p.role === 'commitment') && picked.every((p) => p.team.trim());

  async function search() {
    setSearching(true);
    setErr(undefined);
    try {
      const [a, b] = await Promise.all([backend.searchIssues?.(q) ?? [], confluence ? backend.searchPages?.(q) ?? [] : []]);
      setHits([...a, ...b]);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Search failed.');
    } finally {
      setSearching(false);
    }
  }

  const add = (h: IssueHit | PageHit) => {
    const isIssue = 'key' in h;
    const title = isIssue ? `${h.key} ${h.summary}` : h.title;
    const product = isIssue ? 'jira' : 'confluence';
    if (picked.some((p) => p.id === h.id && p.product === product)) return;
    const role = suggestRole(title);
    if (role === 'baseline' && !baseline) setBaseline(h.id);
    setPicked([...picked, { id: h.id, product, key: isIssue ? h.key : undefined, title, team: '', role, mappingConfirmed: false }]);
  };

  async function save() {
    setBusy(true);
    setErr(undefined);
    try {
      const id = init.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'initiative';
      const gateList: GateConfig[] = picked
        .filter((p) => p.role === 'gate')
        .map((p) => ({ id: `g${p.id}`, label: gates[p.id]?.label || `${p.team} sign-off`, sourceId: p.id, reviewer: gates[p.id]?.reviewer || p.team, blocksSending: gates[p.id]?.blocks ?? true }));
      const initiative: Initiative = {
        id, name: init.name.trim(), fullName: init.fullName.trim() || init.name.trim(), release: init.fullName.trim() || init.name.trim(),
        region: init.region.trim(), cohort: 'all', milestone: init.milestone.trim(), audience: init.audience, timezone: init.timezone,
        dateLocale: init.dateLocale, decisionQuestion: `Can we send the ${init.name.trim()} announcement today?`, baselineSourceId: baseline, gates: gateList, nameSafeForWiderAudience: init.safe,
      };
      await backend.saveInitiative?.({ initiative, sources: picked.map((p) => ({ id: p.id, product: p.product, key: p.key, team: p.team, role: p.role, mappingConfirmed: true })) });
      announce('Saved. Checking sources.');
      await refreshSession();
      selectInitiative(id);
      go({ tab: 'overview' });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  const steps = ['Initiative', 'Sources', 'Map teams', 'Review'];
  return (
    <div style={{ maxWidth: 820 }}>
      <h1>Which decision are you checking?</h1>
      <p className="lead">For example: can we send the Orion announcement today? Four short steps.</p>
      <ol className="steps" aria-label="Setup steps" style={{ listStyle: 'none', padding: 0 }}>
        {steps.map((s, i) => <li key={s} className={`step ${i === step ? 'on' : ''}`} aria-current={i === step ? 'step' : undefined}>{s}</li>)}
      </ol>
      {err && <Banner tone="conflict" title="Could not continue">{err}</Banner>}

      {step === 0 && (
        <div className="panel">
          <div className="row2">
            <div className="field"><label htmlFor="i-name">Initiative name</label><input id="i-name" className="inp" value={init.name} onChange={(e) => setInit({ ...init, name: e.target.value })} placeholder="Orion" /></div>
            <div className="field"><label htmlFor="i-full">Full release name</label><input id="i-full" className="inp" value={init.fullName} onChange={(e) => setInit({ ...init, fullName: e.target.value })} placeholder="Orion Plus" /></div>
            <div className="field"><label htmlFor="i-reg">Region or audience</label><input id="i-reg" className="inp" value={init.region} onChange={(e) => setInit({ ...init, region: e.target.value })} placeholder="India" /></div>
            <div className="field"><label htmlFor="i-ms">Milestone being compared</label><input id="i-ms" className="inp" value={init.milestone} onChange={(e) => setInit({ ...init, milestone: e.target.value })} /></div>
            <div className="field">
              <label htmlFor="i-loc">Date locale</label>
              <select id="i-loc" className="sel" value={init.dateLocale} onChange={(e) => setInit({ ...init, dateLocale: e.target.value as Initiative['dateLocale'] })}>
                <option value="DMY">Day first</option><option value="MDY">Month first</option><option value="ISO">ISO</option><option value="unknown">Unknown</option>
              </select>
            </div>
          </div>
          <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" checked={init.safe} onChange={(e) => setInit({ ...init, safe: e.target.checked })} /><span>The initiative name may appear in follow-up task titles seen by a wider audience.</span></label>
        </div>
      )}

      {step === 1 && (
        <div className="panel">
          <div className="filters" role="search">
            <label className="sr" htmlFor="s-q">Search Jira issues{confluence ? ' and Confluence pages' : ''}</label>
            <input id="s-q" className="inp" style={{ flex: 1, minWidth: 220 }} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void search(); }} placeholder="Issue key or words in the title" />
            <button className="btn" onClick={() => void search()} disabled={searching || !q.trim()}>{searching ? 'Searching…' : 'Search'}</button>
          </div>
          {!confluence && <p className="hint">Confluence is not connected for this site. You can compare Jira issues only, or connect Confluence in the site's app settings and come back.</p>}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {hits.map((h) => (
              <li key={('key' in h ? 'i' : 'p') + h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--c-line)' }}>
                <span>{'key' in h ? `${h.key} ${h.summary}` : `${h.title} (page)`}</span>
                <button className="btn" onClick={() => add(h)}>Add</button>
              </li>
            ))}
          </ul>
          <h3>Selected ({picked.length})</h3>
          <div className="chips">
            {picked.map((p) => <span className="chip" key={p.product + p.id}>{p.title}<button aria-label={`Remove ${p.title}`} onClick={() => setPicked(picked.filter((x) => x !== p))}>×</button></span>)}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="panel">
          <p className="hint">Tell Dateline which team each record belongs to and what it is. Suggestions come from the title; correct any that are wrong.</p>
          {picked.map((p, i) => (
            <div key={p.product + p.id} className="row2" style={{ borderBottom: '1px solid var(--c-line)', paddingBottom: 8, marginBottom: 8 }}>
              <div><strong>{p.title}</strong><div className="hint">{p.product}</div></div>
              <div className="field"><label htmlFor={`t${i}`}>Team</label><input id={`t${i}`} className="inp" value={p.team} onChange={(e) => setPicked(picked.map((x) => (x === p ? { ...x, team: e.target.value } : x)))} /></div>
              <div className="field">
                <label htmlFor={`r${i}`}>Role</label>
                <select id={`r${i}`} className="sel" value={p.role} onChange={(e) => { const role = e.target.value as SourceRole; setPicked(picked.map((x) => (x === p ? { ...x, role } : x))); if (role === 'baseline') setBaseline(p.id); }}>
                  {ROLES.map((r) => <option key={r.v} value={r.v}>{r.label}</option>)}
                </select>
              </div>
              {p.role === 'gate' && (
                <div className="field">
                  <label htmlFor={`g${i}`}>Approval name</label>
                  <input id={`g${i}`} className="inp" placeholder="Legal sign-off" value={gates[p.id]?.label ?? ''} onChange={(e) => setGates({ ...gates, [p.id]: { label: e.target.value, reviewer: gates[p.id]?.reviewer ?? p.team, blocks: gates[p.id]?.blocks ?? true } })} />
                  <label style={{ display: 'flex', gap: 6 }}><input type="checkbox" checked={gates[p.id]?.blocks ?? true} onChange={(e) => setGates({ ...gates, [p.id]: { label: gates[p.id]?.label ?? '', reviewer: gates[p.id]?.reviewer ?? p.team, blocks: e.target.checked } })} />Required before sending</label>
                </div>
              )}
            </div>
          ))}
          <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} /><span>I confirm these team and role mappings. Every record needs a team, and at least one must be a customer promise.</span></label>
        </div>
      )}

      {step === 3 && (
        <div className="panel">
          <h2>Review</h2>
          <p>{init.fullName || init.name} · {init.region} · {init.milestone}. {picked.length} sources. Baseline: {picked.find((p) => p.id === baseline)?.title ?? 'none chosen'}.</p>
          <p className="hint">Dateline saves the references and mapping, then reads each record as you. Records you cannot read are reported as incomplete coverage, never as aligned.</p>
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={() => (step === 0 ? go({ tab: 'overview' }) : setStep(step - 1))}>{step === 0 ? 'Cancel' : 'Back'}</button>
        {step < 3 ? (
          <button className="btn primary" disabled={(step === 0 && !valid0) || (step === 1 && !valid1) || (step === 2 && !valid2)} onClick={() => setStep(step + 1)}>Continue</button>
        ) : (
          <button className="btn primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Check these sources'}</button>
        )}
      </div>
    </div>
  );
}
