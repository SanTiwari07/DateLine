import { useState } from 'react';
import { daysBetween, formatIso } from '../../../src/domain';
import type { Claim } from '../../../src/domain';
import { useApp } from './app-state';
import { buildChecklist, verdictOf } from './insights';
import { buildRows } from './selectors';
import { BigDate, ClaimExcerpt, NavIcon, Pill, Ring, fmtTime } from './ui';
import { DateAxis } from './Timeline';

const WELCOME_KEY = 'dateline.welcome.dismissed';

export function Overview() {
  const { data, loading, error, check, go, setFilters, mode, session, selectInitiative, initiativeId, startPreview } = useApp();
  const [welcomeOff, setWelcomeOff] = useState(() => { try { return localStorage.getItem(WELCOME_KEY) === '1'; } catch { return false; } });
  if (!data) {
    return (
      <div>
        <h1>Which decision are you checking?</h1>
        <p className="lead">{loading ? 'Reading your sources…' : error ? error.message : 'Choose an initiative to begin.'}</p>
        {error && <button className="btn" onClick={() => void check()}>Retry</button>}
      </div>
    );
  }
  const { evaluation: ev, initiative, sources } = data;
  const rows = buildRows(data);
  const open = rows.filter((r) => r.workflow === 'Open' || r.workflow === 'In progress' || r.workflow === 'Needs verification');
  const dateFinding = ev.findings.find((f) => f.rule === 'date');
  const primary = ev.findings[0];
  const v = verdictOf(data, fmtTime);
  const checklist = buildChecklist(data);
  const text = (id: string) => sources.find((s) => s.id === id)?.text ?? '';
  const teamOf = (id: string) => sources.find((s) => s.id === id)?.team;
  const claimOf = (id?: string): Claim | undefined => ev.claims.find((c) => c.id === id);
  const agreeing = ev.commitments.filter((c) => c.state === 'agrees').length;
  const blocking = ev.gates.filter((g) => g.blocksSending);
  const gatesDone = blocking.filter((g) => g.state === 'approved').length;
  const baselineClaim = claimOf(ev.baseline?.claimId);
  const events = Object.values(data.records)
    .flatMap((r) => r.events.map((e) => ({ e, r })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at))
    .slice(0, 4);
  const verifiedCount = rows.filter((r) => r.workflow === 'Verified').length;

  const openFinding = () => go({ tab: 'findings', findingId: (dateFinding ?? primary)?.id, section: 'compare' });
  const tryPreview = () => { if (dateFinding) { startPreview(); go({ tab: 'findings', findingId: dateFinding.id, section: 'impact' }); } else go({ tab: 'lab' }); };

  return (
    <div>
      {mode === 'sample' && !welcomeOff && (
        <div className="welcome" style={{ marginBottom: 20 }}>
          <div>
            <strong style={{ fontSize: 16 }}>Welcome. Try Dateline in four moves</strong>
            <ol>
              <li><button onClick={openFinding}>Open the date conflict</button> and read each promise next to its source text</li>
              <li><button onClick={() => go({ tab: 'lab' })}>Ask “what if?”</button> and find the date that most teams already agree on</li>
              <li><button onClick={() => go({ tab: 'settings' })}>Edit a source</button> in Settings, then check again to see a finding verified</li>
              <li><button onClick={() => go({ tab: 'report' })}>Export the pre-send brief</button> to share with the team</li>
            </ol>
          </div>
          <button className="btn" onClick={() => { try { localStorage.setItem(WELCOME_KEY, '1'); } catch { /* ignore */ } setWelcomeOff(true); }}>Got it</button>
        </div>
      )}

      <section className={`hero ${v.tone}`} aria-label="Decision">
        <p className="ctx">{initiative.fullName} · {initiative.region} · {initiative.milestone}</p>
        <span className={`verdict ${v.tone}`}>{v.tone === 'ok' ? '●' : v.tone === 'conflict' ? '■' : '▲'} {v.label}</span>
        <h1>{initiative.decisionQuestion}</h1>
        <p><strong style={{ color: 'var(--c-fg)' }}>{v.headline}.</strong> {v.sentence}</p>
        <div className="actions">
          {primary ? <button className="btn primary" onClick={openFinding}>{dateFinding ? 'Review date conflict' : 'Review finding'} <NavIcon name="arrow" /></button> : <button className="btn primary" onClick={() => void check()}>Check again</button>}
          <button className="btn" onClick={tryPreview}><NavIcon name="lab" /> Preview a fix</button>
          <button className="btn" onClick={() => go({ tab: 'report' })}><NavIcon name="report" /> Export brief</button>
          {!ev.coverage.complete && <button className="btn" onClick={() => void check()}>Retry</button>}
        </div>
      </section>

      <div className="grid c4" style={{ marginTop: 20 }}>
        <div className="card stat">
          <Ring value={agreeing} max={ev.commitments.length} label={`${agreeing} of ${ev.commitments.length} promises match the baseline`} />
          <div><div className="lbl2" style={{ marginTop: 0 }}>Promises aligned</div><div className="sub">match the baseline date</div></div>
        </div>
        <button className="card stat hover" style={{ textAlign: 'left', font: 'inherit' }} onClick={() => { setFilters({ q: '', rule: '', team: '', state: '', sort: 'default' }); go({ tab: 'findings' }); }}>
          <div className="num" style={{ color: open.length ? 'var(--c-conflict)' : 'var(--c-ok)' }}>{open.length}</div>
          <div><div className="lbl2" style={{ marginTop: 0 }}>Open {open.length === 1 ? 'finding' : 'findings'}</div><div className="sub">{verifiedCount} verified so far</div></div>
        </button>
        <div className="card stat">
          <div className="num" style={{ color: gatesDone === blocking.length && blocking.length ? 'var(--c-ok)' : 'var(--c-check)' }}>{gatesDone}/{blocking.length}</div>
          <div><div className="lbl2" style={{ marginTop: 0 }}>Approvals cleared</div><div className="sub">{blocking.map((g) => g.label).join(', ') || 'none configured'}</div></div>
        </div>
        <button className="card stat hover" style={{ textAlign: 'left', font: 'inherit' }} onClick={() => go({ tab: 'sources' })}>
          <div className="num">{ev.coverage.read}/{ev.coverage.selected}</div>
          <div><div className="lbl2" style={{ marginTop: 0 }}>Sources read</div><div className="sub">checked {fmtTime(ev.checkedAt)}</div></div>
        </button>
      </div>

      {ev.baseline && (
        <section className="sec" aria-labelledby="cmp-h">
          <div className="sechead"><h2 id="cmp-h">What each team has recorded</h2><button className="btn quiet" onClick={() => go({ tab: 'timeline' })}>See on timeline <NavIcon name="arrow" /></button></div>
          <div className="cmp strip">
            <button className="src base" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={openFinding} aria-label={`Baseline ${ev.baseline.display}, ${teamOf(ev.baseline.sourceId)}. Open comparison.`}>
              <span className="team">{teamOf(ev.baseline.sourceId)} · baseline</span>
              <BigDate iso={ev.baseline.value} />
              {baselineClaim && <ClaimExcerpt claim={baselineClaim} text={text(baselineClaim.sourceId)} />}
            </button>
            {ev.commitments.map((c) => {
              const cl = claimOf(c.claimId);
              const dd = ev.baseline ? daysBetween(ev.baseline.value, c.value) : 0;
              return (
                <button key={c.claimId} className={`src ${c.state === 'disagrees' ? 'bad' : 'good'}`} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={openFinding} aria-label={`${c.team}: ${formatIso(c.value)}, ${c.state === 'disagrees' ? 'differs from baseline' : 'matches baseline'}. Open comparison.`}>
                  <span className="team">{c.team}</span>
                  <BigDate iso={c.value} tone={c.state === 'disagrees' ? 'bad' : 'good'} />
                  {c.state === 'disagrees' && <span className="delta bad">{Math.abs(dd)} days {dd > 0 ? 'after' : 'before'} baseline</span>}
                  {cl && <ClaimExcerpt claim={cl} text={text(cl.sourceId)} tone={c.state === 'disagrees' ? 'bad' : 'good'} />}
                  <Pill tone={c.state === 'disagrees' ? 'conflict' : 'ok'}>{c.state === 'disagrees' ? 'Differs from baseline' : 'Matches baseline'}</Pill>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {blocking.map((g) => {
        const cl = claimOf(g.claimId);
        const f = ev.findings.find((x) => x.gateId === g.gateId);
        return (
          <section key={g.gateId} className="src gate" style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{g.label} {g.state === 'approved' ? 'recorded' : g.state === 'unknown' ? 'status unknown' : g.state}</h3>
              <Pill tone={g.state === 'approved' ? 'ok' : 'check'}>{g.state === 'approved' ? 'Approved' : g.state === 'unknown' ? 'No decision recorded' : g.state === 'pending' ? 'Pending' : 'Rejected'}</Pill>
              {f && <button className="btn quiet" onClick={() => go({ tab: 'findings', findingId: f.id, section: 'compare' })}>View evidence</button>}
            </div>
            {cl && <ClaimExcerpt claim={cl} text={text(cl.sourceId)} />}
            <p className="hint" style={{ margin: 0 }}>Independent of the date: moving a date does not satisfy this requirement.</p>
          </section>
        );
      })}

      <div className="grid split" style={{ marginTop: 36 }}>
        <section className="card" aria-labelledby="chk-h">
          <div className="sechead"><h2 id="chk-h">Pre-send checklist</h2><span className="hint">{checklist.filter((c) => c.tone === 'ok').length} of {checklist.length} clear</span></div>
          <ul className="check-list">
            {checklist.map((c) => (
              <li key={c.id}>
                <button onClick={() => go(c.target)}>
                  <span className={`cbox ${c.tone}`} aria-hidden="true">{c.tone === 'ok' ? '✓' : c.tone === 'bad' ? '!' : '…'}</span>
                  <span><span className="t">{c.title}</span><br /><span className="s">{c.sub}</span><span className="sr"> ({c.tone === 'ok' ? 'clear' : c.tone === 'bad' ? 'blocking' : 'waiting'})</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="card" aria-labelledby="act-h">
          <div className="sechead"><h2 id="act-h">Recent activity</h2><button className="btn quiet" onClick={() => go({ tab: 'activity' })}>All</button></div>
          {events.length === 0 ? <p className="hint">Nothing yet. Check again after a source changes.</p> : (
            <ul className="feed">
              {events.map(({ e, r }, i) => (
                <li key={i}>
                  <span className={`av ${e.kind === 'agreement-verified' ? 'ok' : e.kind === 'recurred' ? 'bad' : ''}`}><NavIcon name={e.kind === 'agreement-verified' ? 'check' : 'activity'} /></span>
                  <div><strong style={{ fontSize: 14 }}>{r.title}</strong><div className="hint">{e.note}</div></div>
                  <span className="hint">{fmtTime(e.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {ev.baseline && (
        <section className="sec">
          <div className="sechead"><h2>Dates at a glance</h2><button className="btn quiet" onClick={() => go({ tab: 'timeline' })}>Open timeline</button></div>
          <div className="card"><DateAxis compact /></div>
        </section>
      )}

      {session && session.initiatives.length > 1 && (
        <section className="sec">
          <h2>Other initiatives</h2>
          <div className="grid c2">
            {session.initiatives.filter((i) => i.id !== initiativeId).map((i) => (
              <div key={i.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                <span><strong>{i.name}</strong>{i.blurb && <span className="hint"><br />{i.blurb}</span>}</span>
                <button className="btn" onClick={() => selectInitiative(i.id)}>Open</button>
              </div>
            ))}
          </div>
        </section>
      )}
      {mode === 'sample' && <p className="hint" style={{ marginTop: 28 }}>Sample workspace: synthetic inputs run through the real engine. Nothing here is a Jira or Confluence record.</p>}
    </div>
  );
}
