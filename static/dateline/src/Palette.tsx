import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from './app-state';
import type { Route } from './app-state';
import { buildFindingsCsv, buildReportMarkdown, download } from './insights';
import { RULE_LABEL, buildRows } from './selectors';
import { NavIcon, fmtTime } from './ui';

interface Cmd { id: string; group: string; label: string; icon: string; hint?: string; run: () => void }

const PAGES: [string, Route['tab'], string][] = [
  ['Overview', 'overview', 'overview'], ['Findings', 'findings', 'findings'], ['Timeline', 'timeline', 'timeline'], ['What-if lab', 'lab', 'lab'],
  ['Sources', 'sources', 'sources'], ['Decisions', 'decisions', 'decisions'], ['Activity', 'activity', 'activity'], ['Report', 'report', 'report'], ['Settings', 'settings', 'settings'], ['Help', 'help', 'help'],
];

export function Palette() {
  const { palette, setPalette, go, data, session, selectInitiative, check, setFocus, focus, notify, mode } = useApp();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const cmds = useMemo<Cmd[]>(() => {
    const list: Cmd[] = PAGES.map(([label, tab, icon]) => ({ id: `p-${tab}`, group: 'Go to', label, icon, run: () => go({ tab }) }));
    if (data) {
      for (const r of buildRows(data)) list.push({ id: `f-${r.id}`, group: 'Findings', label: r.title, icon: 'findings', hint: `${RULE_LABEL[r.rule]} · ${r.workflow}`, run: () => go({ tab: 'findings', findingId: r.id, section: 'compare' }) });
      list.push({ id: 'a-md', group: 'Actions', label: 'Download pre-send brief (.md)', icon: 'download', run: () => { download('dateline-brief.md', 'text/markdown', buildReportMarkdown(data, mode === 'sample', fmtTime)); notify('Downloaded the brief'); } });
      list.push({ id: 'a-csv', group: 'Actions', label: 'Download findings (.csv)', icon: 'download', run: () => { download('dateline-findings.csv', 'text/csv', buildFindingsCsv(buildRows(data))); notify('Downloaded findings CSV'); } });
    }
    list.push({ id: 'a-check', group: 'Actions', label: 'Check again', icon: 'spark', run: () => { void check(); notify('Rechecking sources…'); } });
    list.push({ id: 'a-focus', group: 'Actions', label: focus ? 'Exit focus view' : 'Enter focus view', icon: 'overview', run: () => setFocus(!focus) });
    list.push({ id: 'a-print', group: 'Actions', label: 'Print the brief', icon: 'print', run: () => { go({ tab: 'report' }); setTimeout(() => window.print(), 250); } });
    for (const i of session?.initiatives ?? []) list.push({ id: `i-${i.id}`, group: 'Initiatives', label: `Open ${i.name}`, icon: 'flag', run: () => selectInitiative(i.id) });
    return list;
  }, [data, session, go, selectInitiative, check, setFocus, focus, notify, mode]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? cmds.filter((c) => `${c.label} ${c.group} ${c.hint ?? ''}`.toLowerCase().includes(s)) : cmds.filter((c) => c.group !== 'Findings' || false).concat(cmds.filter((c) => c.group === 'Findings').slice(0, 3));
  }, [q, cmds]);

  useEffect(() => { if (palette) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 0); } }, [palette]);
  useEffect(() => { setSel(0); }, [q]);
  if (!palette) return null;

  const run = (c?: Cmd) => { if (!c) return; setPalette(false); c.run(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(shown.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(shown[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); setPalette(false); }
  };
  let lastGroup = '';
  return (
    <>
      <div className="scrim" onClick={() => setPalette(false)} style={{ zIndex: 49 }} />
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search and jump" onKeyDown={onKey}>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, findings, actions…" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="palette-list" />
        <ul id="palette-list" role="listbox">
          {shown.length === 0 && <li className="hint" style={{ padding: 16 }}>Nothing matches “{q}”.</li>}
          {shown.map((c, i) => {
            const head = c.group !== lastGroup ? <div className="grp" role="presentation">{c.group}</div> : null;
            lastGroup = c.group;
            return (
              <li key={c.id} role="presentation">
                {head}
                <button role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => run(c)}>
                  <span style={{ width: 20, height: 20, display: 'inline-flex' }}><NavIcon name={c.icon} /></span>
                  <span style={{ flex: 1 }}>{c.label}{c.hint && <span className="hint"> · {c.hint}</span>}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="hintbar"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
      </div>
    </>
  );
}
