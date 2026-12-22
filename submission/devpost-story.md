![Dateline: can we send the announcement today?](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/banner.png)

**Dateline is a Jira app for the last check before a launch announcement goes out.** It reads what each team wrote down, shows you where they disagree, and answers one question: can we send this today?

## Inspiration

Picture launch day. The email to every customer is written, and the Send button is right in front of you. Then you look at what each team has on record:

- **Marketing:** Orion Plus launches in India on **15 January**.
- **Sales:** Tell customers it launches on **15 January**.
- **Operations:** It will be available on **22 January**.
- **Legal:** Sign-off is required. **Decision pending.**

Everyone did their job. The records just drifted apart, across different Jira issues and Confluence pages, and nobody was asked to line them up. The person about to press Send is the last one who can catch it, and an email to every customer can't be taken back.

We built Dateline for that person.

## What it does

For the launch above, Dateline says **Hold** and gives two reasons: two teams promised a date that is a week too early, and Legal has not signed off.

![Dateline in a real Jira site, from hold to all checks passed](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/live-run.gif)

*A real run inside Jira Cloud, with the waiting time cut.*

A check has five steps:

1. **Read.** Dateline opens the Jira issues and Confluence pages you picked, using your own permissions.
2. **Compare.** It puts each team's claim next to the exact sentence it came from.
3. **Try a change.** Ask "what if we launched on the 15th?" and see who would agree. Nothing is saved to Jira or Confluence.
4. **Follow up.** Read the exact text first, then create one Jira issue for whoever can fix the record.
5. **Check again.** Dateline rereads the sources. A problem closes only when it is really gone.

![Each team's date beside the sentence it came from](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/screens/evidence.webp)

**It knows what to ignore.** Our sample launch also contains a support training date (12 January) and an old, replaced plan (8 January). Dateline leaves both out and tells you why, so nobody wastes time chasing them.

**It keeps dates and approvals apart.** Move the launch to 15 January and the teams agree, but Legal is still pending, so the answer is still Hold.

![Moving the launch to 15 January makes both promises agree, while Legal stays pending](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/screens/what-if-lab.webp)

**It never approves a launch for you.** Even when every check passes, the screen says this is not permission to launch. That decision stays with a person.

## How we built it

Dateline runs entirely on **Atlassian Forge**. It is a Jira global page with a Custom UI, and it calls no outside service.

**Records → exact claims → eight rules → findings → one Jira issue → check again**

- **Interface:** React and TypeScript, shown inside Jira through Forge Custom UI.
- **Backend:** Forge resolvers that read Jira, and optionally Confluence, as the signed-in user. If you can't open a record, Dateline doesn't show it to you.
- **Storage:** Forge storage keeps the setup, the history, and the saved request that stops duplicate issues.
- **Engine:** Plain TypeScript with eight rules, covering dates, readiness, approvals, ownership, requirements, scope, dependencies and decisions.

**Why rules and not an AI model?** When you are about to email every customer, "probably" is not good enough. With fixed rules, the same records always give the same answer, and every finding points to a sentence you can read yourself. The cost is that Dateline misses loosely worded text, and we say so openly.

## Challenges we ran into

**Not every date is a launch date.** A training day, a due date and an archived plan all look like conflicts to a simple search. Dateline compares two claims only when they are about the same release, region, customer group and milestone.

![Why a finding was raised, and which dates were left out](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/screens/why-flagged.webp)

**People double-click.** Nobody wants two copies of the same Jira issue. Dateline saves the request before it calls Jira, so a second click finds the first one and stops. If Jira's reply gets lost, it looks for the issue by its label before offering to try again.

**A bug that only a real site could show us.** Our tests passed against a simulated Jira. Then we installed the app on a real one, and the first screen was a red error: "That initiative no longer exists." We fixed it and added a test so it can't quietly come back.

## Accomplishments that we're proud of

**The whole story works in real Jira.** On a live Jira Cloud site, with real issues, we:

1. Got a **Hold** with two findings.
2. Double-clicked **Create task**. The project went from six issues to seven: exactly one new issue.
3. Changed the date in the original Jira issue and checked again. The conflict turned **Verified**.
4. Recorded Legal's approval and checked again. **All checks passed.**

![The date conflict verified after a recheck](https://raw.githubusercontent.com/Shambhavi500/Dateline/main/docs/images/screens/live-verified.webp)

We are also proud that:

- When we put the wrong date back, the finding **reopened by itself** and kept its history.
- **78 automated tests** pass, including lost permissions, double clicks and lost replies.
- It isn't built around one demo. The sample workspace has two more launches with different problems, and you can edit any record and check again.

## What we learned

- **A closed task is not a fixed problem.** Someone can close the ticket while the wrong date is still in the record. That is why Dateline has no "mark as fixed" button.
- **Showing what you ignored builds trust.** A list of problems is easier to believe when you can also see what was left out, and why.
- **Small words break things.** One of our 20 extra test sentences failed only because it began with "The". We fixed it and wrote it down in our results.
- **Install on a real site early.** It taught us things our simulated one never could.

## What's next for Dateline

- **Confluence and shared permissions on a real site.** Both are built and tested against a simulated site. Next we want to prove them live.
- **More ways of writing.** Looser sentences first, then other languages.
- **A panel inside the Jira issue,** so teams see a conflict where they already work.

**Try it in two minutes:** follow the [quickstart](https://github.com/Shambhavi500/Dateline/blob/main/submission/JUDGE_QUICKSTART.md), or read the [full test record](https://github.com/Shambhavi500/Dateline/blob/main/docs/verification.md), including what we have not tested yet.

*Orion Plus and all the records shown are fictional. The Jira site, the issues and the results are real.*
