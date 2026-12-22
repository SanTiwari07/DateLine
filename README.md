<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.svg">
    <img src="docs/readme/banner-light.svg" width="100%" alt="Dateline: can we send the announcement today? Marketing and Sales promise 15 January, Operations plans 22 January. Moving the baseline makes the dates agree, but the verdict stays on hold because Legal sign-off is pending.">
  </picture>
</p>

<p align="center">
  <b>The pre-send check for launch announcements.</b><br>
  A Forge app that compares what each team wrote in Jira and Confluence,<br>
  shows where the dates and approvals disagree, and quotes the exact words behind every finding.
</p>

<p align="center">
  <img alt="Built on Atlassian Forge" src="https://img.shields.io/badge/built_on-Atlassian_Forge-2457e6?style=flat-square">
  <img alt="Codegeist 2026, Apps for Business Teams" src="https://img.shields.io/badge/Codegeist_2026-Apps_for_Business_Teams-6d4df2?style=flat-square">
  <img alt="78 tests passing" src="https://img.shields.io/badge/tests-78_passing-0d8a4f?style=flat-square">
  <img alt="No AI model calls" src="https://img.shields.io/badge/detection-rules,_no_model-0f1b33?style=flat-square">
</p>

<p align="center">
  <a href="#would-you-press-send"><b>Take the 30-second challenge</b></a> &nbsp;·&nbsp;
  <a href="https://developer.atlassian.com/console/install/8c48f3aa-f131-4d72-999d-cf7880bc4f35?signature=AYABeMRauRQVyDiTFFffolInnZYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbLb5dlVjDY8onxd441Yj1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGZRigUoTBvDCUbptQIBEIA7oDvmEZyP15pYuNd1MiMB0X04C%2BaXN4wq%2BpkVlkiLTcX2OA5tUoQ2zjAzKq6r7JFqEDiyhWg%2FdeLleswAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGkfvuMFneQRM0sXymrFWHoAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM9LvZ8Hw4%2B6Gx0dyVAgEQgDuLQglQ6d%2F%2BCqDoJUVDFGlhwP9VNLj8XFxp%2BJGrgfWMyYIqFYXo6yZK1dPhjZiBT6nGvlujkN6JVW8GWgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUHBlOtwXCmWtVi9OLwYBiMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAykMVXWKRFqmLhGEP8CARCAO%2Bu7pFpplw1Fp%2BVKCrdlx%2FzS77QxiqMVtDEoLzu%2BAQIubqr3TsVXVqnBkiDipkC6W4NOzI0ENZiiSUmrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGrCW%2BNsNX5RZqQvKHQsPDD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL3qJTJCtezWGzSaD8DSOkUGGkCaxQzB7SDh1vQlQrnP9He5QkzJ5ijFSleq9WNtbjgwaedIQ8WnxySw9j59eyWDuY%3D&product=jira&product=confluence"><b>Install on Jira</b></a> &nbsp;·&nbsp;
  <a href="#run-it-in-two-minutes"><b>Run it</b></a> &nbsp;·&nbsp;
  <a href="video/dateline-demo.mp4"><b>Watch the demo (2:49)</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works"><b>How it works</b></a> &nbsp;·&nbsp;
  <a href="#for-codegeist-judges"><b>For judges</b></a>
</p>

---

## Would you press send?

It is launch day for **Orion Plus** in India. The announcement is written and the button is in front of you. Here is what your colleagues have on record:

| Record | Team | What it says |
| :-- | :-- | :-- |
| `OPS-12` | Operations | Orion Plus will be available in India on 22 January 2027. |
| Campaign brief | Marketing | Orion Plus launches in India on 15 January 2027. Campaign marked ready to send. |
| `SALES-7` | Sales | Tell customers in India that Orion Plus launches on 15 January 2027. |
| `LEGAL-3` | Legal | Legal sign-off is required before the India announcement. Decision pending. |
| `SUP-4` | Support | Support training is on 12 January 2027. |
| Archived plan | Programme office | Orion Plus launches on 8 January 2027. |

**Pick an answer:**

<details>
<summary><b>A.</b> &nbsp;Send it. Marketing says it is ready.</summary>
<br>

You just promised customers a date **7 days before** Operations plans to deliver, without Legal sign-off. "Ready to send" was true for the campaign and false for the launch.

</details>

<details>
<summary><b>B.</b> &nbsp;Hold. There are four different dates in there.</summary>
<br>

Right call, but only one of those disagreements is real. 12 January is a training date and 8 January comes from a superseded plan. Dateline leaves both out **and tells you why**, so nobody chases them.

</details>

