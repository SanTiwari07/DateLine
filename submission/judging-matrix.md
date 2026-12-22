# Judging matrix: evidence per criterion

Five equally weighted criteria (20% each). Status uses only what has actually been run. "Real site" means a real Jira Cloud site, used on 22 December 2026 (see `docs/verification.md`).

## Stage 1: viability

| Check | Evidence | Status |
| --- | --- | --- |
| Fits theme (Apps for Business Teams) | `submission/devpost.md` | Written |
| Real Forge app with manifest and module | `manifest.yml` (`jira:globalPage`, native layout) | Deployed to production; `forge lint` reports no issues |
| Uses Jira (required) and Confluence (optional) | `src/connectors/*` | Jira: run on a real site. Confluence: faked site only |
| Installable by judges | `submission/INSTALL_LINK.txt` | Sharing enabled; link opens the install page |

## Stage 2

### Technological implementation

| Proof | Where | Status |
| --- | --- | --- |
| Deterministic comparison with exact spans | `src/domain/*`, `tests/rules.test.ts` | Verified by tests |
| Alternate input and held-out set | `tests/heldout.test.ts`, `docs/eval-results.md` | Verified by tests; one rule's phrasing was adjusted after a miss and disclosed |
| Safe Jira write, idempotent | `src/resolvers/index.ts`, `tests/resolvers.test.ts` | Verified against faked site and on real Jira (double click, one issue) |
| Persisted state and reverify after edit | `src/storage/store.ts`, lifecycle test | Verified against faked site and on real Jira |
| Fresh install and real reads | `docs/verification.md` | Verified on a real Jira site |

### Design

| Proof | Where | Status |
| --- | --- | --- |
| First run to closure flow | UI, `tests/ui.test.tsx`, demo script | Sample mode checked in a browser at 1440x900; live setup wizard run on a real site |
| Evidence readable beside each claim | Compare and Why flagged views | Checked in browser (sample) |
| Reversible preview | Impact tab, "Preview only" strip | Checked in browser (sample) |
| Empty/partial state | incomplete-coverage banner | Covered by resolver test; not screenshotted |
| 200% zoom, narrow width, keyboard-only | | **Not verified** |

### Potential impact

| Proof | Where | Status |
| --- | --- | --- |
| Shows which promises to revise before sending | Overview, date finding | Verified in sample |
| Counts from actual data | counts come from engine output | Sample data only |
| Timed real task | none | Not measured; no time saving is claimed |

### Innovation / idea

| Proof | Where | Status |
| --- | --- | --- |
| One decision maps to many commitments | Impact map | Verified in sample |
| Independent approval survives a proposed fix | preview keeps Legal pending | Verified by test |
| Comparison with named alternatives | `planner/competitive-analysis.md` | Based on public listings read 2026-12-20; undocumented features marked unknown |

### Presentation

| Proof | Where | Status |
| --- | --- | --- |
| Opens on the business decision | `video/planning/STORYBOARD.md` | Done in the 3:17 video |
| One complete workflow | `video/planning/SHOT_LIST.md` | Done in the 3:17 video: hold to all checks passed, on a real Jira site |
| Judge can try other inputs | Sample editor, Atlas and Nimbus scenarios | Verified in sample |
