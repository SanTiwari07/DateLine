"""Adds the live Jira captures (4000x2250, 1600x900 CSS) to the capture set as states named lv_*.
The only retouch is the app's inner scrollbar, painted over with the page colour beside it. Usage: import_live.py <livedir> <capdir>"""
import json, sys
from pathlib import Path
import cv2
live, cap = Path(sys.argv[1]), Path(sys.argv[2]); meta = json.loads((cap / "capture.json").read_text()); K = 2.5
for f in sorted(live.glob("*.png")):
    im = cv2.imread(str(f))
    if f.stem in ("hold", "passed"):
        a, b, y = int(1549 * K), int(1564 * K), int(131 * K); im[y:, a:b] = im[y:, a - 2:a - 1]
    n = f"lv_{f.stem}.jpg"; cv2.imwrite(str(cap / n), cv2.resize(im, (4800, 2700), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 96]); meta["states"][f"lv_{f.stem}"] = n
# Click targets in CSS px, read off the captures.
meta["rects"]["live"] = dict(conflict=[366, 492, 197, 41], create=[631, 389, 148, 41], task=[1157, 586, 109, 41], done=[1200, 170, 57, 40], recheck=[1411, 143, 117, 41], date22=[453, 281, 14, 17], edit22=[484, 360, 17, 17], save=[198, 461, 57, 32], pending=[290, 396, 54, 17])
(cap / "capture.json").write_text(json.dumps(meta)); print(len(meta["states"]), "states")
