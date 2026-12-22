import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { formatIsoShort } from '../../../src/domain';
import type { Claim, Span } from '../../../src/domain';

export type Tone = 'conflict' | 'check' | 'ok' | 'info' | 'neutral';

const ICONS: Record<Tone, string> = {
  conflict: 'M10 2l9 16H1L10 2zm-1 6v5h2V8H9zm0 6v2h2v-2H9z',
  check: 'M10 2a8 8 0 100 16 8 8 0 000-16zm-1 4h2v5H9V6zm0 6h2v2H9v-2z',
  ok: 'M10 2a8 8 0 100 16 8 8 0 000-16zm-1.2 11.2L5.6 10l1.4-1.4 1.8 1.8 4.2-4.2 1.4 1.4-5.6 5.6z',
  info: 'M10 2a8 8 0 100 16 8 8 0 000-16zm-1 4h2v2H9V6zm0 3h2v5H9V9z',
  neutral: 'M10 4a6 6 0 100 12 6 6 0 000-12z',
};

export function Icon({ tone, label }: { tone: Tone; label?: string }) {
  return (
    <svg className="ico" viewBox="0 0 20 20" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} fill="currentColor">
      <path d={ICONS[tone]} />
    </svg>
  );
}

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`pill ${tone}`}>
      <svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d={ICONS[tone]} /></svg>
      {children}
    </span>
  );
}

export function Mark() {
  return (
    <span className="logo">
      <svg width="20" height="20" viewBox="0 0 26 26" aria-hidden="true">
        <path d="M3 8h14M3 13h20M9 18h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <circle cx="19" cy="8" r="2.6" fill="currentColor" />
      </svg>
    </span>
  );
}

const NAV_PATHS: Record<string, string> = {
  overview: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9z',
  findings: 'M12 2l10 18H2L12 2zm-1 7v5h2V9h-2zm0 6v2h2v-2h-2z',
  timeline: 'M3 6h18v2H3V6zm0 5h12v2H3v-2zm0 5h18v2H3v-2zM17 10h4v4h-4v-4z',
  lab: 'M9 2h6v2h-1v5.6l5.4 8.8A2 2 0 0117.7 21H6.3a2 2 0 01-1.7-2.6L10 9.6V4H9V2zm3 9L8 18h8l-4-7z',
  sources: 'M4 4h16v4H4V4zm0 6h16v4H4v-4zm0 6h16v4H4v-4z',
  decisions: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1.2 14.2L6.6 12l1.4-1.4 2.8 2.8 5.2-5.2 1.4 1.4-6.6 6.6z',
  activity: 'M3 12h4l3-8 4 16 3-8h4v2h-2.6l-4.4 9-4-15-1.4 4H3v-2z',
  report: 'M6 2h9l5 5v15H6V2zm8 1.5V8h4.5L14 3.5zM9 12h8v2H9v-2zm0 4h8v2H9v-2z',
  settings: 'M12 8a4 4 0 100 8 4 4 0 000-8zm9 3l-2-.5a7 7 0 00-.7-1.7l1.1-1.8-1.5-1.5-1.8 1.1a7 7 0 00-1.7-.7L13 3h-2l-.5 2a7 7 0 00-1.7.7L7 4.6 5.5 6.1l1.100 1.800A7 7 0 005.900 9.600L4 10v2l2 .5c.1.6.4 1.200.7 1.700l-1.100 1.800 1.500 1.500 1.800-1.100c.5.300 1.100.600 1.700.700L11 21h2l.5-2c.6-.1 1.200-.4 1.700-.7l1.800 1.100 1.500-1.500-1.100-1.800c.3-.5.6-1.100.7-1.700l2-.5v-2z',
  help: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1 15h2v2h-2v-2zm1-12a4 4 0 012.5 7.100c-.9.700-1.500 1.200-1.500 2.400h-2c0-2 1-2.800 1.900-3.500A2 2 0 0012 7a2 2 0 00-2 2H8a4 4 0 014-4z',
  search: 'M10 2a8 8 0 016.3 12.900l5.400 5.400-1.400 1.400-5.400-5.400A8 8 0 1110 2zm0 2a6 6 0 100 12 6 6 0 000-12z',
  check: 'M4 12l5 5L20 6',
  download: 'M11 3h2v9l3.500-3.500 1.400 1.400L12 15.800 6.100 9.900l1.400-1.400L11 12V3zM4 19h16v2H4v-2z',
  copy: 'M8 2h11a1 1 0 011 1v13h-2V4H8V2zM5 6h10a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z',
  print: 'M6 2h12v5H6V2zm-2 6h16a2 2 0 012 2v7h-4v5H6v-5H2v-7a2 2 0 012-2zm4 8v4h8v-4H8z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z',
  arrow: 'M4 11h12.2l-5.600-5.600L12 4l8 8-8 8-1.400-1.400L16.200 13H4v-2z',
  spark: 'M12 2l2.200 6.800L21 11l-6.800 2.200L12 20l-2.200-6.800L3 11l6.800-2.200L12 2z',
  flag: 'M5 2h2v20H5V2zm3 1h11l-2.500 5L19 13H8V3z',
  edit: 'M3 17.250V21h3.750L17.800 9.940l-3.750-3.750L3 17.250zM20.700 7.040a1 1 0 000-1.410l-2.340-2.340a1 1 0 00-1.410 0l-1.830 1.830 3.750 3.750 1.830-1.830z',
};
export function NavIcon({ name }: { name: keyof typeof NAV_PATHS | string }) {
  const stroke = name === 'check';
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill={stroke ? 'none' : 'currentColor'} stroke={stroke ? 'currentColor' : undefined} strokeWidth={stroke ? 3 : undefined} strokeLinecap="round" strokeLinejoin="round">
      <path d={NAV_PATHS[name] ?? ''} />
    </svg>
  );
}

