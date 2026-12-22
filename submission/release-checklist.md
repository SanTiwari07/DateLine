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
| `forge lint` | done | no issues, 22 Dec 2026 |
| Replace placeholder app id via `forge register` | done | `manifest.yml` |
| Screenshots in repo | done | `docs/images/screens/` |
| Narrow-width, 200% zoom, light theme, keyboard check | open | |

## Real-site verification (22 Dec 2026)

| Item | Status |
| --- | --- |
| Deploy and install on a clean site | done |
| Real Jira reads | done |
| Real Confluence reads | open |
| Follow-up creation on a real project | done |
| Cross-user permission check with two accounts | owner |
| Link to Dateline in follow-up text | done |
| Install link tested from a second account | owner |

## Submission

| Item | Status |
| --- | --- |
| Personal eligibility attestations | owner |
| Devpost registration and submission | owner |
| Naming conflict check for "Dateline" | owner |
| Sponsor-support attestation | owner |
| Record demo video (under 5 min) | done, 3:17; see `video/README.md` |
| Upload to public YouTube | done, https://youtu.be/VDt0gFGrDPU |
| Paste video URL into `submission/devpost.md` (install link is in) | done |
| Bonus prize | none selected |

## Docs

| Item | Status |
| --- | --- |
| docs/, demo/, submission/, video/ | written (see `docs/verification.md` for run results) |
