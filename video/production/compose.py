"""Turns captured UI states plus the edit into 1080p30 video. Usage: compose.py <workdir> <out.mp4> [--stills t1,t2,...]"""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
import cv2, numpy as np
sys.path.insert(0, str(Path(__file__).parent)); sys.dont_write_bytecode = True
import edit

W, H, FPS, SRC = 1920, 1080, 30, 3
work = Path(sys.argv[1])
cap = json.loads((work / "cap/capture.json").read_text())
plan = json.loads((work / "timing.json").read_text())
SHOTS, CLICKS, GFX = edit.build(cap, plan["seg"], plan["words"], plan["total"])


def ease(x):
    x = min(1.0, max(0.0, x)); return x * x * x * (x * (6 * x - 15) + 10)


@lru_cache(maxsize=5)
def load(f): return cv2.imread(f, cv2.IMREAD_COLOR)


def image_at(shot, t):
    """Current picture and, while a fade is running, the previous one with its mix."""
    cur, prev, mix = None, None, 1.0
    for it in shot["imgs"]:
        if t + 1e-6 < it[0]: break
        prev, cur = cur, it
        mix = min(1.0, (t - it[0]) / it[2]) if len(it) > 2 else 1.0
    return cur or shot["imgs"][0], prev, mix


def path_of(name, dt):
    if name.startswith("gfx:"):
        n = name[4:]; i = int(round(dt * FPS)); p = work / "gfx" / f"{n}_{i:04d}.png"
        while not p.exists() and i > 0: i -= 1; p = work / "gfx" / f"{n}_{i:04d}.png"
        return str(p)
    if name.startswith("seq:"):
        s = cap["seqs"][name[4:]]; return str(work / "cap" / s[min(len(s) - 1, int(dt * FPS + 1e-3))])
    if ":" in name:
        k, i = name.split(":"); return str(work / "cap" / cap["seqs"][k][int(i)])
    return str(work / "cap" / cap["states"][name])


def camera(shot, t):
    k = shot["cam"]
    if t <= k[0][0]: c = k[0][1]
    elif t >= k[-1][0]: c = k[-1][1]
    else:
        i = max(j for j in range(len(k)) if k[j][0] <= t)
        (t0, a), (t1, b) = k[i][:2], k[i + 1][:2]
        x = (t - t0) / max(1e-6, t1 - t0); e = x if len(k[i + 1]) > 2 else ease(x)
        w = a[2] * (b[2] / a[2]) ** e
        f = (w - a[2]) / (b[2] - a[2]) if abs(b[2] - a[2]) > 1 else e
        c = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, w)
    cx, cy, w = c; h = w * 9 / 16
    if shot["free"] is not True:
        cx = min(max(cx, w / 2), 1600 - w / 2); cy = min(max(cy, h / 2), 900 - h / 2)
    return cx - w / 2, cy - h / 2, w


def view(img, cam):
    x, y, w = cam; k = w * SRC / (2 * W)
    m = np.float32([[k, 0, x * SRC + (k - 1) / 2], [0, k, y * SRC + (k - 1) / 2]])
    big = cv2.warpAffine(img, m, (2 * W, 2 * H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255))
    return cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)


@lru_cache(maxsize=1)
def arrow():
    k = 12; pts = np.array([[0, 0], [0, 17], [4.1, 13.3], [6.9, 19.6], [9.6, 18.4], [6.9, 12.3], [12.4, 12.3]]); pad = 5
    size = ((13 + 2 * pad) * k, (21 + 2 * pad) * k); p = np.int32((pts + pad) * k)
    line = np.zeros((size[1], size[0]), np.uint8); cv2.fillPoly(line, [p], 255); cv2.polylines(line, [p], True, 255, int(2.4 * k), cv2.LINE_AA)
    body = np.zeros_like(line); cv2.fillPoly(body, [p], 255, cv2.LINE_AA)
    shade = cv2.GaussianBlur(np.roll(line, int(1.2 * k), 0), (0, 0), 1.6 * k)
    return [a.astype(np.float32) / 255 for a in (line, body, shade)], k, pad