export function Ring({ value, max, label }: { value: number; max: number; label?: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = max <= 0 ? 0 : Math.min(1, value / max);
  return (
    <svg className="ring" viewBox="0 0 64 64" role="img" aria-label={label ?? `${value} of ${max}`}>
      <circle className="bg" cx="32" cy="32" r={r} fill="none" strokeWidth="7" />
      <circle className="fg" cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 32 32)" />
      <text x="32" y="37" textAnchor="middle">{value}/{max}</text>
    </svg>
  );
}

export function Banner({ tone, title, children }: { tone: Tone; title?: string; children?: ReactNode }) {
  return (
    <div className={`banner ${tone}`} role={tone === 'conflict' ? 'alert' : 'status'}>
      <Icon tone={tone} />
      <div>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

/** Excerpt with the exact supporting span highlighted. Text is rendered as text, never as HTML. */
export function Excerpt({ text, sentence, span, tone }: { text: string; sentence: Span; span: Span; tone?: 'bad' | 'good' }) {
  const s = Math.max(0, span.start - sentence.start);
  const e = Math.min(sentence.text.length, span.end - sentence.start);
  void text;
  return (
    <p className="excerpt">
      {sentence.text.slice(0, s)}
      <mark className={tone}>{sentence.text.slice(s, e)}</mark>
      {sentence.text.slice(e)}
    </p>
  );
}

export function BigDate({ iso, tone, ghost }: { iso: string; tone?: 'bad' | 'good'; ghost?: boolean }) {
  const year = iso.slice(0, 4);
  return (
    <div className={`date ${tone ?? ''} ${ghost ? 'ghost' : ''}`}>
      {formatIsoShort(iso)}
      <small>{year}</small>
    </div>
  );
}

export function ClaimExcerpt({ claim, text, tone }: { claim: Claim; text: string; tone?: 'bad' | 'good' }) {
  return <Excerpt text={text} sentence={claim.sentence} span={claim.span} tone={tone} />;
}

/** Side sheet with Escape, focus trap start and focus return. */
export function Sheet({ title, onClose, children, labelledBy }: { title: string; onClose: () => void; children: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (f.length === 0) return;
        const first = f[0]!;
        const last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby={labelledBy ?? 'sheet-title'} ref={ref} tabIndex={-1}>
        <h2 id={labelledBy ?? 'sheet-title'}>{title}</h2>
        {children}
      </div>
    </>
  );
}

export function fmtTime(iso?: string): string {
  if (!iso) return 'never';
  const d = new Date(iso);
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
