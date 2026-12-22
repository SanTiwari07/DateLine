"""Places the chosen narration takes on a timeline, mixes, writes timing.json and the SRT.
Usage: build_audio.py <workdir> <script.json> <choices.json> <out.wav> <out.srt>. Voice files stay in the private workdir."""
import difflib, json, re, sys
from math import gcd
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SR = 48000
work, script, choices, out_wav, out_srt = map(Path, sys.argv[1:6])
segs = json.loads(script.read_text(encoding="utf-8")); takes = json.loads((work / "vo/takes.json").read_text()); pick = json.loads(choices.read_text())
db = lambda x: 10 ** (x / 20)


def env(x, a, r):
    """Peak-ish envelope, computed per 1 ms block then interpolated."""
    b = SR // 1000; n = len(x) // b + 1; p = np.sqrt(np.mean(np.pad(x, (0, n * b - len(x))).reshape(n, b) ** 2, 1)); e = np.zeros(n); v = 0.0
    for i, q in enumerate(p): v += (q - v) * (1 - np.exp(-1 / (a if q > v else r))); e[i] = v
    return np.interp(np.arange(len(x)), np.arange(n) * b + b / 2, e)


def polish(x):
    x = sosfiltfilt(butter(2, 75, "hp", fs=SR, output="sos"), x)
    act = np.abs(x) > 0.02; x = x * (db(-20) / np.sqrt(np.mean(x[act] ** 2)))
    e = env(x, 8, 120); over = np.maximum(0, 20 * np.log10(np.maximum(e, 1e-6)) + 20); x = x * db(-over * (1 - 1 / 2.0))  # 2:1, gentle
    hi = sosfilt(butter(2, [5200, 9500], "bp", fs=SR, output="sos"), x); eh = env(hi, 2, 40)
    cut = np.maximum(0, 20 * np.log10(np.maximum(eh, 1e-6)) + 31); return x - hi * (1 - db(-np.minimum(cut * 0.6, 6)))  # de-ess