<details>
<summary><b>C.</b> &nbsp;Move the launch to 15 January, then send.</summary>
<br>

Now the dates agree, and you still cannot send. Legal is pending, and changing a date never approves anything. Dateline tracks dates and approvals separately for this reason.

</details>

<details>
<summary><b>D.</b> &nbsp;Hold for two things: one date conflict and one missing approval.</summary>
<br>

**That is Dateline's answer too.** Marketing and Sales are 7 days ahead of the Operations baseline, and Legal sign-off is pending. Two open findings, two dates ignored with reasons.

</details>

Nobody in that table lied. The records drifted, and one person was left to notice. Dateline does the noticing.

## See it work

<p align="center">
  <a href="video/dateline-demo.mp4">
    <img src="docs/readme/demo.gif" width="100%" alt="Screen recording: Dateline shows a hold verdict, compares each promise with its source text, tries 15 January in the what-if lab, then verifies the finding after a recheck.">
  </a>
</p>
<p align="center"><sub>Recorded in the Sample workspace: real engine, synthetic records, simulated Jira task. <a href="video/dateline-demo.mp4">Full video with narration</a> · <a href="video/captions.srt">captions</a></sub></p>

**The same launch on a real Jira Cloud site:**

<p align="center">
  <img src="docs/readme/live-jira.gif" width="100%" alt="Eight stills from Dateline in Jira Cloud. The verdict is hold. Create task makes issue ORN-7, and the finding stays open. The delivery record is changed to 15 January and the finding is verified by a recheck. Legal is changed to approved and all configured checks pass.">
</p>
<p align="center"><sub>Stills from the live run on 22 December 2026, with waiting time cut. The Jira site, issues and results are real. The company and launch are fictional.</sub></p>

| | Step | What you get |
| :-: | :-- | :-- |
| **1** | **Find** | Eight rules compare dates, approvals, owners, requirements, scope, dependencies and decisions across the records you choose. |
| **2** | **Prove** | Each claim sits beside the exact words it came from. **Why flagged?** also lists what was left out, and why. |
| **3** | **Preview** | Move the baseline in memory and see who would then agree. Nothing is written. |
| **4** | **Act** | Review, then create one Jira follow-up. Click twice and you still get one issue. |
| **5** | **Verify** | A finding closes only after Dateline rereads the sources and the disagreement is gone. There is no "mark as fixed" button. |

## Run it in two minutes

You need Node 22 or newer. You do not need an Atlassian account.

```bash
git clone https://github.com/Shambhavi500/Dateline.git
cd Dateline
npm install
npm run ui:dev -- --port 3000
```

Open **<http://localhost:3000>**. The **Sample workspace** runs the same detection engine as the Forge backend, in your browser, on made-up records. It never contacts Jira.

**Choose a mission:**

<details open>
<summary><b>Mission 1: clear Orion for launch</b> &nbsp;(2 minutes, the full loop)</summary>
<br>

1. On **Overview**, read the verdict and select **Review date conflict**.
2. Open **Why flagged?** and find the two dates it ignored.
3. Go to **What-if lab** and select **Open preview** on 15 Jan. Both promises agree. Legal stays pending.
4. Select **Draft follow-up**, read exactly what would be written, then **Simulate task**.
5. In **Settings**, select **Edit text** on the Operations record, change its date to 15 January 2027, then **Save and check again**. The date finding turns **Verified**.
6. Change the Legal record to `Decision: approved.` and check again. Every configured check passes, and Dateline reminds you that this is not a launch approval.

</details>

<details>
<summary><b>Mission 2: try to break it</b> &nbsp;(1 minute)</summary>
<br>

Finish mission 1, then change the Sales record to 18 January 2027 and check again. The closed finding **reopens**, and its history keeps the earlier verification.

</details>

<details>
<summary><b>Mission 3: check it is not hard-coded</b> &nbsp;(1 minute)</summary>
<br>

Press <kbd>Ctrl</kbd> <kbd>K</kbd> and type `atlas`. It is a different problem on the same engine: one record requires partner certification, another waives it, and two teams both own onboarding.

Then open **Nimbus**, where the same launch is written as `03/09/2027`, `2027-03-09` and `March 16, 2027`. Can you spot which team is wrong before Dateline does?

</details>

