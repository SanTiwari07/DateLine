# Video status

**Current video:** `final/Dateline_Codegeist_2026_Final.mp4`, 3:17, 1080p, with live Jira footage. The file is about 100 MB, so it is not stored in this repository.

| In the repo | What it is |
| --- | --- |
| [`final/`](final) | Captions, thumbnail (and one alternative) and YouTube text |
| [`planning/`](planning) | Script, storyboard, shot list, credits and production report |
| [`production/`](production) | The scripts that build the video |

Everything below describes the older sample-only video, kept as a fallback.

| Item | State |
| --- | --- |
| `dateline-demo.mp4` | **Exists.** 2:49, 1920x1080, H.264 with AAC audio, about 17 MB. Shows the **Sample workspace** only (the Sample strip is visible throughout). Intro card, the Orion problem, the verdict page, Compare and Why flagged, Timeline, What-if lab, a read-only 15 Jan preview, a simulated follow-up (`SAMPLE-1`), source edit and recheck, Legal approval and all checks passed, Activity, Report, the Ctrl K palette, the Atlas scenario, and an outro card. Effects: animated cursor and click ripples, spotlight rings, callout badges, animated lower-third captions, a progress bar and title-card transitions |
| `captions.srt` | **Exists.** Generated from the same timing as the audio. Upload it with the video as the caption track |
| `dateline-demo-poster.png` | Frame from the title card, usable as a thumbnail starting point (see `thumbnail-brief.md`) |
| Voiceover | **Recorded with a synthetic voice** (Microsoft Ravi, en-IN, local Windows speech). Script in `voiceover.md`. Say "synthetic voice" in the Devpost text |
| Live-site footage | Not in this older video. See the new final video above |
| YouTube upload | **Not done. Owner action.** The rules need a public YouTube link under 5 minutes |
| `out/dateline-sample-walkthrough.mp4` | Older silent 104 s draft, git-ignored, superseded |

## Rebuild the video

Needs Node, Chrome, ffmpeg, `playwright-core` (installed outside the project), and Windows for the voice.

```powershell
npm run ui:dev -- --port 3000                                   # in one terminal
powershell -File video/tools/make-voice.ps1                      # narration.json -> video/out/voice/*.wav
$env:PW_DIR = "<folder containing node_modules/playwright-core>"
node video/tools/produce.mjs <workdir> video/dateline-demo.mp4   # record, mix, write captions
node video/tools/remux.mjs <workdir> video/dateline-demo.mp4     # redo only the audio mix and captions
```

Scene length follows the narration length, so editing a line in `narration.json` and re-running keeps picture and voice in step.

## Honest-label rules

The video shows a **simulated** task (`SAMPLE-1`), not a Jira issue, and it says "in this sample workspace". It must never be described as a live demo or as footage from a real Atlassian site. It makes no claim to be the first or the only tool of its kind and does not claim perfect accuracy.
