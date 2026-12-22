<p align="center">
  <img src="docs/images/banner.png" width="100%" alt="Dateline. Can we send the announcement today? Not yet. A January 2027 calendar shows Marketing and Sales on the 15th, Operations on the 22nd, Support training on the 12th, and an archived plan crossed out on the 8th.">
</p>

<div align="center">

[![Codegeist 2026: Apps for Business Teams](https://img.shields.io/badge/Codegeist_2026-Apps_for_Business_Teams-1D4ED8)](https://codegeist2026.devpost.com/)
[![Built on Atlassian Forge](https://img.shields.io/badge/Built_on-Atlassian_Forge-0052CC?logo=atlassian&logoColor=white)](manifest.yml)
[![Works in Jira Cloud](https://img.shields.io/badge/Works_in-Jira_Cloud-0052CC?logo=jira&logoColor=white)](#on-a-real-jira-site)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![React 19](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)](static/dateline/src)
[![78 tests passed](https://img.shields.io/badge/tests-78_passed-15803D?logo=vitest&logoColor=white)](docs/verification.md)
[![Watch the demo on YouTube](https://img.shields.io/badge/Demo-3%3A17-CC0000?logo=youtube&logoColor=white)](https://youtu.be/VDt0gFGrDPU)

[Launch day](#launch-day) · [Screens](#screens) · [On a real Jira site](#on-a-real-jira-site) · [How it decides](#how-it-decides) · [Architecture](#architecture) · [Run it](#run-it) · [For judges](#for-codegeist-judges)

**[Watch the demo (3:17)](https://youtu.be/VDt0gFGrDPU)** · **[Install on Jira][install]**

</div>

Dateline is a Jira app for the last check before a launch announcement goes out. It reads the issues and pages each team keeps, lines up what they say, and shows where they disagree. Built on Atlassian Forge for Codegeist 2026, in the Apps for Business Teams category.

<p align="center">
  <img src="docs/images/live-run.gif" width="100%" alt="Dateline inside Jira Cloud: a hold with two findings, one follow-up issue created, the source date corrected in Jira, the conflict verified, and all configured checks passed.">
  <br><sub>A real run inside Jira Cloud, with the waiting time cut.</sub>
</p>

## Launch day

The Orion Plus announcement is written. Before you press send, you look at what everyone has on record:

| Record | What it says | What Dateline makes of it |
| :-- | :-- | :-- |
| **Operations**<br>delivery record | Orion Plus will be available in India on **22 January 2027**. | The baseline. Every promise is compared with this. |
| **Marketing**<br>campaign brief | Orion Plus launches in India on **15 January 2027**. | A week early. |
| **Sales**<br>playbook | Tell customers in India that Orion Plus launches on **15 January 2027**. | A week early. |
| **Legal**<br>sign-off | Legal sign-off is required before the India announcement. Decision **pending**. | Blocks sending. |
| **Support**<br>readiness | Support training is on 12 January 2027. | Ignored. Training is not the launch. |
| **Programme office**<br>archived plan | Orion Plus launches on 8 January 2027. | Ignored. That plan was replaced. |

Nobody here is wrong about their own work. The records drifted apart, and the person about to email every customer is the one who has to notice.

Dateline's answer is **hold**, for two reasons: the dates conflict, and Legal has not signed. Moving Operations to the 15th would settle the first. It would not settle the second, so the answer would still be hold.

<sub>Orion Plus is fictional. These six records ship with the app as sample data, and <a href="tests/orion.test.ts">the tests</a> assert this exact result.</sub>

## What happens in a check

1. **Read.** Dateline opens the Jira issues and Confluence pages you picked, using your own permissions.
2. **Compare.** Each claim is shown beside the sentence it came from. Anything left out is listed with the reason.
3. **Try a change.** Pick another date and see who would agree. Nothing is saved to Jira or Confluence.
4. **Follow up.** Read the exact text first, then create one Jira issue for the person who can fix the record.
5. **Check again.** A finding closes only when Dateline rereads the sources and the conflict is gone. There is no button to mark it fixed.

## Screens

<p align="center">
  <img src="docs/images/screens/live-overview.webp" width="100%" alt="Dateline inside Jira. The verdict is hold: 0 of 2 promises aligned, 2 open findings, 0 of 1 approvals cleared, 5 of 5 sources read.">
  <br><sub>Dateline running inside Jira Cloud.</sub>
</p>

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/screens/evidence.webp" alt="Operations says 22 January. Marketing and Sales say 15 January. Each date is highlighted in its source sentence."><br><b>Evidence.</b> The baseline and each promise, with the source sentence and a link to open it.</td>
<td width="50%" valign="top"><img src="docs/images/screens/why-flagged.webp" alt="The rule that fired, the values compared, and two excluded dates with reasons"><br><b>Why flagged.</b> The rule that fired, the values it compared, and the dates it left out.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/screens/timeline.webp" alt="Timeline from 22 December to 22 January with ignored dates as hollow markers"><br><b>Timeline.</b> Every date on one line. Hollow markers were ignored on purpose.</td>
<td valign="top"><img src="docs/images/screens/what-if-lab.webp" alt="15 January makes 2 of 2 promises agree. 22 January makes 0 of 2 agree. Legal stays pending in both."><br><b>What-if lab.</b> Each date on the table, and how many promises would match it. Legal stays pending either way.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/screens/impact.webp" alt="Map from the Operations date to the decision and on to Marketing and Sales, with Legal still pending"><br><b>Impact.</b> What depends on the date you are about to change.</td>
<td valign="top"><img src="docs/images/screens/sources.webp" alt="Source records with extracted statements highlighted and ignored ones struck through"><br><b>Sources.</b> Every record as Dateline read it, with the words it used highlighted.</td>
</tr>
</table>

<sub>These six are from the built-in sample workspace, which runs the same engine on made-up records.</sub>

## On a real Jira site

On 22 December 2026 we ran the whole story on a Jira Cloud site with real issues, starting from the hold shown above.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/screens/live-task-created.webp" alt="Jira issue ORN-7, Review launch decision, created by Dateline"><br><b>1.</b> We double-clicked <b>Create task</b>. The project went from six issues to seven: one new issue, ORN-7.</td>
<td width="50%" valign="top"><img src="docs/images/screens/live-source-edited.webp" alt="Jira issue ORN-1 now says 15 January 2027"><br><b>2.</b> The finding stayed open until we changed the delivery record itself, in Jira, to 15 January.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/screens/live-verified.webp" alt="Verified by recheck. 2 commitments match the 15 January 2027 baseline."><br><b>3.</b> We checked again. Dateline reread the issues and marked the date conflict verified.</td>
<td valign="top"><img src="docs/images/screens/live-checks-passed.webp" alt="Checks passed, 2 of 2 promises aligned, 1 of 1 approvals cleared"><br><b>4.</b> Once the Legal issue said approved, every check passed. The screen still says this is not permission to launch.</td>
</tr>
</table>

When we put the old date back in an earlier run, the finding reopened and kept its history. Step by step results are in [docs/verification.md](docs/verification.md).

## How it decides

Eight fixed rules do the comparing. There is no language model in the app, so the same records always give the same answer, and you can trace any finding back to a sentence.

| Rule | Raises a finding when | Leaves alone |
| :-- | :-- | :-- |
| **Date** | a customer promise differs from the baseline | other milestones and regions, replaced plans |
| **Readiness** | a required approval is pending or rejected | approvals already given |
| **Approval** | one record says "approved" and the approval record disagrees | approvals that match |
| **Ownership** | two records name different owners for the same job | contributors and co-owners |
| **Requirement** | one record requires something another waives | other customer groups, authorised exceptions |
| **Scope** | a promised feature is deferred elsewhere | features nobody has deferred |
| **Dependency** | something is called ready and its own record says it isn't | prerequisites that are ready |
| **Decision** | two active decisions contradict each other | decisions replaced by a later one |

Rules only compare claims about the same release, region, customer group and milestone. That is why a training date never gets mistaken for a launch date.

When Dateline is unsure, it says so. A date like `03/09/2027` is read with the day and month order you chose for that launch. A source you cannot open makes the check incomplete, and Dateline does not tell you its name.

### Why a double click makes one issue

```mermaid
sequenceDiagram
    actor You
    participant Dateline
    participant Storage as Forge storage
    participant Jira
    You->>Dateline: Create task
    Dateline->>Storage: Save the request, only if it is new
    Dateline->>Jira: Create the issue, once
    alt Jira replies
        Jira-->>Dateline: ORN-7
    else The reply is lost
        Dateline->>Jira: Search for this request's label
    end
    Dateline-->>You: One issue, or a clear choice
```

A second click finds the saved request and stops. If the network drops halfway, Dateline looks for the issue by its label before offering to try again.

## Architecture

```mermaid
flowchart TB
    J["Jira issues"] --> C["Connectors, reading as the signed-in user"]
    P["Confluence pages, optional"] --> C
    C --> X["Extract claims with their exact words"]
    S["Sample records"] --> X
    X --> R["Eight rules"]
    R --> F["Findings"]
    F --> UI["Custom UI inside Jira"]
    K["Forge storage: setup and history"] <--> F
    UI -- "try another date" --> R
    UI -- "after your click" --> T["One Jira issue"]
```

| Part | Built with | Where |
| :-- | :-- | :-- |
| App | Forge global page for Jira, Node 22 runtime | [`manifest.yml`](manifest.yml) |
| Engine | Plain TypeScript, no network or storage calls | [`src/domain`](src/domain) |
| Backend | Forge resolvers, Jira REST v3, Confluence REST v2 | [`src/resolvers`](src/resolvers), [`src/connectors`](src/connectors) |
| Storage | Forge key-value store. No issue or page text is kept beyond short evidence lines | [`src/storage`](src/storage) |
| Interface | React 19, Vite, Custom UI | [`static/dateline`](static/dateline) |
| Tests | Vitest, 78 tests | [`tests`](tests) |

Nothing leaves Atlassian: the app calls no outside service. What is stored, and for how long, is in [docs/privacy.md](docs/privacy.md).

## Run it

The sample workspace needs Node 22 or newer and no Atlassian account.

```bash
git clone https://github.com/Shambhavi500/Dateline.git
cd Dateline
npm install
npm run ui:dev
```

Open <http://localhost:3000> and try this:

1. Read the verdict on **Overview**, then open **Review date conflict** and **Why flagged?**
2. In **What-if lab**, open the preview for 15 January. Both promises agree and Legal does not move.
3. In **Settings**, edit the Operations record to 15 January 2027, then **Save and check again**. The date finding turns verified.
4. Change the Sales record to 18 January and check again. The finding comes back.

Press <kbd>Ctrl</kbd> <kbd>K</kbd> and type `atlas` or `nimbus` for two other launches with different problems.

To use it on your own Jira site, open the **[install link][install]**, choose **Get app** and pick a site you administer. Setup asks which issues to read, which one holds the baseline date, and which approvals are required.

## What is tested, and what isn't

| | Status |
| :-- | :-- |
| Rules, resolvers and interface | 78 automated tests pass |
| Unfamiliar phrasing | [20 extra cases](docs/eval-results.md), all synthetic. A regression check, not an accuracy figure |
| Jira, from setup to all checks passed | Run on a real Jira Cloud site |
| Confluence pages | Tested against a simulated site only |
| Two people with different permissions | Tested against a simulated site only |

**Known limits.** Dateline reads plain English sentences, labelled lines and table rows. It misses loose phrasing and does not read other languages. There is no Rovo agent or Jira issue panel.

**Next.** Confluence and two-person permissions on a real site, then wider phrasing, then an issue panel.

## For Codegeist judges

Watch the [3-minute demo](https://youtu.be/VDt0gFGrDPU), then follow the [two-minute quickstart](submission/JUDGE_QUICKSTART.md).

| Criterion | Where to look |
| :-- | :-- |
| Technological implementation | [The engine](src/domain), [the resolvers](src/resolvers/index.ts) and [their tests](tests/resolvers.test.ts), including lost permissions, double submits and lost replies |
| Design | [Screens](#screens), or the four steps under [Run it](#run-it) |
| Potential impact | [Launch day](#launch-day): which promises to correct and which approval is missing, before customers hear anything |
| Innovation | Trying a date never changes an approval, and only a fresh read closes a finding. [Compared with existing apps](docs/competitive-analysis.md) |
| Presentation | [Demo video](https://youtu.be/VDt0gFGrDPU), [submission text](submission/devpost.md), [video script](video/planning/VIDEO_SCRIPT.md) and [storyboard](video/planning/STORYBOARD.md) |

## Reference

<details>
<summary><b>Commands</b></summary>
<br>

| Command | What it does |
| :-- | :-- |
| `npm run ui:dev` | Start the sample workspace on port 3000 |
| `npm test` | Run the tests |
| `npm run lint`, `npm run typecheck` | ESLint with no warnings allowed, strict TypeScript |
| `npm run ui:build` | Build the interface that Forge serves |
| `npm run verify` | All of the above plus `forge lint`, which needs `forge login` |

</details>

<details>
<summary><b>Deploy your own copy</b></summary>
<br>

```bash
npm install -g @forge/cli
forge login
forge register            # copy the new app id into manifest.yml
npm run ui:build          # before every deploy
forge deploy --environment production
forge install --product jira --site <your-site>.atlassian.net --environment production
```

For Confluence pages, run the install again with `--product confluence`. [submission/setup.md](submission/setup.md) covers CLI versions and troubleshooting, and [demo/](demo/README.md) has the Orion records to copy into Jira.

Scopes: `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`, `search:confluence`, `read:page:confluence`, `read:confluence-content.summary`.

</details>

<details>
<summary><b>Backend functions</b></summary>
<br>

| Resolver | Purpose |
| :-- | :-- |
| `bootstrap` | Load the setup and the current user's permissions |
| `searchIssues`, `searchPages` | Find issues and pages to add as sources |
| `saveInitiative`, `deleteInitiative` | Manage launches. Jira administrators only, checked on the server each time |
| `check` | Read the sources, run the rules, compare with the last result |
| `preview` | Run the rules with a different date. Never writes |
| `listProjects`, `assignable` | Offer only projects and people the user can choose |
| `prepareFollowUp` | Build the follow-up text for review |
| `createFollowUp`, `reconcileFollowUp` | Create the issue, and recover from a lost reply |
| `dismissFinding`, `reopenFinding` | Set a finding aside, or bring it back |

</details>

<details>
<summary><b>Keyboard shortcuts</b></summary>
<br>

| Keys | Action |
| :-- | :-- |
| <kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>Cmd</kbd> <kbd>K</kbd> | Search and jump anywhere |
| <kbd>g</kbd> then <kbd>o</kbd> <kbd>f</kbd> <kbd>t</kbd> <kbd>l</kbd> | Overview, Findings, Timeline, What-if lab |
| <kbd>g</kbd> then <kbd>s</kbd> <kbd>d</kbd> <kbd>a</kbd> <kbd>r</kbd> | Sources, Decisions, Activity, Report |
| <kbd>?</kbd> | Help |

</details>

<details>
<summary><b>Folders</b></summary>
<br>

```text
manifest.yml        Forge app definition
src/                Engine, connectors, resolvers, storage
static/dateline/    React interface and the sample workspace
tests/              Rules, resolvers and interface tests
demo/               Records to copy into a Jira site, and the expected results
docs/               Architecture, privacy, test record, comparison, images
submission/         Judge quickstart, Devpost text, setup, credits
video/              Demo video: captions, script, build files, earlier version
```

To add a rule, define what to extract in `src/domain/extract.ts`, the comparison in `src/domain/engine.ts`, and cases in `tests/rules.test.ts`.

</details>

---

Built by [Sanskar Tiwari](https://github.com/SanTiwari07) and [Shambhavi Patil](https://github.com/Shambhavi500), with AI assistance as described in [docs/provenance.md](docs/provenance.md). Third-party licences are in [submission/credits.md](submission/credits.md). Orion, Atlas and Nimbus are fictional. Atlassian, Jira, Confluence and Forge are trademarks of Atlassian, which does not endorse this project.

[install]: https://developer.atlassian.com/console/install/8c48f3aa-f131-4d72-999d-cf7880bc4f35?signature=AYABeMRauRQVyDiTFFffolInnZYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbLb5dlVjDY8onxd441Yj1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGZRigUoTBvDCUbptQIBEIA7oDvmEZyP15pYuNd1MiMB0X04C%2BaXN4wq%2BpkVlkiLTcX2OA5tUoQ2zjAzKq6r7JFqEDiyhWg%2FdeLleswAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGkfvuMFneQRM0sXymrFWHoAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM9LvZ8Hw4%2B6Gx0dyVAgEQgDuLQglQ6d%2F%2BCqDoJUVDFGlhwP9VNLj8XFxp%2BJGrgfWMyYIqFYXo6yZK1dPhjZiBT6nGvlujkN6JVW8GWgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUHBlOtwXCmWtVi9OLwYBiMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAykMVXWKRFqmLhGEP8CARCAO%2Bu7pFpplw1Fp%2BVKCrdlx%2FzS77QxiqMVtDEoLzu%2BAQIubqr3TsVXVqnBkiDipkC6W4NOzI0ENZiiSUmrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGrCW%2BNsNX5RZqQvKHQsPDD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL3qJTJCtezWGzSaD8DSOkUGGkCaxQzB7SDh1vQlQrnP9He5QkzJ5ijFSleq9WNtbjgwaedIQ8WnxySw9j59eyWDuY%3D&product=jira&product=confluence
