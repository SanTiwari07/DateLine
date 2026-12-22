# Competitive analysis

Read on 2026-12-20 from the public Marketplace listings (signed out, in the built-in browser). Everything below comes from the vendors' own listing text. Where a listing is silent the item is marked unknown. No claim of "first", "only" or accuracy is made.

| Tool (listing) | What the listing says | Scope | Overlap with Dateline | Difference we can state | Unknown |
| --- | --- | --- | --- | --- | --- |
| [Content Coherence for Confluence](https://marketplace.atlassian.com/apps/3279603535/content-coherence-for-confluence) v2.8.0, Aug 2026, free, 4 installs | Finds Confluence pages with contradicting claims, plus stale, duplicate, orphan, empty, ownerless and expired pages. Health score, severity grouping, CSV export, hand a finding to a person. Read-only, no write permission. Contradiction and duplicate checks use an Atlassian-hosted model | Confluence pages across a site | Contradiction detection, quoted evidence | Dateline compares one named decision across Jira issues and Confluence pages, groups by affected commitment, previews a counterfactual and rechecks sources to verify closure | Whether it reads Jira, whether it previews changes, whether closure is verified by recheck |
| [Winnow for Confluence](https://marketplace.atlassian.com/apps/1802646587/winnow-for-confluence) v2.4.0, Oct 2026, paid, 1 install | Reports Confluence content that contradicts itself, expired guidance, duplicates. Every finding quotes the passage and the quote is checked against the page. Nightly re-read of changed pages. Advanced tier uses a language model and shows confidence | Confluence spaces | Quoted evidence, rechecks | Dateline is model-off, scoped to one decision and includes Jira records and an independent approval gate | Jira coverage, preview, follow-up task creation |
| [PolicyTruth](https://marketplace.atlassian.com/apps/2932562207/policytruth-iso-27001-soc-2-policy-governance-guard) v2.2.0, Dec 2026, paid, 1 install | Policy answer gating, numeric and deadline conflict detection, shadow copies, read confirmations, a Rovo agent, read-only MCP tools and confirmation-gated Jira policy-review task creation. Runs on Forge, no external egress | Confluence policies, works with Jira | Conflict detection, evidence, confirmation-gated Jira task | Different domain (compliance policy truth). Dateline targets a business launch decision across Jira and Confluence and models which commitments depend on a baseline, with an independent approval lane and a counterfactual preview | Whether it can preview a hypothetical change or verify closure by recheck |
| Native Jira / Confluence search and Atlassian Intelligence / Rovo | General search, summaries and chat over site content | Whole site | A user can ask "when does Orion launch?" | They answer a question. They do not keep a configured decision, group disagreements by dependent commitment, preview a counterfactual or record a verified before/after. Checked by feature knowledge only, not by testing a tenant | What Rovo does with the same prompt on a given tenant (untested) |
| Jira Automation | Rules that act on issue events | Jira | Could notify when a date field changes | Dateline reads prose across Jira and Confluence, not just fields | Not tested |

## What Dateline adds, stated narrowly
- One decision as the unit of work, with a configured baseline that is explicitly a comparison point.
- Grouped findings: one date finding with the affected commitments counted once, separate from an independent mandatory approval.
- A counterfactual preview that never writes and shows what would agree, still disagree, remain required or be unverifiable.
- Closure only by recheck of real sources, with before/after history, recurrence and insufficient-evidence states.
- A model-off, deterministic parser with every claim tied to an exact source span.

## What competitors may do better
- Whole-site scale, nightly scans and health dashboards (Content Coherence, Winnow).
- Language-model reading of loosely phrased contradictions (Winnow Advanced, Content Coherence). Dateline only understands the sentence patterns in `src/domain/extract.ts` and says so.
- A Rovo agent and MCP tools (PolicyTruth lists them). Dateline has neither in this submission.

## Not compared
Third-party tools not listed above were not reviewed.
