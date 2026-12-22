# Dateline

Different perspectives. One shared reality.

Dateline is a Forge app for Jira (with optional same-site Confluence) that answers one question for a launch manager: **can we send the Orion announcement today?** It compares the dates and approvals that Marketing, Sales, Operations and Legal have recorded, groups the disagreement, lets you preview a correction without writing anything, creates one Jira follow-up and closes a finding only after rechecking the real sources.

Status for the Codegeist 2026 submission is in [submission/release-checklist.md](submission/release-checklist.md). What was actually verified is in [docs/verification.md](docs/verification.md).

## Try it without Jira
```powershell
npm install
npm run ui:dev
```
Open http://localhost:3000. The **Sample workspace** runs the real engine on synthetic Orion, Atlas and Nimbus records. It never calls Jira, never opens a ticket and keeps edits in memory.

## Commands
| Command | What it does |
| --- | --- |
| `npm test` | Domain, rules, held-out, connector/resolver (fake site) and UI tests |
| `npm run lint` / `npm run typecheck` | ESLint and strict TypeScript |
| `npm run ui:build` | Builds the Custom UI to `static/dateline/dist` |
| `npm run forge:lint` | `forge lint` (needs `forge login`) |
| `npm run verify` | All of the above |

## Layout
- `src/domain` pure TypeScript engine (dates, extraction, eight rules, preview, reconcile, graph). No I/O.
- `src/connectors` Jira REST v3 and Confluence REST readers, ADF to text, retry rules.
- `src/resolvers`, `src/storage`, `src/auth` Forge backend. Reads and writes as the signed-in user.
- `static/dateline` Custom UI (React, strict TypeScript, Forge bridge loaded only inside Forge).
- `demo` copyable records and expected results. `submission` judge package. `video` production package. `planner` and `docs` evidence.

## Deploy (owner steps, need an Atlassian account)
See [submission/setup.md](submission/setup.md): `forge login`, `forge register`, `npm run ui:build`, `forge lint`, `forge deploy -e production`, `forge install`, then Developer Console, Distribution, Sharing.

## How detection works, and where it stops
Detection is deterministic and model-off. It reads plain English sentences, labeled lines and table rows, normalizes dates with an explicit locale and compares only claims that share release, region, cohort and milestone. It does not understand arbitrary prose, negation beyond common phrasings, or non-English text. A sentence it cannot parse is not compared, and nothing unread is described as aligned. The held-out evaluation in [docs/eval-results.md](docs/eval-results.md) is small and synthetic.

## Known limitations
- Rovo agent, Jira issue panel and Confluence contextual entry point are not built.
- Live paths were verified against a faked Atlassian site in tests, not yet against a real site (needs owner login).
- Multi-app compatibility (Jira required, Confluence optional) is declared per the compatibility documentation but unproven until deployed.
- Atlas and Nimbus run in the sample workspace only. Live setup supports any initiative the user configures.
