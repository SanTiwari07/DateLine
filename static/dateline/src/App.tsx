import { useEffect, useRef } from 'react';
import { AppProvider, useApp } from './app-state';
import type { Tab } from './app-state';
import { Activity } from './Activity';
import { Decisions } from './Decisions';
import { FindingPage } from './Detail';
import { Findings } from './Findings';
import { Help } from './Help';
import { Lab } from './Lab';
import { Overview } from './Overview';
import { Palette } from './Palette';
import { Report } from './Report';
import { Settings } from './Settings';
import { Setup } from './Setup';
import { Sources } from './Sources';
import { Timeline } from './Timeline';
import { Banner, Mark, NavIcon, fmtTime } from './ui';

const MAIN: [Tab, string][] = [['overview', 'Overview'], ['findings', 'Findings'], ['timeline', 'Timeline'], ['lab', 'What-if lab'], ['sources', 'Sources'], ['decisions', 'Decisions'], ['activity', 'Activity'], ['report', 'Report']];
const TITLE: Record<Tab, string> = { overview: 'Overview', findings: 'Findings', timeline: 'Timeline', lab: 'What-if lab', sources: 'Sources', decisions: 'Decisions', activity: 'Activity', report: 'Report', settings: 'Settings', setup: 'Connect sources', help: 'Help' };
const CHORD: Record<string, Tab> = { o: 'overview', f: 'findings', t: 'timeline', l: 'lab', s: 'sources', d: 'decisions', a: 'activity', r: 'report' };

function Shell() {
  const { mode, setMode, inForge, session, initiativeId, selectInitiative, data, check, loading, error, route, go, focus, setFocus, preview, cancelPreview, announcement, toasts, setPalette } = useApp();
  const snap = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (preview.active && snap.current && data && snap.current !== data.snapshot) cancelPreview();
    snap.current = data?.snapshot;
  }, [data, preview.active, cancelPreview]);

  const chord = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?') { go({ tab: 'help' }); return; }
      if (e.key === 'g') { chord.current = Date.now(); return; }
      if (Date.now() - chord.current < 1200 && CHORD[e.key]) { chord.current = 0; go({ tab: CHORD[e.key]! }); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [go, setPalette]);

  const needsSetup = mode === 'live' && !!session && session.initiatives.length === 0;
  const tab = route.tab;
  const openCount = data ? data.evaluation.findings.length : 0;
  const initName = session?.initiatives.find((i) => i.id === initiativeId)?.name;
  const navBtn = (t: Tab, label: string) => (
    <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => go({ tab: t })}>
      <NavIcon name={t} />{label}
      {t === 'findings' && openCount > 0 && <span className="count" aria-label={`${openCount} open`}>{openCount}</span>}
    </button>
  );

  return (
    <div className={`app ${focus ? 'focusing' : ''}`}>
      <div className="sr" role="status" aria-live="polite">{announcement}</div>
      <aside className="side" aria-label="Dateline navigation">
        <div className="brand"><Mark />Dateline</div>
        <div className="seg" role="group" aria-label="Workspace">
          <button aria-pressed={mode === 'sample'} onClick={() => setMode('sample')}>Sample</button>
          <button aria-pressed={mode === 'live'} onClick={() => setMode('live')} disabled={!inForge} title={inForge ? '' : 'Live mode needs the installed Forge app'}>Live Jira</button>
        </div>
        {session && session.initiatives.length > 0 && (
          <div className="initiative">
            <label htmlFor="init-sel">Initiative</label>
            <select id="init-sel" value={initiativeId ?? ''} onChange={(e) => selectInitiative(e.target.value)}>
              {session.initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
        )}
        <nav className="nav" aria-label="Primary">
          <div className="grp">Decide</div>
          {MAIN.slice(0, 4).map(([t, l]) => navBtn(t, l))}
          <div className="grp">Evidence</div>
          {MAIN.slice(4, 7).map(([t, l]) => navBtn(t, l))}
          <div className="grp">Share</div>
          {navBtn('report', 'Report')}
          <div className="grp">App</div>
          {navBtn('settings', 'Settings')}
          {navBtn('help', 'Help')}
        </nav>
        <div className="grow" />
        {mode === 'sample'
          ? <div className="foot" role="note"><strong>Sample workspace</strong><br />Synthetic records, real engine. No ticket is ever opened.</div>
          : <div className="foot live" role="note"><strong>Live site</strong><br />Records are read with your own permissions.</div>}
      </aside>

      <div className="stage">
        <header className="hdr">
          <div className="crumb">{TITLE[tab]}{initName && <span> · {initName}</span>}</div>
          <div className="grow" />
          <button className="searchbtn hide-focus" onClick={() => setPalette(true)} aria-label="Search and jump (Ctrl K)"><NavIcon name="search" /> <span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
          <span className="meta hide-focus">{data ? `Checked ${fmtTime(data.checkedAt)}` : 'Not checked'}</span>
          <button className="btn" onClick={() => setFocus(!focus)} aria-pressed={focus}>{focus ? 'Exit focus (Esc)' : 'Focus view'}</button>
          <button className="btn primary" onClick={() => void check()} disabled={loading || !initiativeId}>{loading ? 'Checking…' : 'Check again'}</button>
        </header>
        {mode === 'sample' && <div className="strip-sample" role="note"><strong>Sample workspace</strong> Synthetic records processed by the real engine. Nothing here is a Jira or Confluence record, and no ticket is ever opened.</div>}
        {focus && data && <div className="strip-sample" role="note">Focus view · {mode === 'sample' ? 'Sample workspace' : 'Live Jira'} · coverage {data.evaluation.coverage.read} of {data.evaluation.coverage.selected} · checked {fmtTime(data.checkedAt)} · {preview.active ? 'Preview only, no sources changed' : 'no preview active'}</div>}
        <main className="main" id="main">
          {error && <Banner tone="conflict" title="Something needs attention">{error.message}{error.traceId ? ` Reference ${error.traceId}.` : ''} <button className="btn" onClick={() => void check()}>Retry</button></Banner>}
          {mode === 'live' && !inForge && <Banner tone="check" title="Live mode is unavailable here">Open Dateline from Jira (Apps, then Dateline) to use live data.</Banner>}
          {needsSetup && tab === 'overview' && (
            <div className="hero check">
              <p className="ctx">Welcome</p>
              <h1>Which decision are you checking?</h1>
              <p>For example: can we send the Orion announcement today? Connect the Jira issues and Confluence pages that hold each team’s commitment, or look at a sample first.</p>
              <div className="actions"><button className="btn primary" onClick={() => go({ tab: 'setup' })}>Connect sources</button><button className="btn" onClick={() => setMode('sample')}>Explore Orion sample</button></div>
            </div>
          )}
          {!(needsSetup && tab === 'overview') && tab === 'overview' && <Overview />}
          {tab === 'findings' && (route.findingId ? <FindingPage /> : <Findings />)}
          {tab === 'timeline' && <Timeline />}
          {tab === 'lab' && <Lab />}
          {tab === 'sources' && <Sources />}
          {tab === 'decisions' && <Decisions />}
          {tab === 'activity' && <Activity />}
          {tab === 'report' && <Report />}
          {tab === 'settings' && <Settings />}
          {tab === 'setup' && <Setup />}
          {tab === 'help' && <Help />}
        </main>
      </div>
      <Palette />
      <div className="toasts" aria-hidden="true">{toasts.map((t) => <div key={t.id} className="toast"><NavIcon name="check" />{t.msg}</div>)}</div>
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
