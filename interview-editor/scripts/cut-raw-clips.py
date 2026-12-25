"""Raw 9:16 clips from a landscape interview: hard cuts, captions, name tag. No graphics.

Usage: python3 -I cut-raw-clips.py <clips.json> <src.mov> <a16.wav> <words.json> <faces.json> <outdir>
clips.json: {"nameTag": "...", "green": [...], "red": [...], "fixes": {"<t>": "word"},
             "clips": [{"id": "...", "segs": [[from, to], ...], "startAt": {...}}]}
Each seg keeps the Whisper words whose start is in [from, to]; cut points snap to the quietest
10ms in the gap around them so no word is clipped.
"""
import json, subprocess, sys, wave, os, re
import numpy as np

cfg_p, src, wav, words_p, faces_p, out = sys.argv[1:7]
cfg = json.load(open(cfg_p)); W = json.load(open(words_p)); F = json.load(open(faces_p))
w = wave.open(wav); AUD = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
hop = 160; rms = np.sqrt(np.convolve(AUD ** 2, np.ones(480) / 480, "same")[::hop])  # 10ms, 30ms window

_WM = None
def _model():
    global _WM
    if _WM is None:
        from faster_whisper import WhisperModel
        _WM = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=4)
    return _WM

norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())

def fix_start(st, first, hard_min):
    """Re-transcribe 2.5s from the cut; if a stray word comes before the expected first word, skip past it."""
    seg = AUD[int(st * 16000):int((st + 2.5) * 16000)]
    pad = np.zeros(8000, np.float32)
    res, _ = _model().transcribe(np.concatenate([pad, seg.astype(np.float32)]), language="en", word_timestamps=True)
    ws_ = [(norm(w.word), w.start - 0.5, w.end - 0.5) for r_ in res for w in r_.words]
    for k, (w_, s_, e_) in enumerate(ws_[:5]):
        if w_ == norm(first):
            if k == 0: return st + max(0, s_ - 0.12) if s_ > 0.3 else st
            prev_e = ws_[k - 1][2]
            lo, hi = st + max(prev_e, 0), st + s_
            return max(hard_min, quiet(lo, hi) if hi - lo > 0.02 else hi - 0.03)
    return st

def fix_end(en, last_e, next_s):
    """Keep going until the voice actually stops (whisper word ends are often early)."""
    thr = max(0.006, float(np.percentile(rms[int((en - 2) * 100):int(en * 100)], 60)) * 0.12)
    cap = min(max(next_s - 0.03, last_e + 0.3), last_e + 0.9)
    t = int(last_e * 100)
    while t < int(cap * 100):
        if all(rms[t:t + 12] < thr): return min(cap, t / 100 + 0.1)
        t += 1
    return max(en, cap)

def quiet(t0, t1):
    i0, i1 = int(t0 * 100), max(int(t0 * 100) + 1, int(t1 * 100))
    return (i0 + int(np.argmin(rms[i0:i1]))) / 100

fixes = {float(k): v for k, v in cfg.get("fixes", {}).items()}
def text(wd):
    for t, v in fixes.items():
        if abs(wd["s"] - t) < 0.03: return v
    return wd["w"]

def pair_x(t0, t1):
    xs = []
    for s in F["samples"]:
        if t0 <= s["t"] <= t1 and s["faces"]:
            f = sorted(s["faces"], key=lambda f: -f[2])[:2]
            xs.append(sum(p[0] for p in f) / len(f) if len(f) == 2 and abs(f[0][0] - f[1][0]) > 150 else None)
    xs = [x for x in xs if x]
    return float(np.median(xs)) if xs else 1056.0

def build_tracks():
    """Follow guest + host faces through the whole video (YuNet faces: [x, y, w, score])."""
    g = h = None; T = []
    for s_ in F["samples"]:
        fs = [f for f in s_["faces"] if f[2] >= 70 and f[1] < 560]
        if g is None:
            if len(fs) >= 2:
                fs.sort(key=lambda f: -f[2]); g0 = fs[0]
                rest = [f for f in fs[1:] if 150 < f[0] - g0[0] < 800]
                if rest: g, h = g0[0], rest[0][0]
            T.append((s_["t"], g, h)); continue
        def pick(prev, other):
            c = [f for f in fs if abs(f[0] - prev) < 220 and abs(f[0] - other) > 120]
            return min(c, key=lambda f: abs(f[0] - prev))[0] if c else prev
        g, h = pick(g, h), pick(h, g)
        T.append((s_["t"], g, h))
    first = next((r for r in T if r[1] is not None), (0, 760, 1300))
    return [(t, a if a is not None else first[1], b if b is not None else first[2]) for t, a, b in T]
