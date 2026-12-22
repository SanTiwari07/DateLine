import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, createLiveBackend, createSampleBackend, insideForge } from './backend';
import type { Backend, Session, WorkspaceData } from './backend';
import type { Overrides, PreviewResult } from '../../../src/domain';

export type Tab = 'overview' | 'findings' | 'timeline' | 'lab' | 'sources' | 'decisions' | 'activity' | 'report' | 'settings' | 'setup' | 'help';
export const TABS: Tab[] = ['overview', 'findings', 'timeline', 'lab', 'sources', 'decisions', 'activity', 'report', 'settings', 'setup', 'help'];
export const SECTIONS: Section[] = ['compare', 'impact', 'history'];

export function routeToHash(r: Route): string {
  return `#/${r.tab}${r.findingId ? `/${encodeURIComponent(r.findingId)}${r.section ? `/${r.section}` : ''}` : ''}`;
}
export function hashToRoute(h: string): Route | undefined {
  const [, tab, id, section] = h.split('/');
  if (!tab || !(TABS as string[]).includes(tab)) return undefined;
  return { tab: tab as Tab, findingId: id ? decodeURIComponent(id) : undefined, section: (SECTIONS as string[]).includes(section ?? '') ? (section as Section) : undefined };
}
export type Section = 'compare' | 'impact' | 'history';
export interface Route {
  tab: Tab;
  findingId?: string;
  section?: Section;
}
export interface Filters {
  q: string;
  rule: string;
  team: string;
  state: string;
  sort: 'default' | 'title' | 'type' | 'changed';
}
export const NO_FILTERS: Filters = { q: '', rule: '', team: '', state: '', sort: 'default' };

export interface PreviewState {
  active: boolean;
  overrides: Overrides;
  result?: PreviewResult;
  busy: boolean;
  stale: boolean;
}

interface AppCtx {
  backend: Backend;
  mode: 'sample' | 'live';
  setMode(m: 'sample' | 'live'): void;
  inForge: boolean;
  session?: Session;
  initiativeId?: string;
  selectInitiative(id: string): void;
  data?: WorkspaceData;
  loading: boolean;
  error?: ApiError;
  check(): Promise<void>;
  route: Route;
  go(r: Route): void;
  filters: Filters;
  setFilters(f: Filters): void;
  preview: PreviewState;
  startPreview(): void;
  setOverrides(o: Overrides): void;
  cancelPreview(): void;
  focus: boolean;
  setFocus(v: boolean): void;
  announce(msg: string): void;
  announcement: string;
  notify(msg: string): void;
  toasts: { id: number; msg: string }[];
  palette: boolean;
  setPalette(v: boolean): void;
  refreshSession(): Promise<void>;
  scroll: React.MutableRefObject<Record<string, number>>;
}

const Ctx = createContext<AppCtx | null>(null);
export const useApp = (): AppCtx => {
  const c = useContext(Ctx);
  if (!c) throw new Error('App context missing');
  return c;
};

const idle: PreviewState = { active: false, overrides: {}, busy: false, stale: false };

