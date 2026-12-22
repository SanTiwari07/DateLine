import type { Evaluation, Initiative, SourceDoc } from './types';

export type NodeKind = 'baseline' | 'decision' | 'commitment' | 'gate' | 'group';
export type EdgeState = 'agrees' | 'disagrees' | 'approved' | 'pending' | 'rejected' | 'unknown';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  team: string;
  detail: string; // short value such as a date
  x: number; // stable column, 0..2
  y: number; // stable row
  sourceId?: string;
  hiddenCount?: number;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  verb: 'sets date' | 'sets position' | 'promises' | 'requires';
  state: EdgeState;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  maxRow: number;
}

/**
 * Directed graph of documented dependencies. Baseline (left) sets the launch decision (middle),
 * dependent promises sit on the right, and each mandatory gate has its own lane below the decision.
 * Positions are a pure function of order, so nodes never float randomly. A path shows dependency,
 * never causality.
 */
export function buildGraph(init: Initiative, sources: readonly SourceDoc[], ev: Evaluation, maxVisible = 6, expanded = false): Graph {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const decisionId = 'decision';
  const hasDates = !!ev.baseline;

  const commitSources = sources.filter((s) => s.role === 'commitment' || (s.role === 'reference' && s.status === 'active' && !ev.gates.some((g) => g.gateId && false)));
  const rightSources = sources.filter((s) => s.role === 'commitment');
  const leftSources = sources.filter((s) => s.role === 'baseline');
  void commitSources;
  const refSources = sources.filter((s) => s.role === 'reference' && s.status === 'active');
  const rightList = rightSources.length > 0 ? rightSources : refSources;

  const openIds = new Set(ev.findings.flatMap((f) => f.sourceIds));
  const disagree = new Set(ev.findings.flatMap((f) => f.affected.map((a) => a.sourceId)));
  const agree = new Set(ev.satisfied.flatMap((s) => s.sourceIds));

  const stateOf = (id: string): EdgeState => (disagree.has(id) ? 'disagrees' : agree.has(id) ? 'agrees' : 'unknown');

  const base = ev.baseline ? byId.get(ev.baseline.sourceId) : leftSources[0];
  const leftNodes = (base ? [base] : leftSources).slice(0, 1);
  const rows = Math.max(rightList.length, 1);
  const midRow = (Math.min(rows, maxVisible + (expanded ? 100 : 0)) - 1) / 2;
  nodes.push({ id: decisionId, kind: 'decision', label: init.decisionQuestion, team: '', detail: `${init.fullName}, ${init.region}`, x: 1, y: midRow });
  leftNodes.forEach((s, i) => {
    nodes.push({ id: `n:${s.id}`, kind: 'baseline', label: s.title, team: s.team, detail: ev.baseline && ev.baseline.sourceId === s.id ? ev.baseline.display : 'No date found', x: 0, y: midRow + i, sourceId: s.id });
    edges.push({ id: `e:${s.id}`, from: `n:${s.id}`, to: decisionId, verb: hasDates ? 'sets date' : 'sets position', state: 'unknown' });
  });

  const limit = expanded ? rightList.length : maxVisible;
  rightList.slice(0, limit).forEach((s, i) => {
    const c = ev.commitments.find((x) => x.sourceId === s.id);
    nodes.push({ id: `n:${s.id}`, kind: 'commitment', label: s.title, team: s.team, detail: c ? c.display : openIds.has(s.id) ? 'In a finding' : 'No comparable value', x: 2, y: i, sourceId: s.id });
    edges.push({ id: `e:${s.id}`, from: decisionId, to: `n:${s.id}`, verb: 'promises', state: stateOf(s.id) });
  });
  if (rightList.length > limit) {
    const rest = rightList.slice(limit);
    nodes.push({ id: 'group', kind: 'group', label: `${rest.length} more records`, team: '', detail: `${rest.filter((s) => disagree.has(s.id)).length} disagree`, x: 2, y: limit, hiddenCount: rest.length });
    edges.push({ id: 'e:group', from: decisionId, to: 'group', verb: 'promises', state: rest.some((s) => disagree.has(s.id)) ? 'disagrees' : 'unknown' });
  }

  const lane0 = Math.max(Math.min(rightList.length, limit) + (rightList.length > limit ? 1 : 0), 1) + 0.4;
  init.gates.forEach((g, i) => {
    const gs = byId.get(g.sourceId);
    const st = ev.gates.find((x) => x.gateId === g.id);
    nodes.push({ id: `g:${g.id}`, kind: 'gate', label: g.label, team: gs?.team ?? '', detail: st ? st.state : 'unknown', x: 0, y: lane0 + i, sourceId: g.sourceId });
    edges.push({ id: `eg:${g.id}`, from: `g:${g.id}`, to: decisionId, verb: 'requires', state: st && st.state !== 'unknown' ? st.state : 'unknown' });
  });
  const maxRow = Math.max(...nodes.map((n) => n.y));
  return { nodes, edges, maxRow };
}

export interface GraphDiff {
  changedEdgeIds: string[];
}

export function diffGraphs(a: Graph, b: Graph): GraphDiff {
  const before = new Map(a.edges.map((e) => [e.id, e.state]));
  return { changedEdgeIds: b.edges.filter((e) => before.get(e.id) !== e.state).map((e) => e.id) };
}

/** Accessible list identical to the drawing. */
export function relationshipList(g: Graph): string[] {
  const label = new Map(g.nodes.map((n) => [n.id, `${n.team ? n.team + ': ' : ''}${n.label}`]));
  return g.edges.map((e) => `${label.get(e.from)} ${e.verb} ${label.get(e.to)} (${e.state})`);
}
