/** Convert Atlassian Document Format to sanitized plain text. HTML is never produced, so nothing needs unescaping later. */
interface AdfNode {
  type?: string;
  text?: string;
  content?: AdfNode[];
  attrs?: Record<string, unknown>;
}

const BLOCKS = new Set(['paragraph', 'heading', 'listItem', 'blockquote', 'codeBlock', 'panel', 'tableRow', 'rule']);

function inline(n: AdfNode): string {
  if (n.type === 'text') return n.text ?? '';
  if (n.type === 'hardBreak') return ' ';
  if (n.type === 'mention') return String(n.attrs?.text ?? '');
  if (n.type === 'inlineCard') return '';
  if (n.type === 'status') return String(n.attrs?.text ?? '');
  if (n.type === 'date') {
    const ts = Number(n.attrs?.timestamp);
    return Number.isFinite(ts) ? new Date(ts).toISOString().slice(0, 10) : '';
  }
  return (n.content ?? []).map(inline).join('');
}

export function adfToText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const lines: string[] = [];
  const walk = (n: AdfNode) => {
    if (n.type === 'tableRow') {
      const cells = (n.content ?? []).map((c) => (c.content ?? []).map((p) => inline(p)).join(' ').trim());
      lines.push(cells.join(' | '));
      return;
    }
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'codeBlock') {
      const t = inline(n).trim();
      if (t) lines.push(t);
      return;
    }
    if (n.type === 'listItem') {
      const t = (n.content ?? []).map((c) => (c.type === 'paragraph' ? inline(c) : '')).join(' ').trim();
      if (t) lines.push(t);
      for (const c of n.content ?? []) if (c.type === 'bulletList' || c.type === 'orderedList') walk(c);
      return;
    }
    for (const c of n.content ?? []) walk(c);
    if (n.type && BLOCKS.has(n.type) && n.content === undefined) return;
  };
  walk(node as AdfNode);
  return lines.join('\n');
}

/** Parse a possibly string-encoded ADF value; malformed content yields empty text instead of throwing. */
export function parseAdfValue(value: unknown): string {
  try {
    const v = typeof value === 'string' ? (JSON.parse(value) as unknown) : value;
    return adfToText(v);
  } catch {
    return '';
  }
}
