# How the video is made

The app is captured as high-resolution states, then an edit script places a camera and cursor over them, timed to the narration.

| Step | Command |
| --- | --- |
| Serve the app | `npm run ui:dev -- --port 3000` |
| Capture the sample workspace | `PW_DIR=<dir with playwright-core and fonts> node capture.mjs <work>/cap` |
| Add the live Jira stills | `python import_live.py <livedir> <work>/cap` |
| Place narration, write timing and captions | `python build_audio.py <work> script.json choices.json mix.wav cap.srt` |
| Plan, then add tone and clicks | `python compose.py <work> x --plan`, then the audio step again with `--bed` |
| Diagram, test output, end card | `node render_graphics.mjs plan.json <work>/gfx tests.txt` |
| Picture | `python compose.py <work> <work>/picture.mp4` |
| Loudness and mux | `bash finish.sh <work> final.mp4` |
| Thumbnail | `node render_logo_thumbnail.mjs thumb.png` (alternative: `render_thumbnail.mjs <conflict.jpg> thumb.png`) |

`script.json` is the script and `edit.py` is the edit. Shots hang off spoken words, so changing a line re-times the picture. Narration recordings, takes and voice files are private and are not in this repository.