TRACK = build_tracks()
if cfg.get("swapSides"): TRACK = [(t, b, a_) for t, a_, b in TRACK]

def face_track(t0, t1, who):
    k = 1 if who == "guest" else 2
    pts = [(r[0], r[k]) for r in TRACK if t0 - 0.5 <= r[0] <= t1 + 0.5]
    ks, t = [], t0
    while t <= t1 + 0.01:
        near = [x for tt, x in pts if abs(tt - t) <= 0.5] or [min(pts, key=lambda q: abs(q[0] - t))[1]]
        ks.append([t - t0, float(np.median(near))]); t += 0.5
    xs = [k_[1] for k_ in ks]
    for i in range(len(ks)): ks[i][1] = float(np.mean(xs[max(0, i - 2): i + 3]))
    return ks

def x_expr(ks, cw):
    c = lambda x: int(min(1920 - cw, max(0, x - cw / 2)))
    if len(ks) == 1: return str(c(ks[0][1]))
    e = str(c(ks[-1][1]))
    for (ta, xa), (tb, xb) in reversed(list(zip(ks, ks[1:]))):
        e = f"if(lt(t\\,{tb:.2f})\\,{c(xa)}+({c(xb)}-{c(xa)})*(t-{ta:.2f})/{tb - ta:.2f}\\,{e})"
    return e

CW, CH = 1350, 1080            # source crop (5:4) -> panel 1080x864
PY = 360                       # panel top in the 1080x1920 frame
green = {g.upper() for g in cfg.get("green", [])}; red = {r.upper() for r in cfg.get("red", [])}

