# Production report

| Item | Value |
| --- | --- |
| File | `video/final/Dateline_Codegeist_2026_Final.mp4` |
| Duration | 3:17.6 |
| Picture | 1920x1080, 30 fps, H.264 High, yuv420p, BT.709 |
| Sound | AAC, 48 kHz stereo, -15.0 LUFS integrated, -1.5 dBTP peak |
| Produced | 22 December 2026, 19:02 to 20:10 IST |

## Method

The app was captured as 4800x2700 stills and short animations. A script then placed a virtual camera and cursor over them, timed to the narration. This keeps text sharp when the camera moves in. It is real interface footage, but it is not one continuous screen recording: waiting time was cut and the cursor was drawn in.

The live section was filmed on our own Jira Cloud site with Dateline 2.2.0. ORN-1 and ORN-4 were edited in Jira's own editor. A browser double-click on Create task was used, and the project's issues were counted before (6) and after (7). Both records were put back afterwards. ORN-7 is still on the site.

The only retouch is the app's inner scrollbar, painted out of two live stills.

## Checks made on the finished file

| Check | Result |
| --- | --- |
| Duration, size, codecs (ffprobe) | Pass |
| Black frames, silences over 1.5 s | None found |
| Loudness and peak | Pass |
| Words spoken against captions (local speech recognition) | Match, apart from number formats and a few sound-alikes |
| Caption start times | Within 0.64 s of the speech, on average 0.01 s |
| Frames reviewed for framing, readability, private details | Pass. No email address, token or other tab is visible. The Jira avatar initials and the reporter name Sanskar Tiwari are |
| Test count on screen | 78 of 78, from a run on 22 December |
| Listening by a person | Pending |

## Compromises

- Live Jira covers the follow-up, fix and recheck. Evidence, timeline and what-if stay in the sample, because the sample has the archived-plan date.
- Atlas is a sample scenario, and the narration says so.
- Live and sample text use slightly different typefaces, because each is what the app really shows there.
- The film is slightly over the original word target, to fit the live section.
