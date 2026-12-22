<h1 align="center">Dateline</h1>

<p align="center"><b>Can we send the announcement today?</b><br>A Forge app that finds the date and approval disagreements hiding across Jira and Confluence, <i>before</i> a launch announcement goes out.</p>

<p align="center">
  <img alt="Atlassian Forge" src="https://img.shields.io/badge/Atlassian-Forge-2457e6">
  <img alt="Codegeist 2026" src="https://img.shields.io/badge/Codegeist-2026-6d4df2">
  <img alt="Category" src="https://img.shields.io/badge/category-Apps%20for%20Business%20Teams-0d8a4f">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Tests" src="https://img.shields.io/badge/tests-75%20passing-0d8a4f">
</p>

<p align="center"><img src="docs/screenshots/overview.png" alt="Dateline overview: the pre-send verdict, team promises and checklist" width="900"></p>

## Watch the demo

[`video/dateline-demo.mp4`](video/dateline-demo.mp4) is a 2 minute 49 second walkthrough with narration, captions and on-screen effects. Everything in it runs in the **Sample workspace** (synthetic records, no Jira connection), and the narration is a synthetic voice. Captions are in [`video/captions.srt`](video/captions.srt) and the script is in [`video/voiceover.md`](video/voiceover.md).

## Contents