def cursor(frame, shot, t, cam):
    c = shot["cur"]
    if not c or t < c[0][0]: return frame
    i = max(j for j in range(len(c)) if c[j][0] <= t)
    if i == len(c) - 1: px, py = c[i][1:]
    else:
        a, b = c[i], c[i + 1]; e = ease((t - a[0]) / max(1e-6, b[0] - a[0])); px, py = a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e
        bow = 0.05 * np.sin(np.pi * e); px, py = px - (b[2] - a[2]) * bow, py + (b[1] - a[1]) * bow
    x, y, w = cam; z = W / w; X, Y = (px - x) * z, (py - y) * z
    near = min((abs(t - q - 0.05) for q in CLICKS), default=9); press = 1 - 0.13 * max(0, 1 - near / 0.12)
    s = 1.9 * (0.75 + 0.25 * z) * press
    (line, body, shade), k, pad = arrow(); f = s / k
    m = np.float32([[f, 0, X - pad * s], [0, f, Y - pad * s]])
    x0, y0 = int(X - pad * s) - 2, int(Y - pad * s) - 2; bw, bh = int(23 * s) + 6, int(31 * s) + 6
    ax, ay, bx, by = max(0, x0), max(0, y0), min(W, x0 + bw), min(H, y0 + bh)
    if ax >= bx or ay >= by: return frame
    m[0, 2] -= ax; m[1, 2] -= ay
    L, B, Sh = (cv2.warpAffine(a, m, (bx - ax, by - ay), flags=cv2.INTER_AREA)[..., None] for a in (cv2.GaussianBlur(line, (0, 0), 3), cv2.GaussianBlur(body, (0, 0), 3), shade))
    fade = min(1.0, (t - c[0][0]) / 0.25)
    r = frame[ay:by, ax:bx].astype(np.float32)
    r = r * (1 - 0.30 * Sh * fade); r = r * (1 - L * fade) + 255 * L * fade; r = r * (1 - B * fade) + np.float32([51, 27, 15]) * B * fade
    frame[ay:by, ax:bx] = np.clip(r, 0, 255).astype(np.uint8)
    return frame


def picture(shot, t):
    it, prev, mix = image_at(shot, t)
    if it[1].startswith("gfx:"): return load(path_of(it[1], t - it[0])).copy()
    img = load(path_of(it[1], t - it[0])); cam = camera(shot, t); out = view(img, cam)
    if mix < 1 and prev is not None:
        e = ease(mix); out = cv2.addWeighted(out, e, view(load(path_of(prev[1], t - prev[0])), cam), 1 - e, 0)
    return cursor(out, shot, t, cam)


def tag(frame, t):
    """One quiet line while the opening shows records without the app's own Sample banner."""
    t0, t1 = 0.35, plan["seg"]["a5"][0] - 0.3
    a = ease((t - t0) / 0.4) * (1.0 if t < t1 else 0.0)
    if a > 0:
        lab = load(str(work / "gfx" / "label.png")).astype(np.float32); h, w = lab.shape[:2]; r = frame[H - 96 - h:H - 96, 72:72 + w]
        frame[H - 96 - h:H - 96, 72:72 + w] = (r * (1 - a) + np.minimum(r, lab) * a).astype(np.uint8)
    return frame


def frame_at(t):
    i = max(j for j in range(len(SHOTS)) if SHOTS[j]["t"] <= t + 1e-6); s = SHOTS[i]; out = picture(s, t)
    if s["fade"] and i and t - s["t"] < s["fade"]:
        e = ease((t - s["t"]) / s["fade"]); out = cv2.addWeighted(out, e, picture(SHOTS[i - 1], t), 1 - e, 0)
    return tag(out, t)


def chunk(a):
    n, lo, hi = a; f = work / "parts" / f"p{n:03d}.mp4"; cv2.setNumThreads(1)
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-g", "30", "-threads", "2", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(f)], stdin=subprocess.PIPE)
    for i in range(lo, hi): ff.stdin.write(frame_at(i / FPS).tobytes())
    ff.stdin.close(); ff.wait(); return str(f)


if __name__ == "__main__":
    if "--plan" in sys.argv:
        (work / "plan.json").write_text(json.dumps(dict(gfx=GFX, clicks=CLICKS, total=plan["total"], shots=[[round(s["t"], 2), s["imgs"][0][1]] for s in SHOTS]), indent=1)); print("\n".join(f'{s["t"]:7.2f} {s["imgs"][0][1]}' for s in SHOTS)); sys.exit()
    if "--stills" in sys.argv:
        ts = [float(x) for x in sys.argv[sys.argv.index("--stills") + 1].split(",")]; (work / "stills").mkdir(exist_ok=True)
        for t in ts: cv2.imwrite(str(work / "stills" / f"s{t:07.2f}.png"), frame_at(t))
        sys.exit()
    N = int(round(plan["total"] * FPS)); (work / "parts").mkdir(exist_ok=True); size = 150
    jobs = [(n, lo, min(N, lo + size)) for n, lo in enumerate(range(0, N, size))]
    with ProcessPoolExecutor(7) as ex: files = list(ex.map(chunk, jobs))
    (work / "parts.txt").write_text("".join(f"file '{Path(f).as_posix()}'\n" for f in files))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(work / "parts.txt"), "-c", "copy", sys.argv[2]], check=True)
    print(N, "frames")
