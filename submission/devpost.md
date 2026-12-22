# Devpost submission text (draft for the owner to paste)

Placeholders in angle brackets are owner actions. The video URL is the only one left to fill in.

**Project name:** Dateline (check for a naming conflict before submitting; owner action)
**Category:** Apps for Business Teams
**Bonus prize:** None selected. Dateline has no Rovo agent, MCP server, Teamwork Graph integration or Marketplace listing, so none is claimed.

## Tagline

Can we send the announcement today? Dateline shows where launch promises disagree, previews the fix, and rechecks the real sources.

## What it does

A launch manager has a decision to make: the customer announcement goes out today. Marketing and Sales say 15 January, Operations says 22 January, and Legal has not signed off. Those statements live in different Jira issues and Confluence pages.

Dateline reads the sources a person selects, extracts date and approval statements with the exact source text, and groups the disagreements into findings. For each finding it shows who disagrees, why it was flagged, and what was deliberately ignored (a different region, a different cohort, an archived plan, a different milestone such as training).

Before anything changes, the manager can **preview** a corrected date. Dateline recomputes in memory and says which teams would agree and which approvals still block. Nothing is written.

When ready, one click creates **one** Jira follow-up for the finding. It is created once even if clicked twice. A finding is marked **Verified** only after Dateline re-reads the real sources and the disagreement is gone. If a later edit reintroduces it, the finding reopens and the history is kept.

## What's in the app

Overview with a plain verdict and an auto-built pre-send checklist; a Findings table with state filters; per-finding Compare, Impact map and History; a Timeline of every launch date (including ignored ones); a What-if lab that counts who would agree for each candidate baseline; a Sources view with highlighted statements; an Activity feed; a printable Report with Markdown and CSV export; a Ctrl K command palette and keyboard shortcuts; a Sample workspace with three scenarios so anyone can try it without a Jira site.

## How it uses Atlassian

- **Jira:** reads issues (summary and description) as the viewing user, and creates one follow-up issue with a reconciling label.
- **Confluence (optional, same site):** reads selected pages as the viewing user.
- **Forge:** `jira:globalPage` with Custom UI (React), Forge resolvers, Forge storage (KVS) for configuration, findings history and idempotency tokens. Scopes are listed in `manifest.yml`.

## How it is built

- A deterministic TypeScript engine with no I/O: eight rules (date, readiness, approval, ownership, requirement, scope, dependency, decision). It runs identically in the browser sample mode and in the Forge backend.
- No language model is used for detection or comparison. Behavior is reproducible and every claim carries its source span.
- Permissions: all reads run as the viewing user. A source the user cannot read is dropped, coverage is shown as incomplete, and the source is never named.
- Safety: preview never writes. The only write is one guarded Jira create, with an idempotency claim, intent-first persistence and no automatic retry.

## Challenges

Telling a real disagreement from a lookalike: a due date is not a launch date, a pilot cohort is not the general audience, and an archived plan should not count. Those exclusions are shown to the user rather than hidden.

## Testing and evidence

Automated: unit and rule tests, a 20-case held-out set (`docs/eval-results.md`), UI tests, and resolver tests against a faked Atlassian site, including permission loss, double submit and uncertain write recovery (78 tests in total).

On a real Jira Cloud site: the app is deployed to production and installed. With five Jira issues it returned a hold verdict with two findings, created exactly one issue from a double click, marked the date conflict verified only after the source issue was edited, passed every check once Legal approval was recorded, and reopened the conflict when the old date came back. Confluence reading and two-account permission checks have not been run on a real site. Exact counts and what was and was not run on a real site are in `docs/verification.md`.

## What's next

Broader phrasing and language coverage, more source types, an optional read-only Rovo briefing once it can be tested on a tenant.

## Judging links (owner fills in)

- Install link: https://developer.atlassian.com/console/install/8c48f3aa-f131-4d72-999d-cf7880bc4f35?signature=AYABeMRauRQVyDiTFFffolInnZYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbLb5dlVjDY8onxd441Yj1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGZRigUoTBvDCUbptQIBEIA7oDvmEZyP15pYuNd1MiMB0X04C%2BaXN4wq%2BpkVlkiLTcX2OA5tUoQ2zjAzKq6r7JFqEDiyhWg%2FdeLleswAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGkfvuMFneQRM0sXymrFWHoAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM9LvZ8Hw4%2B6Gx0dyVAgEQgDuLQglQ6d%2F%2BCqDoJUVDFGlhwP9VNLj8XFxp%2BJGrgfWMyYIqFYXo6yZK1dPhjZiBT6nGvlujkN6JVW8GWgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUHBlOtwXCmWtVi9OLwYBiMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAykMVXWKRFqmLhGEP8CARCAO%2Bu7pFpplw1Fp%2BVKCrdlx%2FzS77QxiqMVtDEoLzu%2BAQIubqr3TsVXVqnBkiDipkC6W4NOzI0ENZiiSUmrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGrCW%2BNsNX5RZqQvKHQsPDD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL3qJTJCtezWGzSaD8DSOkUGGkCaxQzB7SDh1vQlQrnP9He5QkzJ5ijFSleq9WNtbjgwaedIQ8WnxySw9j59eyWDuY%3D&product=jira&product=confluence
- Demo video: `<OWNER: public YouTube URL, under 5 minutes>`. File to upload: `Dateline_Codegeist_2026_Final.mp4` (3:17) with the captions, thumbnail and description in `video/final/`. Narration and other credits are in `video/planning/ASSET_CREDITS.md`
- Repository: https://github.com/Shambhavi500/Dateline
- Judge quickstart: `submission/JUDGE_QUICKSTART.md`

## Accuracy notes for the owner

- Do not describe Dateline as the first or only tool of its kind. Competitors (Content Coherence, Winnow, PolicyTruth) cover conflicts, quotations and review tasks; see `planner/competitive-analysis.md` for what was and was not documented.
- Do not state a percentage accuracy.
- Eligibility, residency, age and affiliation attestations are yours alone.
