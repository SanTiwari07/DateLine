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

## The problem

Every launch has the same quiet failure. Marketing writes "available 15 January" in a campaign brief. Sales repeats it in a playbook. Operations has the real delivery plan, and it says 22 January. Legal has not signed off. Nobody lied. The records drifted, and the person who has to press *send* is left to read five pages and hope.

Dateline answers one question: **can we send the Orion announcement today?** It reads the records you choose, compares what each team has said, and tells you what agrees, what does not, and what is still waiting.

## What it does

1. **Finds disagreements.** Eight deterministic rules look for conflicting dates, readiness, approvals, owners, requirements, scope, dependencies and decisions across Jira issues and optional same-site Confluence pages.
2. **Shows its evidence.** Every claim sits next to the exact words it came from, with a "Why flagged" panel that also lists what was ignored on purpose (a training date, a superseded plan) and why.
3. **Previews a correction without writing anything.** Move the baseline in memory and see who would then agree. A date can make promises agree. It can never approve anything.
4. **Creates one guarded Jira follow-up.** Click twice and you still get one issue. The write is explicit, previewed first, and never retried automatically.
5. **Verifies only by rechecking.** A finding closes only after Dateline re-reads the real sources and sees the disagreement gone. It never takes anyone's word for it.