t, seg, words, clips, cues = 0.55, {}, {}, [], []
clean = lambda q: re.sub(r"[^a-z0-9]", "", q.lower())
for s in segs:
    k = pick.get(s["id"], 0); x, sr = sf.read(work / f"vo/full/{s['id']}_{k}.wav"); g = gcd(SR, sr); x = resample_poly(x, SR // g, sr // g)
    loud = np.where(np.convolve(np.abs(x), np.ones(480) / 480, "same") > 0.006)[0]; a, b = max(0, loud[0] - 1900), min(len(x), loud[-1] + 6500)
    y = polish(x[a:b].astype(np.float64)); f = 480; y[:f] *= np.linspace(0, 1, f); y[-3 * f:] *= np.linspace(1, 0, 3 * f)
    clips.append((t, y)); d = len(y) / SR; seg[s["id"]] = [round(t, 3), round(t + d, 3)]
    tk = next(c for c in takes[s["id"]] if c["k"] == k)["words"]; off = a / SR
    ws = [[w, max(0.0, round(p - off, 3)), min(d, round(q - off, 3))] for w, p, q in tk]
    # map caption words onto recognised words
    tw = s["text"].split(); A = [clean(q) for q in tw]; B = [clean(q[0]) for q in ws]; st = [None] * len(tw); en = [None] * len(tw)
    for m in difflib.SequenceMatcher(None, A, B).get_matching_blocks():
        for i in range(m.size): st[m.a + i], en[m.a + i] = ws[m.b + i][1], ws[m.b + i][2]
    known = [i for i in range(len(tw)) if st[i] is not None]
    if len(known) < 2: known, st[0], en[-1] = [0, len(tw) - 1], 0.0, d; st[-1], en[0] = d * .9, d * .1
    st = np.interp(range(len(tw)), known, [st[i] for i in known]); en = np.interp(range(len(tw)), known, [en[i] for i in known])
    words[s["id"]] = [[q, round(float(a), 3), round(float(b), 3)] for q, a, b in zip(tw, st, en)]
    # cues: break at sentences, then at commas or length
    cur = []
    def flush():
        global cur
        if cur: cues.append([t + (0.0 if cur[0] == 0 else st[cur[0]]), t + min(d, en[cur[-1]] + 0.25), " ".join(tw[i] for i in cur)]); cur = []
    for i, q in enumerate(tw):
        cur.append(i); L = len(" ".join(tw[j] for j in cur)); rest = len(" ".join(tw[i + 1:]))
        tail = len(re.split(r"(?<=[.?!])\s", " ".join(tw[i + 1:]))[0])  # left in this sentence
        if re.search(r"[.?!]$", q) and (L > 14 or rest == 0) or (q.endswith(",") and L > 34 and rest > 12) or (L > 64 and rest > 14 and tail > 20): flush()
    flush(); t += d + s["gap"]
total = round(t, 2); n = int(total * SR); v = np.zeros(n)
for p, y in clips: i = int(p * SR); v[i:i + len(y)] += y[: n - i]
(work / "timing.json").write_text(json.dumps(dict(seg=seg, words=words, total=total)))

mix = np.stack([v, v], 1)
if (work / "plan.json").exists() and "--bed" in sys.argv:
    # Original bed, synthesised here: slow open chords, low-passed, far under the voice. Plus a soft tick on each real click.
    rng = np.random.default_rng(7); chords = [(146.83, 220, 329.63, 440), (123.47, 185, 293.66, 440), (98, 196, 293.66, 392), (110, 164.81, 277.18, 369.99)]; bed = np.zeros((n, 2)); L = 14.0; tt = np.arange(int((L + 5) * SR)) / SR
    sh = np.clip(tt / 4.5, 0, 1) * np.clip((L + 5 - tt) / 5, 0, 1); sh = np.sin(sh * np.pi / 2) ** 2
    for c in range(int(total / L) + 1):
        for fz in chords[c % 4]:
            for ch in (0, 1):
                y = sum(np.sin(2 * np.pi * fz * h * (1 + d) * tt + rng.uniform(0, 6.28)) / h ** 1.9 for h in (1, 2, 3) for d in (-0.0011, 0.0009)) * sh * (147 / fz) ** 0.4; i = int(c * L * SR); m = min(len(y), n - i)
                if m > 0: bed[i:i + m, ch] += y[:m]
    bed = sosfiltfilt(butter(2, 900, "lp", fs=SR, output="sos"), bed, axis=0); bed *= db(-41) / np.sqrt(np.mean(bed ** 2))
    duck = db(-4 * np.clip(env(v, 60, 500) / db(-26), 0, 1)); fade = np.clip(np.arange(n) / SR / 3, 0, 1) * np.clip((n - np.arange(n)) / SR / 2.6, 0, 1); mix += bed * (duck * fade)[:, None]
    k = np.arange(int(0.05 * SR)) / SR; tick = (np.sin(2 * np.pi * 1700 * k) * np.exp(-k * 260) + 0.7 * np.sin(2 * np.pi * 420 * k) * np.exp(-k * 130)) * db(-31)
    for c in json.loads((work / "plan.json").read_text())["clicks"]: i = int(c * SR); mix[i:i + len(tick)] += tick[:, None]
sf.write(out_wav, mix, SR, subtype="PCM_24")


def ts(x): x = max(0, x); return f"{int(x // 3600):02d}:{int(x // 60 % 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}"


def wrap(q):
    if len(q) <= 42: return q
    c = [i for i, z in enumerate(q) if z == " "]; i = min(c, key=lambda j: abs(j - len(q) / 2)); return q[:i] + "\n" + q[i + 1:]


for i, c in enumerate(cues[:-1]): c[1] = min(max(c[1], c[0] + 1.0), cues[i + 1][0] - 0.04)
out_srt.write_text("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{wrap(q)}\n" for i, (a, b, q) in enumerate(cues)), encoding="utf-8")
print("total", total, "cues", len(cues), "longest", max(len(c[2]) for c in cues))