export function AppProvider({ children }: { children: ReactNode }) {
  const [inForge, setInForge] = useState(false);
  const [mode, setModeState] = useState<'sample' | 'live'>('sample');
  const sample = useMemo(() => createSampleBackend(), []);
  const live = useMemo(() => createLiveBackend(), []);
  const backend = mode === 'sample' ? sample : live;
  const [session, setSession] = useState<Session>();
  const [initiativeId, setInitiativeId] = useState<string>();
  const [data, setData] = useState<WorkspaceData>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [route, setRoute] = useState<Route>(() => { try { return hashToRoute(window.location.hash) ?? { tab: 'overview' }; } catch { return { tab: 'overview' }; } });
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [preview, setPreview] = useState<PreviewState>(idle);
  const [focus, setFocus] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [palette, setPalette] = useState(false);
  const toastId = useRef(0);
  const notify = useCallback((msg: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  const scroll = useRef<Record<string, number>>({});
  const prevBackend = useRef(backend);
  const seq = useRef(0); // a stale response never overwrites a newer scan
  const idOwner = useRef<Backend | undefined>(undefined); // the backend the selected initiative belongs to

  const announce = useCallback((m: string) => setAnnouncement((p) => (p === m ? m + '\u200b' : m)), []);

  const loadSession = useCallback(async (b: Backend) => {
    setError(undefined);
    try {
      const s = await b.init();
      if (b !== prevBackend.current) return undefined; // the workspace was switched while loading
      setSession(s);
      return s;
    } catch (e) {
      if (b !== prevBackend.current) return undefined;
      setError(e instanceof ApiError ? e : new ApiError('transient', 'Could not load Dateline.'));
      return undefined;
    }
  }, []);

  // Detect Forge, enable host theme, default to live inside Forge.
  useEffect(() => {
    void (async () => {
      const f = await insideForge();
      setInForge(f);
      if (f) {
        setModeState('live');
      }
    })();
  }, []);

  useEffect(() => {
    seq.current++; // drop any check still running in the previous workspace
    idOwner.current = undefined;
    setLoading(false);
    setData(undefined);
    setInitiativeId(undefined);
    setSession(undefined);
    setPreview(idle);
    if (prevBackend.current !== backend) setRoute({ tab: 'overview' });
    prevBackend.current = backend;
    void loadSession(backend).then((s) => {
      if (!s) return;
      const last = (() => { try { return mode === 'sample' ? localStorage.getItem('dateline.sample.last') : null; } catch { return null; } })();
      const pick = s.initiatives.find((i) => i.id === last) ?? s.initiatives[0];
      if (!pick) return;
      idOwner.current = backend;
      setInitiativeId(pick.id);
    });
  }, [backend, mode, loadSession]);

  const runCheck = useCallback(async (id: string | undefined) => {
    if (!id) return;
    const mine = ++seq.current;
    setLoading(true);
    setError(undefined);
    try {
      const d = await backend.check(id);
      if (mine !== seq.current) return; // newer scan wins
      setData(d);
      announce(`Checked ${d.evaluation.coverage.read} sources. ${d.evaluation.findings.length} open findings.`);
    } catch (e) {
      if (mine === seq.current) setError(e instanceof ApiError ? e : new ApiError('transient', 'Check failed.'));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [backend, announce]);

  // Never check an id left over from the other workspace.
  useEffect(() => { if (idOwner.current === backend) void runCheck(initiativeId); }, [initiativeId, runCheck, backend]);

  const selectInitiative = useCallback((id: string) => {
    try { if (mode === 'sample') localStorage.setItem('dateline.sample.last', id); } catch { /* ignore */ }
    setPreview(idle);
    idOwner.current = backend;
    setInitiativeId(id);
    setRoute({ tab: 'overview' });
    setFilters(NO_FILTERS);
  }, [mode, backend]);

  const go = useCallback((r: Route) => {
    scroll.current[JSON.stringify(route)] = window.scrollY;
    setRoute(r);
    requestAnimationFrame(() => window.scrollTo(0, scroll.current[JSON.stringify(r)] ?? 0));
    try { window.history.pushState(r, '', routeToHash(r)); } catch { /* sandboxed */ }
  }, [route]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => { if (e.state && typeof e.state === 'object' && 'tab' in e.state) setRoute(e.state as Route); else setRoute(hashToRoute(window.location.hash) ?? { tab: 'overview' }); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && focus) setFocus(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [focus]);

  const runPreview = useCallback(async (o: Overrides) => {
    if (!initiativeId || !data) return;
    setPreview((p) => ({ ...p, overrides: o, busy: true }));
    try {
      const r = await backend.preview(initiativeId, o, data.snapshot);
      setPreview((p) => ({ ...p, result: r.preview, stale: r.stale, busy: false }));
      announce(r.stale ? 'A source changed. This preview is out of date.' : 'Preview updated. No sources changed.');
    } catch (e) {
      setPreview((p) => ({ ...p, busy: false }));
      setError(e instanceof ApiError ? e : new ApiError('transient', 'Preview failed.'));
    }
  }, [backend, initiativeId, data, announce]);

  const value: AppCtx = {
    backend,
    mode,
    setMode: (m) => setModeState(m),
    inForge,
    session,
    initiativeId,
    selectInitiative,
    data,
    loading,
    error,
    check: () => runCheck(initiativeId),
    route,
    go,
    filters,
    setFilters,
    preview,
    startPreview: () => { setPreview({ active: true, overrides: {}, busy: false, stale: false }); announce('Preview only. No sources changed.'); },
    setOverrides: (o) => { void runPreview(o); },
    cancelPreview: () => { setPreview(idle); announce('Preview cancelled. Original view restored.'); },
    focus,
    setFocus,
    announce,
    announcement,
    notify,
    toasts,
    palette,
    setPalette,
    refreshSession: async () => { const s = await loadSession(backend); if (s && !initiativeId && s.initiatives[0]) setInitiativeId(s.initiatives[0].id); },
    scroll,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
