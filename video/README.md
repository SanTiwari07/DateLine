# Video status

| Item | State |
| --- | --- |
| `out/dateline-sample-walkthrough.mp4` | **Exists.** 104 s, 1440x810, silent, captions burned in, recorded on the redesigned UI. Shows the **Sample workspace** only (the Sample strip is visible throughout): overview and checklist, Compare and Why flagged, Timeline, What-if lab, 15 Jan preview, simulated follow-up (SAMPLE-1), source edit, recheck, Legal approval, all checks passed, Activity, Report, Ctrl K palette, Atlas scenario. Not committed (git-ignored). |
| Live-site footage | **Does not exist.** Needs the app installed on a real site (owner login). |
| Voiceover | **Not recorded.** Script in `voiceover.md`. |
| Final submission cut | **Not made.** Target 3:45 and under 5:00 total. Add voiceover and, if the owner installs the app, live segments for steps 5 and 6 of the storyboard. |

Re-record with `node record-sample-demo.mjs <outdir>` (needs `playwright-core`, Chrome, and the UI served on http://localhost:3000 via `npm run ui:dev -- --port 3000`). It writes a webm; convert with ffmpeg.

The walkthrough shows a simulated task, not a Jira issue. Do not describe it as a live demo.
