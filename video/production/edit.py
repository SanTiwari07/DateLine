"""The edit: which captured state (lv_* states are the live Jira site) is on screen when, where the camera is, where the cursor goes.
All times hang off the narration, so changing a line re-times the picture. Units are CSS px in the 1600x900 capture."""
import json, re

CENTER = (800, 450, 1600)


def build(cap, seg, words, total):
    R = cap["rects"]
    def at(s, off=0.0): return seg[s][0] + off
    def end(s, off=0.0): return seg[s][1] + off
    def w(s, word, n=0, off=0.0):
        hits = [x for x in words[s] if re.sub(r"[^a-z0-9]", "", x[0].lower()).startswith(word)]
        if len(hits) <= n: raise KeyError(f"{s}: '{word}' not found in {[x[0] for x in words[s]]}")
        return seg[s][0] + hits[n][1] + off
    def mid(st, k): x, y, a, b = R[st][k]; return x + a / 2, y + b / 2
    shots, clicks = [], []
    def shot(t, imgs, cam, cur=(), free=False, fade=0.0): shots.append(dict(t=t, imgs=imgs, cam=cam, cur=list(cur), free=free, fade=fade))
    def click(t): clicks.append(t); return t

    # A. Four records, same framing, one hard cut each.
    for s, k in (("a1", "mkt"), ("a2", "sales"), ("a3", "ops"), ("a4", "legal")):
        x, y, a, b = R[f"rec_{k}"]["card"]
        t0 = 0 if s == "a1" else at(s, -0.22)
        nxt = {"a1": at("a2"), "a2": at("a3"), "a3": at("a4"), "a4": at("a5")}[s]
        shot(t0, [(t0, f"rec_{k}")], [(t0, (x + a / 2, y + 78, 668)), (nxt, (x + a / 2, y + 78, 640), "lin")], free=True)
    # The question is the app's own headline; the app arrives around it.
    t0 = at("a5", -0.3); b1 = at("b1")
    hx, hy = 555, 281
    shot(t0, [(t0, "h1only"), (b1 - 0.35, "overview", 0.7)],
         [(t0, (hx, hy, 800)), (b1 - 0.35, (hx, hy, 770), "lin"), (b1 + 1.9, CENTER), (at("b2", 0.2), (800, 446, 1560), "lin"), (w("b2", "shows", off=0.1), (800, 446, 1555), "lin"), (w("b2", "teams", off=0.5), (926, 650, 1150)), (w("b2", "right", off=-0.4), (926, 652, 1130), "lin"), (w("b2", "answer", off=0.5), (720, 300, 900)),
          (at("b3", -0.1), (720, 300, 900)), (at("b3", 1.7), (650, 366, 1300)), (end("b3", 0.1), (650, 366, 1300))], free="h1")
    # C. The conflict and its evidence.
    t0 = at("c1", -0.35); rv = mid("overview", "review"); ck = click(at("c1", 0.75))
    shot(t0, [(t0, "overview"), (ck - 0.25, "overview_h"), (ck, "seq:open_conflict"), (ck + 0.1, "conflict")],
         [(t0, (760, 410, 1300)), (ck + 0.1, (760, 410, 1300)), (ck + 1.7, (926, 545, 1290)), (w("c1", "marketing", off=-0.5), (926, 545, 1290)), (w("c1", "marketing", off=1.1), (1164, 566, 800)), (end("c1", 0.6), (1164, 566, 780), "lin")],
         [(t0, 960, 600), (ck - 0.15, *rv), (ck + 0.35, *rv), (ck + 1.5, 700, 1000)])
    t0 = at("c2", -0.35)
    shot(t0, [(t0, "timeline")], [(t0, (926, 440, 1300)), (w("c2", "four", off=0.2), (926, 440, 1290), "lin"), (w("c2", "so", off=0.6), (1010, 505, 1000)), (at("c3", -0.1), (1010, 505, 1000)), (at("c3", 1.3), (1030, 508, 700)), (w("c3", "it", off=0), (1030, 508, 690), "lin")])
    t0 = w("c3", "it", off=-0.25)
    shot(t0, [(t0, "why")], [(t0, (700, 700, 800)), (end("c3", 0.6), (690, 706, 760), "lin")])
    # D. What-if lab.
    t0 = at("d1", -0.35); op = mid("lab", "open"); ck = click(at("d3", 0.1))
    shot(t0, [(t0, "lab"), (ck - 0.25, "lab_h"), (ck, "seq:open_preview"), (ck + 0.1, "impact")],
         [(t0, (926, 400, 1300)), (w("d1", "tries", off=-0.2), (926, 400, 1280), "lin"), (w("d1", "nothing", off=0.2), (790, 385, 960)), (at("d2", -0.1), (790, 390, 950), "lin"),
          (at("d2", 1.2), (664, 452, 700)), (w("d2", "look", off=-0.1), (664, 452, 700)), (w("d2", "legal", off=0.6), (712, 458, 470)), (end("d2", 0.0), (712, 458, 462), "lin"),
          (ck - 0.05, (960, 452, 1240)), (ck + 0.15, (960, 452, 1240)), (ck + 1.5, (736, 655, 870)), (end("d3", 0.6), (720, 662, 830), "lin")],
         [(end("d2", -0.1), 1500, 800), (ck - 0.12, *op), (ck + 0.4, *op), (ck + 1.4, 1300, 1000)])
    # E. The reviewed follow-up in the sample, then the same launch on a live Jira site.
    t0 = at("e1", -0.45); cr = mid("impact", "create"); ck = click(w("e1", "prepares", off=-0.1))
    shot(t0, [(t0, "impact"), (ck - 0.25, "impact_h"), (ck, "seq:open_sheet"), (ck + 0.2, "sheet")],
         [(t0, (800, 400, 1150)), (ck + 0.05, (800, 400, 1150)), (ck + 1.3, (1250, 330, 700)), (w("e1", "exact", off=-0.4), (1250, 330, 700)), (w("e1", "exact", off=0.8), (1300, 450, 600)), (end("e1", 0.6), (1300, 455, 588), "lin")],
         [(t0, 1000, 560), (ck - 0.12, *cr), (ck + 0.3, *cr), (ck + 1.4, 1240, 800)])
    t0 = at("l1", -0.35); re_ = w("l1", "same", off=-0.2)
    shot(t0, [(t0, "lv_hold")], [(t0, CENTER), (re_, (795, 446, 1570), "lin"), (re_ + 1.7, (520, 292, 1040)), (at("l2", -0.2), (520, 292, 1020), "lin")])
    t0 = at("l2", -0.3); tk = mid("live", "task"); c1 = click(w("l2", "create", off=-0.15)); click(c1 + 0.19); got = w("l2", "got", off=-0.1); on = end("l2", 0.0)
    shot(t0, [(t0, "lv_sheet"), (c1 + 0.12, "lv_creating")], [(t0, (1130, 385, 940)), (got, (1130, 385, 905), "lin")], [(t0, 1330, 760), (c1 - 0.12, *tk), (got, *tk)])
    shot(got, [(got, "lv_created")], [(got, (1210, 215, 760)), (on, (1215, 210, 720), "lin")])
    shot(on, [(on, "lv_orn7")], [(on, (700, 330, 1120)), (at("f1", -0.2), (690, 326, 1075), "lin")])
    # F. Fix the source in Jira, recheck in Dateline. All live.
    t0 = at("f1", -0.2); so = w("f1", "so", off=-0.25)
    shot(t0, [(t0, "lv_linked")], [(t0, (660, 330, 980)), (so, (650, 326, 900), "lin")])
    d0 = mid("live", "date22"); d1 = mid("live", "edit22"); sv = mid("live", "save"); rc = mid("live", "recheck"); ck = click(so + 1.0); ty = w("f1", "updates", off=0.35); c2 = click(max(ty + 1.6, w("f1", "fifteenth", off=0.1)))
    shot(so, [(so, "lv_orn1_before"), (ck + 0.05, "lv_orn1_select"), (ty, "lv_orn1_typed"), (c2 + 0.1, "lv_orn1_saved")],
         [(so, (800, 400, 1420)), (ck - 0.2, (780, 390, 1380), "lin"), (ck + 1.2, (590, 330, 840)), (c2 + 0.4, (585, 332, 820), "lin")],
         [(so, 900, 560), (ck - 0.12, *d0), (ck + 0.2, *d0), (ck + 0.9, d1[0] + 34, d1[1] + 30), (ty + 0.5, d1[0] + 34, d1[1] + 30), (c2 - 0.12, *sv), (c2 + 0.4, *sv)])
    t0 = c2 + 0.42; ck = click(max(w("f1", "again", off=0.1), t0 + 0.75)); ok = w("f2", "marks", off=-0.55)
    shot(t0, [(t0, "lv_linked"), (ck + 0.04, "lv_checking"), (ok, "lv_verified")],
         [(t0, (960, 380, 1280)), (ok, (955, 380, 1255), "lin"), (ok + 1.3, (760, 372, 900)), (at("f3", -0.3), (755, 370, 880), "lin")],
         [(t0, 1300, 420), (ck - 0.12, *rc), (ck + 0.5, *rc), (ck + 1.7, 1420, 560)])
    t0 = at("f3", -0.3); pn = mid("live", "pending"); ty = w("f3", "records", off=-0.1); c2 = click(max(w("f3", "approval", off=0.55), ty + 0.9)); ps = w("f3", "every", off=-0.3)
    shot(t0, [(t0, "lv_orn4_select"), (ty, "lv_orn4_half"), (ty + 0.22, "lv_orn4_typed"), (c2 + 0.1, "lv_orn4_saved")],
         [(t0, (590, 332, 840)), (c2 + 0.5, (585, 334, 812), "lin")], [(t0, pn[0] + 44, pn[1] + 26), (ty + 0.4, pn[0] + 44, pn[1] + 26), (c2 - 0.12, *sv), (c2 + 0.5, *sv)])
    t0 = c2 + 0.55; f4 = at("f4")
    shot(t0, [(t0, "lv_passed")], [(t0, CENTER), (ps + 0.2, (800, 440, 1560), "lin"), (ps + 1.8, (800, 420, 1150)), (f4 - 0.1, (800, 420, 1135), "lin"), (f4 + 1.3, (680, 400, 740)), (w("f4", "the", off=-0.2), (680, 400, 715), "lin"), (w("f4", "the", off=1.7), (900, 450, 1400)), (end("f4", 0.7), (900, 450, 1385), "lin")])
    # G. A different scenario on the same engine.
    t0 = at("g1", -0.35); en = w("g1", "this", off=-0.1); ty = t0 + 0.7
    shot(t0, [(t0, "pal")] + [(ty + i * 0.13, f"pal_type:{i}") for i in range(5)] + [(en, "atlas")],
         [(t0, (800, 300, 1060)), (en - 0.05, (800, 300, 1040), "lin"), (en + 0.9, (880, 380, 1350)), (w("g1", "one"), (880, 380, 1330), "lin")])
    t0 = w("g1", "one", off=-0.25)
    shot(t0, [(t0, "atlas_f0")], [(t0, (926, 440, 1300)), (w("g1", "another", off=-0.2), (926, 465, 1230), "lin"), (w("g1", "another", off=0.0), (926, 465, 1229), "lin"), (at("g2"), (926, 480, 1200), "lin")])
    t0 = at("g2", -0.3)
    shot(t0, [(t0, "atlas_f1")], [(t0, (926, 440, 1300)), (w("g2", "same", off=-0.25), (926, 470, 1210), "lin")])
    t0 = w("g2", "same", off=-0.25)
    shot(t0, [(t0, "atlas_findings")], [(t0, (926, 390, 1300)), (end("g2", 0.6), (900, 400, 1200), "lin")])
    # H. How it works.
    t0 = at("h1", -0.3)
    shot(t0, [(t0, "gfx:flow")], None, fade=0.3)
    shot(at("h3", -0.25), [(at("h3", -0.25), "gfx:tests")], None)
    # I. Three beats, then home. First and last are the live site.
    t0 = at("i1", -0.3)
    shot(t0, [(t0, "lv_conflict")], [(t0, (926, 560, 1300)), (t0 + 2.4, (926, 562, 1245), "lin")])
    t0 = w("i1", "preview", off=-0.15)
    shot(t0, [(t0, "lab")], [(t0, (926, 440, 1260)), (t0 + 2.4, (926, 445, 1200), "lin")])
    t0 = w("i1", "verify", off=-0.15)
    shot(t0, [(t0, "lv_verified")], [(t0, (926, 400, 1290)), (t0 + 2.4, (926, 402, 1235), "lin")])
    t0 = at("i2", -0.3); e0 = w("i2", "before", off=-0.2)
    shot(t0, [(t0, "lv_passed")], [(t0, (830, 440, 1330)), (e0 + 0.6, (800, 448, 1440), "lin")])
    shot(e0, [(e0, "gfx:end")], None, fade=0.5)
    gfx = dict(flow=dict(t0=at("h1", -0.3), t1=at("h3", -0.2), w=dict(app=w("h1", "forge", off=-0.2), jira=w("h1", "jira", off=-0.1), conf=w("h1", "confluence", off=-0.1), user=w("h1", "own", off=-0.4), rules=w("h2", "eight", off=0.0), same=w("h2", "same", off=0.0))),
               tests=dict(t0=at("h3", -0.25), t1=at("i1", -0.25), w={}), end=dict(t0=e0, t1=total + 0.1, w={}))
    for g in gfx.values(): g["w"] = {k: round(v - g["t0"], 3) for k, v in g["w"].items()}
    return shots, sorted(clicks), gfx