[The problem](#the-problem) · [What it does](#what-it-does) · [Key ideas in plain words](#key-ideas-in-plain-words) · [A tour](#a-tour) · [The eight rules](#the-eight-rules) · [Worked example: Orion](#worked-example-orion) · [Try it in two minutes](#try-it-in-two-minutes-no-atlassian-account) · [Keyboard shortcuts](#keyboard-shortcuts) · [How it works](#how-it-works) · [Live mode: the backend](#live-mode-the-backend) · [The follow-up lifecycle](#the-follow-up-lifecycle) · [Design decisions](#design-decisions-and-trade-offs) · [Project layout](#project-layout) · [Commands](#commands) · [Testing](#testing-and-evaluation) · [Deploy](#deploy-to-your-own-atlassian-site) · [Local development](#local-development) · [FAQ](#faq) · [Privacy](#privacy-and-provenance) · [Limitations](#known-limitations) · [Roadmap](#roadmap) · [Team](#team)

## The problem

Every launch has the same quiet failure. Marketing writes "available 15 January" in a campaign brief. Sales repeats it in a playbook. Operations has the real delivery plan, and it says 22 January. Legal has not signed off. Nobody lied. The records drifted, and the person who has to press *send* is left to read five pages and hope.

Dateline answers one question: **can we send the Orion announcement today?** It reads the records you choose, compares what each team has said, and tells you what agrees, what does not, and what is still waiting.

## What it does

1. **Finds disagreements.** Eight deterministic rules look for conflicting dates, readiness, approvals, owners, requirements, scope, dependencies and decisions across Jira issues and optional same-site Confluence pages.
2. **Shows its evidence.** Every claim sits next to the exact words it came from, with a "Why flagged" panel that also lists what was ignored on purpose (a training date, a superseded plan) and why.
3. **Previews a correction without writing anything.** Move the baseline in memory and see who would then agree. A date can make promises agree. It can never approve anything.
4. **Creates one guarded Jira follow-up.** Click twice and you still get one issue. The write is explicit, previewed first, and never retried automatically.
5. **Verifies only by rechecking.** A finding closes only after Dateline re-reads the real sources and sees the disagreement gone. It never takes anyone's word for it.

## Key ideas in plain words

The app uses a small vocabulary. Knowing it makes every screen easier to read.

| Term | Meaning |
| --- | --- |
| **Initiative** | One launch you want to check, such as "Orion Plus, India". It has a region, a milestone (for example general availability), the records to read, and any approval gates. |
| **Source** | One record Dateline reads: a Jira issue or a Confluence page. Each source has a team and a role. |
| **Role** | What a source is for. *Baseline* is the planning date everyone should match. A *commitment* is something promised to customers. A *gate* is an approval that must happen first. A *reference* is background that is read but not compared. |
| **Claim** | One statement pulled out of a source, such as "launches in India on 15 January 2027". Each claim keeps the exact words and position it came from. |
| **Baseline** | The date the delivery plan says is real. Customer promises are compared against it. |
| **Gate** | An approval such as Legal sign-off. A pending or rejected gate blocks sending. |
| **Finding** | A disagreement the rules found, with the claims behind it and a plain reason ("Why flagged"). |
| **Excluded evidence** | Statements that look similar but were left out on purpose, with the reason: a different milestone, a different region, or a superseded plan. |
| **Preview** | A what-if. Dateline changes a value in memory, recounts, and shows the result. Nothing is written anywhere. |
| **Follow-up** | The single Jira task Dateline can create for a finding, after you review exactly what it will contain. |
| **Recheck** | Re-reading the real sources. It is the only way a finding can become *verified*. |

## A tour

| | |
| --- | --- |
| **Overview** <br> A verdict ("Hold", with the reason), four stat cards, what each team has recorded, a pre-send checklist and recent activity. <br><img src="docs/screenshots/overview.png" alt="Overview" width="420"> | **Timeline** <br> Every launch date on one line. Hollow markers are dates Dateline deliberately ignored, so nothing is hidden. <br><img src="docs/screenshots/timeline.png" alt="Timeline" width="420"> |
| **What-if lab** <br> Tries each candidate date as the baseline and recounts, in memory. Legal stays pending because a date cannot approve anything. <br><img src="docs/screenshots/lab.png" alt="What-if lab" width="420"> | **Impact preview** <br> Exactly what would change and what would still block, before anything is written. <br><img src="docs/screenshots/preview.png" alt="Impact preview" width="420"> |
| **Sources** <br> Every record read, with the claim spans highlighted, and a clear note when a source could not be read. <br><img src="docs/screenshots/sources.png" alt="Sources" width="420"> | **Report** <br> A printable pre-send brief you can copy or download as Markdown, plus a CSV of findings. <br><img src="docs/screenshots/report.png" alt="Report" width="420"> |

Also: **Findings** (filter by state, compare claims side by side), **Decisions**, **Activity** (every detection and verification with before and after), **Settings** (in the sample, edit a record's text and watch the recheck), a **Ctrl K** command palette, `g`-chord keyboard shortcuts and a **Help** page.

## The eight rules

Detection is rule based. Each rule has a narrow definition so that a finding can always be explained in one sentence, and each rule lists what it deliberately does not count.

| Rule | It flags | It does not count |
| --- | --- | --- |
| **Date** | Two active customer commitments for one milestone that do not carry the same exact date as the chosen baseline | Other milestones, other regions, superseded plans |
| **Readiness** | A gate (for example Legal sign-off) that is still pending or was rejected | Gates that are marked approved |
| **Approval** | A record that says something is approved or ready while the gate record says otherwise | Gates that really are approved |
| **Ownership** | Two current records that name different exclusive accountable owners for the same responsibility | Contributors, co-owners, owners of other workstreams |
| **Requirement** | The same obligation required in one record and explicitly waived or prohibited in another, for the same cohort | Other cohorts, documented authorized exceptions |
| **Scope** | A promise that includes a capability another record explicitly defers out of that release | Capabilities that are not explicitly deferred |
| **Dependency** | A deliverable that claims a prerequisite is available while the authoritative dependency record says it is not | Prerequisites that the dependency record shows as available |
| **Decision** | Two incompatible active decisions on one question, with no record that replaces one with the other | Decisions with an explicit replacement |

Two behaviours apply to every rule. If a date is ambiguous (for example `03/09/2027`), Dateline uses the locale configured for the initiative and shows the interpretation, and if it cannot decide it raises a review item instead of guessing. And a rule only compares claims that share the same release, region, cohort and milestone.

## Worked example: Orion

The built-in Orion scenario is small enough to follow by hand. These are its six records (all synthetic):

| Record | Team | Role | What it says |
| --- | --- | --- | --- |
| OPS-12 Delivery record | Operations | baseline | Orion Plus available in India on **22 January 2027** |
| Campaign brief | Marketing | commitment | Launches in India on **15 January 2027**; campaign marked ready to send |
| SALES-7 Sales playbook | Sales | commitment | Tell customers launch is **15 January 2027** |
| LEGAL-3 Sign-off | Legal | gate | Sign-off required before the India announcement; **decision pending** |
| SUP-4 Support readiness | Support | reference | Support training is on 12 January 2027 |
| Archived launch plan | Programme office | reference, superseded | Launches on 8 January 2027 |

What Dateline concludes:

- **Hold.** Two customer promises (Marketing and Sales) are **7 days earlier** than the 22 January baseline, and Legal sign-off is still pending. That gives two open findings: the date conflict and the pending approval.
- It **ignores, and says why**, the Support date (a training milestone, not the customer launch) and the archived plan (superseded).
- In the **What-if lab**, a baseline of 15 January makes 2 of 2 promises agree, while 22 January leaves 0 of 2. Legal stays pending either way, because a date cannot approve anything.
- After Operations updates its record to 15 January and you check again, the date finding becomes **verified**. Once Legal approves and you check again, every configured check passes. The checklist then reads as compared and clear. It is still not a launch approval; that decision stays with a person.

The other two scenarios exercise different rules through the same engine. **Atlas** is about a partner-certification requirement that one record requires and another waives, plus two records naming different owners for onboarding. **Nimbus** is about the same date written in different formats, with a security review as its gate.

## Try it in two minutes (no Atlassian account)

```powershell
git clone https://github.com/Shambhavi500/Dateline.git
cd Dateline
npm install
npm run ui:dev -- --port 3000
```

Open <http://localhost:3000>. The **Sample workspace** runs the *real* engine in your browser on synthetic Orion, Atlas and Nimbus records. It never calls Jira, never opens a ticket and keeps edits in memory only. Try this path:

1. On **Overview**, read the verdict, then **Review date conflict**.
2. Open **Why flagged** to see what was ignored and why.
3. Go to **What-if lab**, open the 15 Jan preview, then **Draft follow-up** and **Simulate task**.
4. In **Settings**, edit the Operations record to say 15 January, then **Save and check again**. The finding becomes *verified*.
5. Edit the Legal record to say the decision is approved and check again. Every configured check passes. That is not a launch approval, and Dateline says so.
6. Press **Ctrl K**, type `atlas`, and run a different scenario through the same engine.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Ctrl K` / `Cmd K` | Search and jump anywhere (pages, findings, initiatives) |
| `?` | Open Help |
| `Esc` | Close dialogs, leave focus view |
| `g` then `o` | Go to Overview |
| `g` then `f` | Go to Findings |
| `g` then `l` | Go to What-if lab |
| `g` then `r` | Go to Report |

Routes are shareable hashes such as `#/findings/<finding id>/compare`, so a link to a finding opens straight to it.

## How it works

```
Jira issues + optional Confluence pages        read as the signed-in user
              |
              v
   plain text (ADF flattened, spans kept)
              |
              v
   claim extraction  ->  8 deterministic rules  ->  findings with source spans
              |                                              |
              v                                              v
   in-memory preview overlay                       one guarded Jira follow-up
   (no writes, ever)                               (idempotent, no auto-retry)
                                                             |
                                                             v
                                       recheck: verified / recurred / insufficient evidence
```

- **Deterministic and model-off.** Detection is rules, not an AI model. The same records give the same findings, and every claim carries the exact source span it came from.
- **Permission-aware.** Reads run as the viewing user. A source the viewer cannot read is dropped, coverage is reported as incomplete, and the source is not named. Gates and baselines that depend on an unreadable source are redacted.
- **Honest about gaps.** A sentence Dateline cannot parse is not compared, and nothing unread is described as aligned.
- **Guarded writes.** Creating the follow-up uses an idempotency token (`FAIL_IF_EXISTS` in Forge storage), records intent first, makes a single POST with no automatic retry, and labels the issue `dateline-<12 hex>` with a `[dateline:<token>]` body marker so a recheck can find it.
- **Verification by evidence.** Reconcile states are *verified*, *recurred*, *insufficient evidence* and *dismissed*. Only a recheck of the real sources can produce *verified*.

## Live mode: the backend

In live mode the UI talks to Forge resolver functions through the Forge bridge. Each resolver returns a typed success or a safe failure that carries only a trace id, so error text never leaks record contents.

| Resolver | Purpose |
| --- | --- |
| `bootstrap` | Load configuration and what the current user is allowed to do |
| `searchIssues`, `searchPages` | Find Jira issues and Confluence pages to add as sources (as the user) |
| `saveInitiative`, `deleteInitiative` | Manage initiatives. Needs Jira administrator permission, checked on the server every time |
| `check` | Read the sources, run the rules, compare with stored state and return findings |
| `preview` | Run the same engine with in-memory overrides. Never writes |
| `listProjects`, `assignable` | Offer only projects and assignees the user can actually use for a follow-up |
| `prepareFollowUp` | Build the exact follow-up text on the server for review |
| `createFollowUp`, `reconcileFollowUp` | Create the one Jira task, and resolve the uncertain case where a write may have succeeded |
| `dismissFinding`, `reopenFinding` | Set a finding aside or bring it back, after proving the viewer can read every source behind it |

Reads use `api.asUser()`, so Dateline can only see what the person using it can see. A source that cannot be read is dropped before anything is computed, and the check is reported as incomplete without naming that source.

## The follow-up lifecycle

Creating a Jira task is the only write Dateline makes, and it is built to be hard to misuse.

1. **Prepare.** The server builds the follow-up text. The browser chooses only the project, issue type and assignee. Source quotations, team names and dates are copied in only when the destination audience is established (the same project as every selected Jira source).
2. **Review.** The UI shows exactly what will be written ("Draft follow-up"). Nothing has happened yet.
3. **Create.** On click, the server first stores an *intent* under an idempotency token (`FAIL_IF_EXISTS`), then makes a **single** POST to Jira with no automatic retry. A second click, or two people clicking at once, finds the token and reuses the first result. The issue gets the label `dateline-<12 hex>` and a `[dateline:<token>]` marker in its body.
4. **Reconcile.** If the response is lost (a timeout, for example), Dateline searches for that marker before ever offering to try again, so it cannot create a duplicate.
5. **Recheck.** Later, Dateline re-reads the real sources. If the disagreement is gone, the finding is *verified* with before and after values. If it comes back, it is *recurred*. If sources could not be read, it stays *insufficient evidence*.

In the Sample workspace the same flow runs, but step 3 records a **simulated receipt** (`SAMPLE-1`) and nothing leaves the browser.

## Project layout

| Path | What lives there |
| --- | --- |
| `src/domain` | Pure TypeScript engine: dates, extraction, eight rules, preview overlay, reconcile, graph, follow-up body. No I/O. |
| `src/connectors` | Jira REST v3 and Confluence readers, ADF to text, retry and error rules. |
| `src/resolvers`, `src/storage`, `src/auth` | Forge backend: resolver functions, key-value storage, user-scoped access. |
| `src/contract.ts` | The typed contract shared by backend and UI. |
| `static/dateline` | Custom UI: React 19, strict TypeScript, Vite, hand-written light CSS. The Forge bridge is loaded only inside Forge. |
| `tests` | Domain, rules, held-out evaluation, resolver tests against a faked Atlassian site, and UI tests. |
| `manifest.yml` | `jira:globalPage`, native layout, Custom UI resource, Node 22 runtime. |
| `planner`, `docs`, `demo`, `submission`, `video` | Plans, evidence, copyable demo records, the judge package, and the video package. |

## Design decisions and trade-offs

- **Rules, not a language model.** A launch manager has to trust the answer, and a reason such as "two current records disagree about the same date" can be checked in seconds. Rules also give the same result every time, with no data sent to a model. The cost is narrower understanding of free-form prose.
- **Every claim keeps its source span.** The UI can highlight the exact words, so checking Dateline is faster than trusting it.
- **Preview is the same engine, not a mock.** The What-if lab and the real check share one code path, so a preview cannot drift from reality.
- **A date never approves anything.** Dates and approvals are modelled separately, which is why changing the baseline can fix a date conflict but leaves Legal pending.
- **Closing needs evidence.** There is no "mark as fixed" button. A finding closes only when a recheck of the real sources shows it is fixed.
- **Say less when unsure.** Unreadable sources, ambiguous dates and unparseable sentences become explicit gaps in coverage instead of silent passes.
- **Sample mode is first class.** It runs the real engine in the browser, so anyone can try the product without an Atlassian account, and the same screens are used in the video and the tests.
- **Light interface, hand-written CSS.** The UI is a bright, calm, multi-page layout with no UI framework dependency beyond React.

## Commands

| Command | What it does |
| --- | --- |
| `npm run ui:dev` | Serve the UI with the Sample workspace |
| `npm test` | 75 tests in 6 files (domain, rules, held-out, resolvers, insights, UI) |
| `npm run lint` | ESLint with zero warnings allowed |
| `npm run typecheck` | Strict TypeScript |
| `npm run ui:build` | Build the Custom UI to `static/dateline/dist` |
| `npm run forge:lint` | `forge lint` (needs `forge login`) |
| `npm run verify` | All of the above |

## Testing and evaluation

- The domain engine, the eight rules and the connector/resolver layer are covered by unit tests. The resolver tests run against a **faked Atlassian site**, including permission loss, idempotent follow-up creation and recheck.
- A held-out set of 20 small synthetic scenarios is scored per rule and written to [`docs/eval-results.md`](docs/eval-results.md). It is small and synthetic, so read it as a regression guard, not as a claim about real-world accuracy.
- What was and was not verified is recorded plainly in [`docs/verification.md`](docs/verification.md).

## Deploy to your own Atlassian site

These steps need your own Atlassian account, so they are not automated here. Full detail is in [`submission/setup.md`](submission/setup.md).

```powershell
npm run verify
forge login            # needs your own Atlassian API token
forge register         # then replace the placeholder app id in manifest.yml
npm run ui:build
forge lint
forge deploy -e production
forge install -e production -p Jira -s <your-site>.atlassian.net
```

Then open the Developer Console, **Distribution**, **Sharing**, to get the install link. Confluence is optional: with no Confluence connected, Dateline works from Jira alone and reports coverage accordingly.

Scopes requested: `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`, `search:confluence`, `read:page:confluence`, `read:confluence-content.summary`.

## Local development

- Node 22 or newer and npm. The Forge runtime is `nodejs22.x`. Forge CLI 14.2.0 was used because the newest CLI refused to run on the Node version used here.
- `npm install`, then `npm run ui:dev -- --port 3000` for the UI with the Sample workspace. Edit a source's text in **Settings** to see rechecks without any backend.
- `npm test` runs everything once. The held-out test rewrites `docs/eval-results.md` each run, so commit it if the numbers change.
- To add a rule: define its claim extraction in `src/domain/extract.ts`, its finding logic in `src/domain/engine.ts` (with a "Rule:" line and an "Excluded:" line in `whyFlagged`), then add positive, negative and ambiguous cases in `tests/rules.test.ts` and a held-out case in `tests/fixtures/heldout.ts`.
- Keep `src/domain` free of I/O. It is shared by the Forge backend and the browser Sample workspace.

## FAQ

**Does it use AI?** No model is called for detection. The same records always give the same findings. (The project itself was built with AI assistance, which is disclosed in `docs/provenance.md`.)

**Will it change my Jira or Confluence data?** Not unless you click to create the follow-up, after reviewing it. Checks, previews, timelines and reports only read.

**What if I cannot see one of the records?** It is left out for you, the check says it is incomplete, and the missing record is not named. Anything that depends on it is hidden from you.

**Can it say a launch is approved?** No. When all configured checks pass it says exactly that: what was compared and when. Approving a launch is a human decision.

**Why did it ignore a date I can see?** Open **Why flagged** on the finding. Ignored statements are listed with reasons (a different milestone, a different region, a superseded plan).

**Does it work in other languages?** Detection is tuned for English phrasing, so other languages are not understood yet.

**Can I try it without Atlassian?** Yes. `npm run ui:dev` opens the Sample workspace.

**Is the demo video a live site?** No. It shows the Sample workspace and a simulated task, and says so.

## Privacy and provenance

- Records are read as the signed-in user and are not sent to any external service. Detection runs entirely in Atlassian's Forge runtime, with no AI model call.
- The only data Dateline stores is its own: settings, finding state, an activity log and the follow-up idempotency token. See [`docs/privacy.md`](docs/privacy.md).
- This project was built with AI assistance. That is disclosed in [`docs/provenance.md`](docs/provenance.md), and third-party libraries are listed in [`submission/credits.md`](submission/credits.md).

## Known limitations

- Detection reads plain English sentences, labeled lines and table rows. It does not understand arbitrary prose, non-English text or negation beyond common phrasings, and it will miss some wording.
- The live path has been tested against a faked Atlassian site, **not yet against a real one**. Deployment, install, cross-user permissions and the Confluence-optional compatibility are unproven until the owner deploys.
- The Rovo agent, Jira issue panel and Confluence contextual entry point are not built.
- Atlas and Nimbus run in the Sample workspace only. Live setup supports any initiative you configure.
- The demo video shows the Sample workspace and a simulated task, not a real Jira issue.

## Roadmap

Honest next steps, in rough order. None of these is claimed as working today.

1. Deploy and verify on a real Atlassian site: install, two-user permission checks, real follow-up creation, and the Confluence-optional compatibility.
2. Broader phrasing and more languages, guided by a larger held-out set.
3. A Jira issue panel and a Confluence contextual entry point, so the check can start where people already work.
4. An optional read-only Rovo briefing, once it can be tested on a real tenant.
5. More source types beyond Jira issues and Confluence pages.

## Team

Built for Atlassian Codegeist 2026 by **Sanskar Tiwari** ([@SanTiwari07](https://github.com/SanTiwari07)) and **Shambhavi Patil** ([@Shambhavi500](https://github.com/Shambhavi500)).

Submission status and the remaining owner steps are in [`submission/release-checklist.md`](submission/release-checklist.md).
