import type { DateLocale } from './types';

const MONTHS: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5,
  june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9,
  october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};
const MONTH_RE = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\\.?';

export interface FoundDate {
  start: number;
  end: number;
  text: string;
  iso?: string; // single date or range start
  isoEnd?: string; // range end
  ambiguous?: 'format' | 'year';
}

function daysIn(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function toIso(y: number, m: number, d: number): string | undefined {
  if (m < 1 || m > 12 || d < 1 || d > daysIn(y, m)) return undefined;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Find every date mention in text. Date-only values are never shifted across time zones. */
export function findDates(text: string, locale: DateLocale): FoundDate[] {
  const found: FoundDate[] = [];
  const taken: Array<[number, number]> = [];
  const free = (s: number, e: number) => !taken.some(([a, b]) => s < b && e > a);
  const add = (d: FoundDate) => {
    if (free(d.start, d.end)) {
      taken.push([d.start, d.end]);
      found.push(d);
    }
  };

  // Range: 15-22 January 2027 / 15 to 22 January 2027
  const range = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|to)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}\\s+(\\d{4})\\b`, 'gi');
  for (const m of text.matchAll(range)) {
    const month = MONTHS[m[3]!.toLowerCase()]!;
    const y = Number(m[4]);
    const a = toIso(y, month, Number(m[1]));
    const b = toIso(y, month, Number(m[2]));
    if (a && b) add({ start: m.index!, end: m.index! + m[0].length, text: m[0], iso: a, isoEnd: b });
  }

  // ISO
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    const iso = toIso(Number(m[1]), Number(m[2]), Number(m[3]));
    if (iso) add({ start: m.index!, end: m.index! + m[0].length, text: m[0], iso });
  }

  // 15 January 2027 / 15th of January, 2027
  const dmy = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE},?\\s+(\\d{4})\\b`, 'gi');
  for (const m of text.matchAll(dmy)) {
    const iso = toIso(Number(m[3]), MONTHS[m[2]!.toLowerCase()]!, Number(m[1]));
    if (iso) add({ start: m.index!, end: m.index! + m[0].length, text: m[0], iso });
  }

  // January 15, 2027 / Jan 15th 2027
  const mdy = new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'gi');
  for (const m of text.matchAll(mdy)) {
    const iso = toIso(Number(m[3]), MONTHS[m[1]!.toLowerCase()]!, Number(m[2]));
    if (iso) add({ start: m.index!, end: m.index! + m[0].length, text: m[0], iso });
  }

  // Numeric 15/01/2027 (needs locale)
  for (const m of text.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    const s = m.index!;
    const e = s + m[0].length;
    let iso: string | undefined;
    if (locale === 'DMY') iso = toIso(y, b, a);
    else if (locale === 'MDY') iso = toIso(y, a, b);
    else if (a > 12 && b <= 12) iso = toIso(y, b, a); // unambiguous by value
    else if (b > 12 && a <= 12) iso = toIso(y, a, b);
    if (iso) add({ start: s, end: e, text: m[0], iso });
    else add({ start: s, end: e, text: m[0], ambiguous: 'format' });
  }

  // Month and day without a year
  const noYear = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}(?!\\s*,?\\s*\\d{4})\\b`, 'gi');
  for (const m of text.matchAll(noYear)) {
    add({ start: m.index!, end: m.index! + m[0].length, text: m[0], ambiguous: 'year' });
  }

  return found.sort((x, y) => x.start - y.start);
}

export function formatIso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${names[m - 1]} ${y}`;
}

export function formatIsoShort(iso: string): string {
  const [, m, d] = iso.split('-').map(Number) as [number, number, number];
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${names[m - 1]}`;
}

export function isValidIso(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return !!m && toIso(Number(m[1]), Number(m[2]), Number(m[3])) === value;
}

/** Whole days from a to b (b - a), date-only arithmetic in UTC. */
export function daysBetween(a: string, b: string): number {
  const pa = Date.parse(`${a}T00:00:00Z`);
  const pb = Date.parse(`${b}T00:00:00Z`);
  return Math.round((pb - pa) / 86_400_000);
}
