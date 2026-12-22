# Codegeist 2026 rules check

Checked 2026-12-20 16:55 IST (local clock) against https://codegeist2026.devpost.com/rules (read signed out in the built-in browser; the page header shows "Deadline: Dec 23, 2026 @ 1:30am GMT+5:30").

## Dates (rules section 1)
- Submission period: 27 Oct 2026 09:00 PT to **22 Dec 2026 12:00 PT** (= 20:00 UTC = 23 Dec 01:30 IST). No difference from the brief.
- Judging: 5 Jan 2027 13:00 PT to 3 Feb 2027 17:00 PT. Winners on or around 15 Feb 2027.
- Our internal target: tested submission by 22 Dec 20:00 IST.
- After the period ends, no edits to the submission (section 5), except sponsor-permitted removal of infringing or private material.

## Requirement table

| Requirement | Source | Evidence path | Owner | Status | Outstanding action |
| --- | --- | --- | --- | --- | --- |
| Devpost registration ("Join hackathon") | Rules s4 step 1 | Devpost account | Owner | pending | Owner confirms registration |
| Atlassian Cloud developer account and Forge access | Rules s4 | `forge whoami` | Owner | pending | Owner runs `forge login` (needs an Atlassian API token, which Claude must not enter) |
| Personal eligibility: age of majority, residency, no Sponsor/Administrator/Judge affiliation, household, conflict | Rules s3 | None | Owner | pending | Owner attests personally. Not certified by us |
| One authorized Representative for a team | Rules s3, s4 | Devpost team page | Owner | pending | Owner names the Representative |
| Forge app with manifest and at least one module, integrating Jira, Confluence, Teamwork Graph or Rovo | Rules s4 Project Requirements | `manifest.yml`, `forge lint` | Build | pending | Lint after login |
| New project or rebuilt on Forge after 27 Oct 2026 | Rules s4 New and Existing | `docs/provenance.md`, git history | Build | pending | Repo had no history at start (2026-12-20). Documented |
| Original, solely owned work. Open source complies with licenses and is built upon | Rules s4, s7 | `submission/credits.md` | Build | pending | Inventory finished at release |
| No Sponsor/Administrator funding or preferential support | Rules s4 Financial or Preferential Support | None | Owner | pending | Owner attests |
| Install link for judges (Forge "Sharing") | Rules s4 Submission Requirements | Developer Console | Owner | pending | Owner deploys to production and copies link |
| Detailed setup instructions for judges | Rules s4 | `submission/JUDGE_QUICKSTART.md`, `submission/setup.md` | Build | pending | Verify on clean site |
| Demo video under 5 minutes, public YouTube, no third-party marks or unlicensed music, shows the app on its device | Rules s4 | `video/` | Build + Owner | pending | Capture, edit, upload (owner) |
| English text description, technology explanation, category and bonus selection | Rules s4 | `submission/devpost.md` | Build | pending | Paste into Devpost |
| Category: Apps for Business Teams | Rules s4 Categories | `submission/devpost.md` | Owner | pending | Select on form |
| Bonus: Best Agents (rovo:agent) | Rules s4 Bonus Prizes | Not implemented yet | Build | not applicable until built | Select only if working and filmed |
| Bonus: Atlassian MCP, Teamwork Graph, Marketplace | Rules s4 | None | n/a | not applicable | Leave unselected |
| Max one Grand and one Bonus prize per submission | Rules s8 | n/a | n/a | informational | None |
| Judging: Stage 1 pass/fail on theme and required APIs; Stage 2 five equal criteria | Rules s6 | `submission/judging-matrix.md` | Build | pending | Fill with evidence |

Official criteria wording differs slightly from the brief table: "Does the app feel like a genuine, working, non-trivial implementation ... not just a shallow wrapper or a single hardcoded demo path?" This is why the second scenario (Atlas) and a user-editable run matter.

## Differences from the brief
None found in dates or conditions. The rules require a video "less than five minutes", "publicly visible on YouTube". The brief's 3:35 to 3:50 target stays.
Forge compatibility doc (checked 2026-12-20): multi-app compatibility apps with a required app can only be listed on Marketplace as paid apps. We are not listing, so no effect.