**Or jump straight to a screen** while the dev server is running: [Overview](http://localhost:3000/#/overview) · [Findings](http://localhost:3000/#/findings) · [Timeline](http://localhost:3000/#/timeline) · [What-if lab](http://localhost:3000/#/lab) · [Sources](http://localhost:3000/#/sources) · [Report](http://localhost:3000/#/report)

## Look around

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/screenshots/lab.png"><img src="docs/readme/lab.png" alt="What-if lab: 15 January makes 2 of 2 promises agree, 22 January makes 0 of 2 agree"></a>
<b>What-if lab.</b> Tries every date on the table and counts who would agree.
</td>
<td width="50%" valign="top">
<a href="docs/screenshots/timeline.png"><img src="docs/readme/timeline.png" alt="Timeline of launch dates, with ignored dates shown as hollow markers"></a>
<b>Timeline.</b> Every date on one line. Hollow markers were ignored on purpose.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/screenshots/preview.png"><img src="docs/readme/preview.png" alt="Impact preview mapping a baseline date to the promises that depend on it"></a>
<b>Impact preview.</b> What a change would fix, and what would still block.
</td>
<td width="50%" valign="top">
<a href="docs/screenshots/sources.png"><img src="docs/readme/sources.png" alt="Sources screen with extracted statements highlighted in each record"></a>
<b>Sources.</b> Every record read, with the extracted words highlighted.
</td>
</tr>
</table>

<details>
<summary><b>More screens and keyboard shortcuts</b></summary>
<br>

<a href="docs/screenshots/report.png"><img src="docs/readme/report.png" width="70%" alt="Pre-send brief that can be printed or exported"></a>

**Report** is a pre-send brief you can print, copy as Markdown or download, with findings as CSV. There are also screens for Findings, Decisions, Activity, Settings and Help.

| Keys | Action |
| :-- | :-- |
| <kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>Cmd</kbd> <kbd>K</kbd> | Search and jump anywhere |
| <kbd>g</kbd> then <kbd>o</kbd> <kbd>f</kbd> <kbd>t</kbd> <kbd>l</kbd> | Overview, Findings, Timeline, What-if lab |
| <kbd>g</kbd> then <kbd>s</kbd> <kbd>d</kbd> <kbd>a</kbd> <kbd>r</kbd> | Sources, Decisions, Activity, Report |
| <kbd>?</kbd> | Help |

</details>

## How it works

```mermaid
flowchart LR
    J["Jira issues"] --> R
    C["Confluence pages<br/>(optional)"] --> R
    R["Read as the<br/>signed-in user"] --> X["Extract claims,<br/>keep the exact words"]
    X --> E{"Eight<br/>rules"}
    E --> F["Findings<br/>with evidence"]
    F --> P["What-if preview<br/>in memory"]
    F --> T["One Jira follow-up<br/>after your click"]
    T --> V["Reread sources"]
    P -. "same engine" .-> E
    V --> E

    classDef src fill:#eef3ff,stroke:#2457e6,color:#0f1b33
    classDef core fill:#2457e6,stroke:#2457e6,color:#ffffff
    classDef out fill:#e9faf1,stroke:#0d8a4f,color:#0f1b33
    class J,C src
    class R,X,E core
    class F,P,T,V out
```

Four choices shape everything else:

- **Rules instead of a model.** The same records always give the same findings, and each one can be checked in seconds. The cost is a narrower grasp of free-form prose.
- **It sees only what you can see.** Reads run as the signed-in user. If you cannot open a source, the check is marked incomplete and the source is never named.
- **It says less when unsure.** Ambiguous dates and unreadable records show up as gaps, not as passes.
- **It never approves a launch.** When everything passes, it reports what was compared and when. The decision stays with a person.

<details>
<summary><b>The eight rules, and what each one deliberately ignores</b></summary>
<br>

A rule only compares claims about the same release, region, cohort and milestone.

| Rule | Flags | Ignores |
| :-- | :-- | :-- |
| **Date** | Customer commitments that differ from the chosen baseline | Other milestones, other regions, superseded plans |
| **Readiness** | A gate that is pending or rejected | Approved gates |
| **Approval** | A record that says "approved" while the gate record disagrees | Gates that really are approved |
| **Ownership** | Two records naming different accountable owners for one job | Contributors, co-owners, other workstreams |
| **Requirement** | An obligation required in one record and waived in another | Other cohorts, authorized exceptions |
| **Scope** | A promised capability that another record defers | Capabilities not explicitly deferred |
| **Dependency** | A prerequisite claimed as available when its own record says otherwise | Prerequisites shown as available |
| **Decision** | Two incompatible active decisions on one question | Decisions explicitly replaced by a later one |

A date such as `03/09/2027` is read using the locale set for that initiative, and the interpretation is shown. If it still cannot be decided, a person is asked to review it.

</details>

<details>
<summary><b>Why clicking twice cannot create two Jira issues</b></summary>
<br>

```mermaid
sequenceDiagram
    actor You
    participant D as Dateline
    participant S as Forge storage
    participant J as Jira
    You->>D: Draft follow-up
    D-->>You: Exact text for review
    You->>D: Create
    D->>S: Save intent, fail if it already exists
    D->>J: Create issue once, no automatic retry
    alt Jira answers
        J-->>D: Issue key
        D-->>You: Link to the follow-up
    else The answer is lost
        D->>J: Search for the dateline label
        J-->>D: Found, or not found
        D-->>You: Recovered result, or a safe choice
    end
```

A second click, or a second person, is stopped by the saved intent. If the first attempt already finished, they get its result. Each issue carries a `dateline-<12 hex>` label so a later check can find it.

</details>

<details>
<summary><b>The Forge backend, resolver by resolver</b></summary>
<br>

| Resolver | Purpose |
| :-- | :-- |
| `bootstrap` | Load configuration and the current user's permissions |
| `searchIssues`, `searchPages` | Find Jira issues and Confluence pages to add as sources |
| `saveInitiative`, `deleteInitiative` | Manage initiatives. Jira administrator only, checked on the server every time |
| `check` | Read sources, run the rules, compare with stored state |
| `preview` | Run the same engine with in-memory overrides. Never writes |
| `listProjects`, `assignable` | Offer only the projects and people the user can choose |
| `prepareFollowUp` | Build the follow-up text for review |
| `createFollowUp`, `reconcileFollowUp` | Create the one issue, and resolve a lost response |
| `dismissFinding`, `reopenFinding` | Set a finding aside or bring it back |

Failures return a plain, safe message with a trace id. Record contents are kept out of the logs.

</details>

<details>
<summary><b>Vocabulary</b></summary>
<br>

| Term | Meaning |
| :-- | :-- |
| **Initiative** | One launch to check, with its region, milestone, sources and approval gates |
| **Baseline** | The planning date that promises are compared against |
| **Commitment** | A date promised to customers |
| **Gate** | An approval that must happen before sending |
| **Claim** | One statement taken from a source, with its exact words and position |
| **Finding** | A disagreement or missing approval, with the claims behind it |

</details>

## For Codegeist judges

**Category: Apps for Business Teams.** Start with the [two-minute quickstart](submission/JUDGE_QUICKSTART.md), or use this map from each criterion to the evidence.

| Criterion | Where to look |
| :-- | :-- |
| **Technological implementation** | [Domain engine](src/domain), [Forge resolvers](src/resolvers/index.ts) and [their tests](tests/resolvers.test.ts), covering permission loss, double submits and lost responses |
| **Design** | Mission 1 above goes from first verdict to verified finding without leaving the app |
| **Potential impact** | For the person who sends the announcement: which promises to correct, and which approval is missing |
| **Innovation** | A what-if preview that keeps approvals independent of dates, and closure only by rereading sources. [Compared with existing tools](planner/competitive-analysis.md) |
| **Presentation** | [Demo video, Sample workspace only](video/dateline-demo.mp4), the [script](video/planning/VIDEO_SCRIPT.md) and [storyboard](video/planning/STORYBOARD.md) of the new 3:17 video with live Jira footage, and the [submission text](submission/devpost.md) |

> [!IMPORTANT]
> **What is proven, and what is not.** The engine, UI and resolvers pass 78 automated tests. On 22 December 2026 the full Orion story also ran on a **real Jira Cloud site**: five real issues, a HOLD verdict, one issue created from a double click, and the conflict verified only after the source changed. The run was repeated for the new demo video, this time editing the issues in Jira's own editor. Confluence pages and two-account permissions have been tested against a faked site only. The full record is in [`docs/verification.md`](docs/verification.md).

**Install it:** [open the installation link](https://developer.atlassian.com/console/install/8c48f3aa-f131-4d72-999d-cf7880bc4f35?signature=AYABeMRauRQVyDiTFFffolInnZYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbLb5dlVjDY8onxd441Yj1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGZRigUoTBvDCUbptQIBEIA7oDvmEZyP15pYuNd1MiMB0X04C%2BaXN4wq%2BpkVlkiLTcX2OA5tUoQ2zjAzKq6r7JFqEDiyhWg%2FdeLleswAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGkfvuMFneQRM0sXymrFWHoAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM9LvZ8Hw4%2B6Gx0dyVAgEQgDuLQglQ6d%2F%2BCqDoJUVDFGlhwP9VNLj8XFxp%2BJGrgfWMyYIqFYXo6yZK1dPhjZiBT6nGvlujkN6JVW8GWgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUHBlOtwXCmWtVi9OLwYBiMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAykMVXWKRFqmLhGEP8CARCAO%2Bu7pFpplw1Fp%2BVKCrdlx%2FzS77QxiqMVtDEoLzu%2BAQIubqr3TsVXVqnBkiDipkC6W4NOzI0ENZiiSUmrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGrCW%2BNsNX5RZqQvKHQsPDD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL3qJTJCtezWGzSaD8DSOkUGGkCaxQzB7SDh1vQlQrnP9He5QkzJ5ijFSleq9WNtbjgwaedIQ8WnxySw9j59eyWDuY%3D&product=jira&product=confluence), choose **Get app**, and pick a Jira site you administer.

<p align="center">
  <img src="docs/readme/live-jira.png" width="720" alt="Dateline inside a real Jira Cloud site, in Live Jira mode. The verdict is hold: two customer promises differ from the baseline date and Legal sign-off is pending.">
</p>
<p align="center"><sub>Dateline reading real issues on a Jira Cloud test site. The launch itself is fictional.</sub></p>

## Build, test, deploy

| Command | What it does |
| :-- | :-- |
| `npm run ui:dev` | Start the UI with the Sample workspace |
| `npm test` | Run all 78 tests |
| `npm run lint` and `npm run typecheck` | ESLint with zero warnings allowed, strict TypeScript |
| `npm run ui:build` | Build the Custom UI that Forge serves |
| `npm run verify` | All of the above checks, plus `forge lint` (needs `forge login`) |

<details>
<summary><b>Deploy to your own Atlassian site</b></summary>
<br>

```bash
npm install -g @forge/cli
forge login
forge register            # copy the new app id into manifest.yml
npm run ui:build          # must run before deploy
forge lint
forge deploy --environment production
forge install --product jira --site <your-site>.atlassian.net --environment production
```

Confluence is optional. To compare its pages too, run the install again with `--product confluence`. For a link others can install from, open the app in the Developer Console, then **Distribution**, then **Sharing**.

[`submission/setup.md`](submission/setup.md) covers CLI versions, first run and troubleshooting. [`demo/`](demo/README.md) has records you can copy into Jira.

**Scopes:** `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`, `search:confluence`, `read:page:confluence`, `read:confluence-content.summary`

</details>

<details>
<summary><b>Project layout</b></summary>
<br>

```text
manifest.yml          Forge app: a Jira global page with Custom UI
src/
  domain/             Pure engine: dates, extraction, rules, preview, reconcile
  connectors/         Jira and Confluence readers
  resolvers/          Forge backend functions
  storage/  auth/     Forge storage and user-scoped access
  contract.ts         Types shared by backend and UI
static/dateline/      React 19 Custom UI, including the Sample workspace
tests/                Rules, held-out cases, resolvers and UI
demo/                 Records to copy into a real site
docs/  planner/       Verification, privacy, design and competitive analysis
submission/  video/   Judge package and demo video sources
```

To add a rule, define its extraction in `src/domain/extract.ts` and its logic in `src/domain/engine.ts`, then add positive, negative and ambiguous cases in `tests/rules.test.ts`.

</details>

## Questions

<details>
<summary><b>Does it use AI?</b></summary>
<br>

Not for detection. No model is called and records are not sent to any external service. The project was built with AI assistance, as described in [`docs/provenance.md`](docs/provenance.md).

</details>

<details>
<summary><b>Will it change my Jira or Confluence data?</b></summary>
<br>

Only if you review a follow-up and choose to create it. That one Jira issue is the only write. Dateline stores its own settings, findings and history in Forge storage. See [`docs/privacy.md`](docs/privacy.md).

</details>

<details>
<summary><b>What can it not do yet?</b></summary>
<br>

- It reads plain English sentences, labelled lines and table rows. It will miss loose phrasing and does not read other languages.
- The [20-case evaluation](docs/eval-results.md) is small and synthetic. Treat it as a regression check, not an accuracy claim.
- There is no Rovo agent, Jira issue panel or Confluence entry point.

**Next:** test Confluence pages and two-person permissions on a real site, widen the phrasing it understands, then add a Jira issue panel and a read-only Rovo briefing.

</details>

---

<p align="center">
  Built for Atlassian Codegeist 2026 by<br>
  <a href="https://github.com/SanTiwari07"><b>Sanskar Tiwari</b></a> and <a href="https://github.com/Shambhavi500"><b>Shambhavi Patil</b></a><br><br>
  <sub>Orion, Atlas and Nimbus are fictional, and so is every record shown here. <a href="submission/credits.md">Credits and licences</a></sub>
</p>
