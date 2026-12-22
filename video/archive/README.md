# Earlier video (sample workspace only)

Replaced by the 3:17 video described in [`../README.md`](../README.md). Kept as a fallback.

| Item | State |
| --- | --- |
| `dateline-demo.mp4` | **Exists.** 2:49, 1920x1080, H.264 with AAC audio, about 17 MB. Shows the **Sample workspace** only (the Sample strip is visible throughout). Intro card, the Orion problem, the verdict page, Compare and Why flagged, Timeline, What-if lab, a read-only 15 Jan preview, a simulated follow-up (`SAMPLE-1`), source edit and recheck, Legal approval and all checks passed, Activity, Report, the Ctrl K palette, the Atlas scenario, and an outro card. Effects: animated cursor and click ripples, spotlight rings, callout badges, animated lower-third captions, a progress bar and title-card transitions |
| `captions.srt` | **Exists.** Generated from the same timing as the audio. Upload it with the video as the caption track |
| `dateline-demo-poster.png` | Frame from the title card, usable as a thumbnail starting point (see `thumbnail-brief.md`) |
| Voiceover | **Recorded with a synthetic voice** (Microsoft Ravi, en-IN, local Windows speech). Script in `voiceover.md`. Say "synthetic voice" in the Devpost text |
| Live-site footage | Not in this older video. See the current video in `../final/` |
| `out/dateline-sample-walkthrough.mp4` | Older silent 104 s draft, git-ignored, superseded |

## Rebuild the video

Needs Node, Chrome, ffmpeg, `playwright-core` (installed outside the project), and Windows for the voice.

```powershell
npm run ui:dev -- --port 3000                                   # in one terminal
powershell -File video/archive/tools/make-voice.ps1                      # narration.json -> video/archive/out/voice/*.wav
$env:PW_DIR = "<folder containing node_modules/playwright-core>"
node video/archive/tools/produce.mjs <workdir> video/archive/dateline-demo.mp4   # record, mix, write captions
node video/archive/tools/remux.mjs <workdir> video/archive/dateline-demo.mp4     # redo only the audio mix and captions
```

Scene length follows the narration length, so editing a line in `narration.json` and re-running keeps picture and voice in step.

## Honest-label rules

The video shows a **simulated** task (`SAMPLE-1`), not a Jira issue, and it says "in this sample workspace". It must never be described as a live demo or as footage from a real Atlassian site. It makes no claim to be the first or the only tool of its kind and does not claim perfect accuracy.