def ass_time(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

SPEAKER = cfg.get("layout") == "speaker"
CAP_V, TAG_V = (1150, 1320) if SPEAKER else (1010, 1290)
os.makedirs(out, exist_ok=True)
for clip in cfg["clips"]:
    segs, caps, t_out, tag_at = [], [], 0.0, None
    for seg in clip["segs"]:
        fr, to = seg[0], seg[1]; who = seg[2] if len(seg) > 2 else None
        ws = [x for x in W if fr - 0.06 <= x["s"] <= to + 0.06 and not x.get("skip")]
        idx0, idx1 = W.index(ws[0]), W.index(ws[-1])
        prev_e = W[idx0 - 1]["e"] if idx0 else 0
        nxt_s = W[idx1 + 1]["s"] if idx1 + 1 < len(W) else ws[-1]["e"] + 0.5
        st = clip.get("startAt", {}).get(str(fr)) or quiet(max(prev_e, ws[0]["s"] - 0.35), ws[0]["s"] - 0.02)
        en = clip.get("endAt", {}).get(str(to)) or quiet(ws[-1]["e"] + 0.05, min(nxt_s, ws[-1]["e"] + 0.45))
        if str(fr) not in clip.get("startAt", {}): st = fix_start(st, ws[0]["w"], prev_e - 0.02 if False else 0)
        if str(to) not in clip.get("endAt", {}): en = fix_end(en, ws[-1]["e"], nxt_s)
        if segs and segs[-1][1] > st and segs[-1][0] < st: st = segs[-1][1]
        pieces = [(st, en)]
        mp = cfg.get("maxPause", 0)
        if mp:
            thr = max(0.006, float(np.percentile(rms[int(st * 100):int(en * 100)], 60)) * 0.12)
            pieces, a, i = [], st, int(st * 100)
            quiet_run = None
            while i < int(en * 100):
                q = rms[i] < thr
                if q and quiet_run is None: quiet_run = i
                if (not q or i == int(en * 100) - 1) and quiet_run is not None:
                    q0, q1 = quiet_run / 100, i / 100
                    if q1 - q0 > mp and q0 > st + 0.1 and q1 < en - 0.1:
                        pieces.append((a, q0 + 0.18)); a = q1 - 0.15
                    quiet_run = None
                i += 1
            pieces.append((a, en))
        if tag_at is None and who == "guest": tag_at = t_out + 0.4
        outs = []
        for a, b in pieces:
            segs.append((a, b, face_track(a, b, who) if SPEAKER else pair_x(a, b)))
            outs.append(t_out); t_out += b - a
        for x in ws:
            k = max([j for j, (a, b) in enumerate(pieces) if a - 0.2 <= x["s"]] or [0])
            a, b = pieces[k]
            s0 = min(max(x["s"], a), b - 0.05)
            caps.append((s0 - a + outs[k], max(s0 + 0.08, min(x["e"], b)) - a + outs[k], text(x), who))
    total = t_out
    # caption groups: up to 3 words, break after punctuation
    groups, g = [], []
    for c in caps:
        if not c[2]: continue
        if g and len(c) > 3 and c[3] != g[-1][3]: groups.append(g); g = []
        g.append(c)
        if len(g) == 3 or re.search(r"[.,?!]$", c[2]): groups.append(g); g = []
    if g: groups.append(g)
    ev = []
    for i, g in enumerate(groups):
        s = g[0][0]; e = groups[i + 1][0][0] if i + 1 < len(groups) else total
        e = min(e, g[-1][1] + 0.6) if i + 1 == len(groups) or len(g[-1]) < 4 or groups[i + 1][0][3] == g[-1][3] else min(e, g[-1][1] + 0.15)
        def col(wd):
            k = re.sub(r"[^\w']", "", wd.upper())
            return "{\\c&H5EE34A&}" if k in green else "{\\c&H4A4AFF&}" if k in red else "{\\c&HFFFFFF&}"
        line = " ".join(col(x[2]) + re.sub(r"[.,]$", "", x[2].upper()) for x in g)
        ev.append(f"Dialogue: 0,{ass_time(s)},{ass_time(e)},Cap,,0,0,0,,{line}")
    ev.append(f"Dialogue: 1,{ass_time(tag_at or 3.0)},{ass_time((tag_at or 3.0) + 3.5)},Tag,,0,0,0,,{{\\fad(150,150)}}{cfg['nameTag']}")
    if cfg.get("endCard"): ev.append(f"Dialogue: 2,{ass_time(max(0, total - 2.8))},{ass_time(total)},End,,0,0,0,,{{\\fad(120,0)}}{cfg['endCard']}")
    ass = os.path.join(out, clip["id"] + ".ass")
    open(ass, "w").write(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display Black,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,2,8,90,90,{CAP_V},1
Style: End,Inter Display Black,62,&H00000000,&H00000000,&H003CC9FF,&H003CC9FF,-1,0,0,0,100,100,1,0,3,18,0,8,90,90,{cfg.get("endCardV", CAP_V - 135)},1
Style: Tag,Inter Display Bold,44,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,3,1,8,90,90,{TAG_V},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")
    parts = []
    for i, (st, en, px) in enumerate(segs):
        d = en - st
        vf = f"fps=30,crop=608:1080:{x_expr(px, 608)}:0,scale=1080:1920:flags=lanczos" if SPEAKER else f"fps=30,crop={CW}:{CH}:{int(min(1920 - CW, max(0, px - CW / 2)))}:0"
        sp = os.path.join(out, f"_{clip['id']}_{i}.mkv"); parts.append(sp)
        bl = [(max(0, b0 - st), min(d, b1 - st)) for b0, b1 in cfg.get("bleep", []) if b1 > st and b0 < en]
        mute = "".join(f",volume=0:enable='between(t,{a:.3f},{b:.3f})'" for a, b in bl)
        beep = "+".join(f"between(t,{a:.3f},{b:.3f})" for a, b in bl) or "0"
        af = (f"[0:a]afade=t=in:d=0.012,afade=t=out:st={d - 0.015:.3f}:d=0.015{mute}[m];"
              f"sine=f=1000:r=48000:d={d:.3f},volume='1.6*({beep})':eval=frame[bp];[m][bp]amix=inputs=2:normalize=0:duration=first[ao]")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{st:.3f}", "-i", src, "-t", f"{d:.3f}",
                        "-filter_complex", f"[0:v]{vf}[vo];{af}", "-map", "[vo]", "-map", "[ao]",
                        "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-c:a", "pcm_s16le", sp], check=True)
    n = len(parts); fc = []
    fc.append("".join(f"[{i}:v][{i}:a]" for i in range(n)) + f"concat=n={n}:v=1:a=1[cv][ca]")
    if SPEAKER: fc.append(f"[cv]ass={ass}[vo]")
    else:
        fc.append("[cv]split[f][b]")
        fc.append("[b]scale=-2:1920,crop=1080:1920,boxblur=30:3,eq=brightness=-0.12:saturation=0.8[bg]")
        fc.append("[f]scale=1080:864[fg]")
        fc.append(f"[bg][fg]overlay=0:{PY},ass={ass}[vo]")
    fc.append("[ca]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[ao]")
    mp4 = os.path.join(out, clip["id"] + ".mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *sum((["-i", q] for q in parts), []), "-filter_complex", ";".join(fc), "-map", "[vo]", "-map", "[ao]",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", mp4], check=True)
    for q in parts: os.remove(q)
    print(clip["id"], f"{total:.1f}s", [(round(s, 2), round(e, 2)) for s, e, _ in segs], f"{os.path.getsize(mp4) / 1e6:.1f}MB")
    print("   ", " ".join(c[2] for c in caps))
