# Release checklist (maintained)

Cutoff: 22 Dec 2026 12:00 PT (23 Dec 01:30 IST). Internal target: 22 Dec 20:00 IST.
Legend: done = verified by a command or inspection; open = not done; owner = only the owner can do it.

## Build

| Item | Status | Evidence |
| --- | --- | --- |
| Domain engine, 8 rules, preview, reconcile | done | tests |
| Forge backend with admin gating, idempotency | done (fake site) | `tests/resolvers.test.ts` |
| Custom UI sample and live modes | done (sample checked in browser) | `tests/ui.test.tsx` |
| Manifest icon reference removed | done | `manifest.yml` |
| `forge lint` | owner (needs `forge login`) | |
| Replace placeholder app id via `forge register` | owner | |
| Screenshots in repo | open | |
| Narrow-width, 200% zoom, light theme, keyboard check | open | |

## Real-site verification (none done)

| Item | Status |
| --- | --- |
| Deploy and install on a clean site | owner |
| Real Jira reads and Confluence reads | owner |
| Follow-up creation on a real project | owner |
| Cross-user permission check with two accounts | owner |
| Deep link in follow-up text (`extension.url`) | owner |
| Install link tested from a second account | owner |

## Submission

| Item | Status |
| --- | --- |
| Personal eligibility attestations | owner |
| Devpost registration and submission | owner |
| Naming conflict check for "Dateline" | owner |
| Sponsor-support attestation | owner |
| Record demo video (under 5 min) | owner; scripts in `video/` |
| Upload to public YouTube | owner |
| Paste install link and video URL into `submission/devpost.md` | owner |
| Bonus prize | none selected |

## Docs

| Item | Status |
| --- | --- |
| planner/, docs/, demo/, submission/, video/ | written (see `docs/verification.md` for run results) |
