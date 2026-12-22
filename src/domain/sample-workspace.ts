import { evaluate, hash, preview } from './engine';
import type { EvalOptions } from './engine';
import { dismiss, reconcile, reopen } from './reconcile';
import type { Records } from './reconcile';
import type { Evaluation, FollowUp, Initiative, Overrides, PreviewResult, SourceDoc } from './types';
import type { SampleScenario } from './samples';

/** In-memory sample workspace. Uses the real engine. Never touches Jira. Edits are local and resettable. */
export class SampleWorkspace {
  sources: SourceDoc[];
  initiative: Initiative;
  records: Records = {};
  followUps: FollowUp[] = [];
  evaluation: Evaluation | undefined;
  private seq = 0;

  constructor(private readonly scenario: SampleScenario) {
    this.sources = structuredClone(scenario.sources);
    this.initiative = structuredClone(scenario.initiative);
  }

  get id(): string {
    return this.scenario.id;
  }

  reset(): void {
    this.sources = structuredClone(this.scenario.sources);
    this.initiative = structuredClone(this.scenario.initiative);
    this.records = {};
    this.followUps = [];
    this.evaluation = undefined;
  }

  private opts(now: string): EvalOptions {
    return { now };
  }

  check(now: string, actor = 'You (sample)'): Evaluation {
    const ev = evaluate(this.initiative, this.sources, this.opts(now));
    const r = reconcile(this.records, ev, this.sources, now, actor);
    this.records = r.records;
    this.evaluation = ev;
    return ev;
  }

  preview(overrides: Overrides, now: string): PreviewResult {
    return preview(this.initiative, this.sources, overrides, this.opts(now));
  }

  editSource(id: string, text: string, now: string): void {
    this.sources = this.sources.map((s) => (s.id === id ? { ...s, text, revision: hash(text), modifiedAt: now, observedAt: now } : s));
  }

  updateInitiative(patch: Partial<Initiative>): void {
    this.initiative = { ...this.initiative, ...patch };
  }

  /** "Simulate task": a clearly labeled local receipt. No external ticket exists. */
  simulateTask(findingId: string, summary: string, actor: string, now: string, token: string): FollowUp {
    const existing = this.followUps.find((f) => f.token === token);
    if (existing) return existing;
    this.seq += 1;
    const fu: FollowUp = { token, findingId, status: 'created', issueKey: `SAMPLE-${this.seq}`, summary, createdAt: now, actor, simulated: true };
    this.followUps.push(fu);
    const rec = this.records[findingId];
    if (rec) {
      rec.followUpToken = token;
      rec.events.push({ at: now, kind: 'follow-up-created', note: `Simulated task ${fu.issueKey} recorded locally. No Jira issue exists. The finding stays open.`, actor });
    }
    return fu;
  }

  dismiss(id: string, reason: string, actor: string, now: string): void {
    this.records = dismiss(this.records, id, reason, actor, now);
  }

  reopen(id: string, actor: string, now: string): void {
    this.records = reopen(this.records, id, actor, now);
  }
}
