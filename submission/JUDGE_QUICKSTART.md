# Judge quickstart: Dateline (about 2 minutes)

**Question it answers:** "Can we send the Orion announcement today?" Dateline finds where customer-facing dates and approvals disagree across Jira and Confluence, shows what a correction would change without writing anything, creates one guarded Jira follow-up, and marks it verified only after re-reading the real sources.

**[Install Dateline](https://developer.atlassian.com/console/install/8c48f3aa-f131-4d72-999d-cf7880bc4f35?signature=AYABeMRauRQVyDiTFFffolInnZYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbLb5dlVjDY8onxd441Yj1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGZRigUoTBvDCUbptQIBEIA7oDvmEZyP15pYuNd1MiMB0X04C%2BaXN4wq%2BpkVlkiLTcX2OA5tUoQ2zjAzKq6r7JFqEDiyhWg%2FdeLleswAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGkfvuMFneQRM0sXymrFWHoAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM9LvZ8Hw4%2B6Gx0dyVAgEQgDuLQglQ6d%2F%2BCqDoJUVDFGlhwP9VNLj8XFxp%2BJGrgfWMyYIqFYXo6yZK1dPhjZiBT6nGvlujkN6JVW8GWgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUHBlOtwXCmWtVi9OLwYBiMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAykMVXWKRFqmLhGEP8CARCAO%2Bu7pFpplw1Fp%2BVKCrdlx%2FzS77QxiqMVtDEoLzu%2BAQIubqr3TsVXVqnBkiDipkC6W4NOzI0ENZiiSUmrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGrCW%2BNsNX5RZqQvKHQsPDD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL3qJTJCtezWGzSaD8DSOkUGGkCaxQzB7SDh1vQlQrnP9He5QkzJ5ijFSleq9WNtbjgwaedIQ8WnxySw9j59eyWDuY%3D&product=jira&product=confluence)** (needs an Atlassian account and a Jira Cloud site you administer; a free site works).

> Fill in before submitting: demo video `<OWNER: paste public YouTube URL>`.

## Path A: no install needed (sample workspace)

The app has a **Sample workspace** switch. It runs the same detection engine on built-in data with no network calls and no Jira writes.

1. Open Dateline. Leave it on **Sample workspace**, scenario **Orion Plus (India)**.
2. **Overview.** Read the banner: customer dates disagree, Legal sign-off pending. Two findings. Support's date and the archived plan are correctly ignored.
3. Open the **date finding**. **Compare** shows each promise beside its exact source text. Select **Why flagged** to see the rule and what was excluded.
4. **Impact.** Preview a corrected baseline of **15 Jan**. Marketing and Sales would agree; Legal stays pending. A strip says "Preview only. No sources changed."
5. **Create follow-up** (sample mode issues a `SAMPLE-n` receipt, no real issue).
6. Open **Settings**, press **Edit text** on the Operations record, change its date to 15 Jan, then **Save and check again**. The date finding becomes **Verified** with before and after values. Edit other records or switch scenario (Atlas, Nimbus) to try different inputs.

## Path B: installed on a Jira site

0. Open the install link above, choose **Get app**, and pick your Jira site. To compare Confluence pages too, repeat for Confluence.
1. Apps, then Dateline. A site admin runs the 4-step setup, or load the demo records from `demo/`.
2. **Check now.** Expect the results in `demo/expected-results.md`.
3. Preview, then **Create follow-up**. A real Jira issue is created once. Pressing twice does not create a second.
4. Fix the source issue, **Check again**.

## Pages worth a look (left sidebar, or press Ctrl K)

| Page | What it shows |
| --- | --- |
| Overview | Verdict, aligned promises, pre-send checklist, recent activity, dates at a glance |
| Timeline | Every launch date on one line, plus the dates it ignored and why |
| What-if lab | For each date on the table: how many promises would agree if it became the baseline (preview only) |
| Sources | Each record with extracted statements highlighted and ignored ones struck through |
| Activity | Every detection, follow-up and verification with before and after |
| Report | Printable pre-send brief; copy Markdown, download .md or findings CSV |

## What to look for

- Every finding quotes exact source text and says why it was or wasn't flagged.
- Preview never writes. The only write is the one follow-up, and it needs a click.
- "All configured checks passed" is not a launch approval. It says what was checked and when.
- A source you cannot read is never named. Coverage is shown as incomplete.

## Honest limits

- Detection is deterministic pattern matching, not a language model. It is tuned for English dates, owners and approvals and will miss other phrasing. Held-out results are in `docs/eval-results.md`.
- The Jira story was run end to end on a real Jira Cloud site. Confluence reading and two-account permissions were tested against a faked site only (`docs/verification.md`).
- No Rovo agent, MCP, or Marketplace listing is claimed.

## Appendix: where to look

| Need | File |
| --- | --- |
| Rules check against the contest | `planner/rules.md` |
| How it works | `planner/architecture.md` |
| Data handling | `docs/privacy.md` |
| What was and wasn't verified | `docs/verification.md` |
| Credits and AI use | `submission/credits.md`, `docs/provenance.md` |
