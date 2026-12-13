"""Premium montages: the 4 intro styles (16:9) + the motivation clip (9:16 and 16:9).
Extracts graded, loudness-matched clips, aligns captions to word timestamps, synthesises an
original score + SFX, writes src/montages.generated.ts. Footage is local (gitignored)."""
import json, os, subprocess, wave
import numpy as np
from scipy.signal import butter, lfilter, fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCR = "/tmp/claude-0/s/432386567936/scratchpad"
DRIVE, TX = f"{SCR}/drive/full", f"{SCR}/tx"
# key: (file, orientation, words file)
SRC = {
    "SH": (f"{ROOT}/public/interviews/sharky.mp4", "h", f"{ROOT}/interviews/sharky-main/words.json"),
    "AP": (f"{ROOT}/public/interviews/ap-ep6.mp4", "h", f"{ROOT}/interviews/ap-ep5-raw/words.json"),
    "TD": (f"{ROOT}/raw/teddy-brown.MOV", "h", f"{TX}/teddy.json"),
    "KR": (f"{DRIVE}/kyleriley.mov", "v", f"{TX}/kyleriley.json"),
    "T2": (f"{DRIVE}/t2theb.mov", "v", f"{TX}/t2theb.json"),
    "MHR": (f"{DRIVE}/mhrinterview.mov", "v", f"{TX}/mhrinterview.json"),
}
# default framing: x-centre (0..1) of the speaker for 9:16 crops of landscape footage,
# y-offset (0..1) for 16:9 crops of portrait footage
YOFF = {"KR": 0.10, "T2": 0.27, "MHR": 0.08}
PRE, POST, FPS, LOGO = 0.08, 0.22, 30, 66

GRADES = {
    # teal shadows / warm highlights, lifted blacks, soft highlight roll-off
    "cine": "eq=contrast=1.10:saturation=0.86:gamma=0.97,colorbalance=rs=-0.05:gs=-0.01:bs=0.06:rh=0.05:gh=0.01:bh=-0.05,curves=master='0/0.035 0.25/0.21 0.75/0.79 1/0.96'",
    "warm": "eq=contrast=1.12:saturation=0.82:gamma=0.96,colorbalance=rs=0.02:bs=-0.02:rh=0.07:gh=0.02:bh=-0.07,curves=master='0/0.04 0.25/0.21 0.75/0.8 1/0.95'",
    "bw": "hue=s=0,eq=contrast=1.28:gamma=0.92,curves=master='0/0.03 0.3/0.22 0.7/0.78 1/0.97'",
    "natural": "eq=contrast=1.06:saturation=1.02,colorbalance=bs=0.02:rh=0.03:bh=-0.02,curves=master='0/0.02 0.25/0.22 0.75/0.78 1/0.98'",
}

def C(k, s, e, text, gold="", red="", stamp=None, cx=0.5):
    return dict(k=k, s=s, e=e, text=text, gold=gold, red=red, stamp=stamp, cx=cx)

GOLD, RED, WHITE = "#E8C670", "#FF4D4D", "#FFFFFF"
INTROS = [
    dict(id="intro-questions", look="natural", sfx="tick", score=None, clips=[
        C("SH", 0.00, 0.76, "Who am I here with today?", "today"),
        C("AP", 0.00, 1.28, "Who am I here with today?", "today"),
        C("T2", 0.00, 0.90, "Who am I here with today?", "today"),
        C("TD", 234.32, 236.46, "I'm 18, what advice can you give me?", "18 advice"),
        C("AP", 359.18, 360.34, "Am I invited? That's the real question.", "invited"),
    ]),
    dict(id="intro-realtalk", look="bw", sfx="drone", score="dark", clips=[
        C("SH", 84.54, 87.38, "I've opened like 64 businesses, about 60 of them have failed", "64", "60 failed"),
        C("TD", 153.12, 155.76, "Look him in his eyes and you can see it in his eyes", "eyes"),
        C("MHR", 16.32, 18.04, "I felt like a failure. I didn't know what to do.", "", "failure"),
        C("AP", 719.80, 722.44, "Forget the haters, man. Forget the background noise.", "", "haters noise"),
    ]),
    dict(id="intro-bloopers", look="natural", sfx="pop", score=None, end_stamp=("REAL PEOPLE.", GOLD), clips=[
        C("AP", 177.90, 179.18, "What was I going to say? One sec", "sec"),
        C("TD", 231.64, 234.02, "What, you're 18? You're 18? Wait, what'd you say?", "18"),
        C("T2", 55.90, 58.20, "Mmm, I don't know, man. Haha", "haha"),
        C("KR", 7.94, 9.40, "Uh, we had no choice.", "choice"),
        C("SH", 154.24, 155.42, "In terms of wisdom, 70.", "70"),
        C("AP", 365.06, 366.66, "I'm going to have a double smash burger.", "burger"),
    ]),
    dict(id="intro-rollercoaster", look="warm", sfx="thump", score="pulse", clips=[
        C("SH", 0.00, 0.76, "Who am I here with today?", "today"),
        C("TD", 75.04, 77.90, "I like getting punched, ask anyone. I don't like getting punched", "", "punched"),
        C("SH", 84.54, 87.38, "I've opened like 64 businesses, about 60 of them have failed", "64", "60 failed"),
        C("T2", 56.38, 58.20, "I don't know, man. Haha", "haha"),
        C("AP", 719.80, 721.06, "Forget the haters, man.", "", "haters"),
        C("TD", 101.14, 101.94, "I've not lost any.", "any"),
    ]),
]
MOTIVATION = [
    C("SH", 84.54, 87.38, "I've opened like 64 businesses, about 60 of them have failed.", "64", "60 failed", ("60 FAILED.", RED, "failed"), cx=0.60),
    C("SH", 223.28, 227.90, "Our age right now, we're scared of failing. We're scared of making mistakes. And we're scared of people judging us.", "", "scared failing mistakes judging", cx=0.29),
    C("MHR", 16.32, 19.38, "I felt like a failure. I didn't know what to do. I was just clueless. I was just lost.", "", "failure lost"),
    C("SH", 95.76, 96.98, "You have to grind and grind and grind.", "grind", "", ("GRIND.", GOLD, "grind."), cx=0.64),
    C("MHR", 87.90, 92.52, "It's very important for you to find the solution to every single problem and don't give up.", "solution give up", "", ("DON'T GIVE UP.", GOLD, "up.")),
    C("AP", 719.80, 724.44, "Forget the haters, man. Forget the background noise. Do what you're doing. Keep doing what you're doing.", "keep doing", "haters noise", cx=0.31),
    C("SH", 229.94, 231.12, "Middle finger to everyone.", "everyone", "", cx=0.66),
    C("SH", 234.38, 246.68, "You have to have F the world mentality. You have to believe in yourself because the world is going to try to put you down. Your friends might try to put you down, your family might try to put you down, your enemies are going to try to put you down, but if you've got a bulletproof iron mindset, people can't put you down.",
      "believe yourself bulletproof iron mindset can't", "down", ("BULLETPROOF.", GOLD, "bulletproof"), cx=0.66),
    C("SH", 249.82, 256.84, "Until you become the man that you saw yourself as before you was that man, then everyone will see you eventually in the same light that you see yourself.", "become man see yourself.", "", cx=0.66),
]

# ---------------------------------------------------------------- words
_cache = {}
def tx_words(k):
    if k not in _cache:
        d = json.load(open(SRC[k][2]))
        if isinstance(d, dict):
            ws = [(w[0], w[1], w[2]) for v in d.values() for w in v]
        else:
            ws = [(w["w"].strip(), w["s"], w["e"]) for s in d for w in s["words"]]
        _cache[k] = sorted(ws, key=lambda x: x[1])
    return _cache[k]

norm = lambda s: "".join(ch for ch in s.lower() if ch.isalnum() or ch == "'")

def align(c, a):
    """Caption tokens (exact text we wrote) get the transcript's word times; times are frames from clip start."""
    tw = [w for w in tx_words(c["k"]) if c["s"] - 0.05 <= w[1] <= c["e"] + 0.02]
    toks = c["text"].split()
    gold = {norm(x) for x in c["gold"].split()}
    red = {norm(x) for x in c["red"].split()}
    out = []
    for i, t in enumerate(toks):
        if len(tw) == len(toks):
            s, e = tw[i][1], tw[i][2]
        elif tw:
            j = min(len(tw) - 1, int(i * len(tw) / len(toks)))
            s, e = tw[j][1], tw[j][2]
        else:
            s = c["s"] + (c["e"] - c["s"]) * i / len(toks); e = s + 0.2
        col = "gold" if norm(t) in gold else "red" if norm(t) in red else None
        out.append(dict(t=t, s=max(0, round((s - a) * FPS)), e=round((e - a) * FPS), **({"c": col} if col else {})))
    return out

def groups(words, vertical):
    """2-4 words per caption, break on punctuation or pauses."""
    gs, cur = [], []
    maxw, maxc = (3, 16) if vertical else (4, 24)
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        chars = sum(len(x["t"]) + 1 for x in cur)
        brk = nxt is None or w["t"][-1] in ".,?!" or len(cur) >= maxw or chars + len(nxt["t"]) > maxc or nxt["s"] - w["e"] > 9
        if brk:
            gs.append(dict(s=cur[0]["s"], words=cur)); cur = []
    if cur:
        gs.append(dict(s=cur[0]["s"], words=cur))
    return gs

# ---------------------------------------------------------------- video
def extract(c, out, W, H, look):
    path, orient, _ = SRC[c["k"]]
    a, b = max(0, c["s"] - PRE), c["e"] + POST
    frames = round((b - a) * FPS); dur = frames / FPS
    if W > H:  # 16:9 output
        crop = "" if orient == "h" else f"crop=iw:iw*9/16:0:ih*{YOFF[c['k']]},"
    else:  # 9:16 output
        crop = f"crop=ih*9/16:ih:max(0\\,min(iw-ih*9/16\\,iw*{c['cx']}-ih*9/32)):0," if orient == "h" else ""
    up = 1.6 if (W < H and orient == "h") or (W > H and orient == "v") else 1.0
    sharpen = ",unsharp=5:5:0.55:5:5:0" if up > 1 else ",unsharp=3:3:0.25:3:3:0"
    vf = f"{crop}scale={W}:{H}:flags=lanczos{sharpen},{GRADES[look]},fps=30,format=yuv420p"
    af = f"highpass=f=70,loudnorm=I=-15:TP=-1.5:LRA=9,afade=t=in:d=0.02,afade=t=out:st={dur-0.04:.3f}:d=0.04,aresample=48000"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", path, "-t", f"{dur:.3f}", "-vf", vf, "-af", af,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-c:a", "aac", "-b:a", "256k", "-ac", "2", out], check=True)
    return frames, a

# ---------------------------------------------------------------- audio
SR = 48000
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(SR * d)) / SR

def lp(x, fc, order=2):
    b, a = butter(order, min(fc, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, fc):
    b, a = butter(2, fc / (SR / 2), "high"); return lfilter(b, a, x)

def reverb(x, secs=2.2, mix=0.35):
    t = tt(secs); ir = rng.standard_normal(len(t)) * np.exp(-t * 6.9 / secs); ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - mix) + fftconvolve(x, ir)[: len(x)] * mix * 1.4

def place(o, sig, t):
    i = int(t * SR)
    if i >= len(o): return
    e = min(len(o), i + len(sig)); o[i:e] += sig[: e - i]

def boom(d=2.2, f0=70, amp=1.0):
    t = tt(d); f = f0 * np.exp(-t * 6) + 30
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.3) + lp(rng.standard_normal(len(t)) * np.exp(-t * 22), 2500) * 0.9) * amp

def whoosh(d=0.45, amp=0.3):
    t = tt(d); env = np.sin(np.pi * t / d) ** 2
    return hp(lp(rng.standard_normal(len(t)), 3500), 400) * env * amp

def riser(d=1.6, amp=0.4):
    t = tt(d); nz = rng.standard_normal(len(t))
    r = np.zeros_like(t)
    for k in range(8):  # rising filter sweep
        seg = slice(k * len(t) // 8, (k + 1) * len(t) // 8)
        r[seg] = lp(nz, 300 + 900 * k)[seg]
    sw = np.sin(2 * np.pi * np.cumsum(200 + 1400 * (t / d) ** 2) / SR) * 0.15
    return (r + sw) * (t / d) ** 2.2 * amp

def saw(f, n, det=(-0.12, 0.0, 0.11)):
    out = np.zeros(n); t = np.arange(n) / SR
    for c in det:
        ph = (f * 2 ** (c / 12) * t + rng.random()) % 1.0; out += 2 * ph - 1
    return out / len(det)

def note(f, d, amp=0.2):
    """felt-piano-ish: a few decaying partials"""
    t = tt(d)
    s = sum(np.sin(2 * np.pi * f * h * t) * a * np.exp(-t * (2.2 + h * 1.4)) for h, a in [(1, 1), (2, .4), (3, .18), (4, .08)])
    return s * np.minimum(1, t / 0.004) * amp

def score(kind, T, marks):
    """Original score. marks: dict of section times (secs)."""
    n = int(SR * T); o = np.zeros(n)
    bpm = 70 if kind != "pulse" else 92
    beat = 60 / bpm; bar = beat * 4
    A, F, Cn, G, Dm, E = 220.0, 174.61, 261.63, 196.0, 146.83, 164.81
    prog = [(A, [0, 3, 7]), (F, [0, 4, 7]), (Cn, [0, 4, 7]), (G, [0, 4, 7])]  # i VI III VII
    drop, end = marks.get("drop", T * 0.6), marks["logo"]
    calm = marks.get("calm", end)
    k = 0; t0 = 0.0
    while t0 < end:
        root, iv = prog[k % 4]; d = min(bar, end - t0) + 0.6
        nn = int(SR * d); env = np.minimum(1, np.arange(nn) / (SR * 0.5)) * np.minimum(1, (nn - np.arange(nn)) / (SR * 0.6))
        bright = 650 if t0 < marks.get("build", drop) else (1300 if t0 < drop else (2600 if t0 < calm else 1100))
        pad = sum(saw(root / 2 * 2 ** (i / 12), nn) for i in iv) + saw(root / 4, nn) * 0.5
        if t0 >= drop and t0 < calm:
            pad += sum(saw(root * 2 ** (i / 12), nn) for i in iv) * 0.5
        pad = lp(pad, bright) * env * 0.22
        sub = np.sin(2 * np.pi * root / 4 * np.arange(nn) / SR) * env * 0.35
        place(o, pad + sub, t0)
        if t0 >= marks.get("build", drop) or kind == "pulse":  # arpeggio
            seq = [0, 7, 12, 3 if iv[1] == 3 else 4, 12, 7, 15 if iv[1] == 3 else 16, 12]
            for j, s in enumerate(seq):
                tn = t0 + j * beat / 2
                if tn < end: place(o, note(root * 2 ** (s / 12), 1.2, 0.07 if t0 < drop else 0.09), tn)
        k += 1; t0 += bar
    # heartbeat / kick
    t = marks.get("build", drop) if kind != "pulse" else 0.0
    while t < end - 0.2:
        kk = boom(0.35, 85, 0.5 if t < drop else 0.75)
        place(o, kk, t)
        if t < drop and kind != "pulse": place(o, boom(0.3, 75, 0.3), t + beat * 0.35)
        t += beat if (t >= drop and t < calm) or kind == "pulse" else beat * 2
    o = reverb(o, 2.4, 0.38)
    if "drop" in marks:
        place(o, riser(1.8, 0.35), drop - 1.8)
        place(o, boom(3.0, 60, 1.1), drop)
    fe = int(SR * 0.5); o[int(SR * end) - fe:int(SR * end)] *= np.linspace(1, 0, fe); o[int(SR * end):] = 0
    rms = np.sqrt(np.mean(o[: int(SR * end)] ** 2)) + 1e-9
    return o * (10 ** (-27 / 20) / rms)  # sit well under -15 LUFS dialogue

def sfx(kind, cuts, stamps, T, logo_at):
    n = int(SR * T); o = np.zeros(n)
    for c in cuts[1:]:
        place(o, whoosh(0.35, 0.16), max(0, c - 0.2))
        if kind == "tick":
            t = tt(0.06); place(o, np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 90) * 0.22, c)
        elif kind == "pop":
            t = tt(0.12); f = 900 * np.exp(-t * 30) + 200; place(o, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35) * 0.3, c)
        elif kind in ("thump", "drone"):
            place(o, boom(0.4, 90, 0.4), c)
    for s in stamps:
        place(o, boom(1.2, 65, 0.65), s)
        place(o, whoosh(0.25, 0.25), max(0, s - 0.12))
    place(o, riser(1.0, 0.3), logo_at - 1.0)
    place(o, boom(2.2, 70, 1.0), logo_at)
    t = tt(1.8); place(o, sum(np.sin(2 * np.pi * q * t) * a for q, a in [(880, .05), (1320, .03), (1760, .02)]) * np.exp(-t * 2), logo_at + 0.05)
    if kind == "drone":
        t = tt(logo_at); place(o, (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.5 * t)) * 0.07 * np.clip(t, 0, 1), 0)
    return reverb(o, 1.4, 0.2)

def write(o, path):
    fe = int(SR * 0.3); o = o.copy(); o[-fe:] *= np.linspace(1, 0, fe)
    o = np.tanh(o * 1.1); peak = np.max(np.abs(o)); o = o / peak * 0.85 if peak > 0.85 else o
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.stack([o, o], 1) * 32767).astype("<i2").tobytes())

# ---------------------------------------------------------------- build
def build(mid, clips, W, H, look, sfx_kind, score_kind, end_stamp=None, marks_fn=None):
    d = f"{ROOT}/public/montage/{mid}"; os.makedirs(d, exist_ok=True)
    out, at, cuts, stamps = [], 0, [], []
    for i, c in enumerate(clips):
        fr, a = extract(c, f"{d}/c{i}.mp4", W, H, look)
        ws = align(c, a)
        st = None
        if c["stamp"]:
            txt, col, word = c["stamp"]
            hit = next((w for w in ws if norm(w["t"]) == norm(word)), ws[-1])
            st = dict(text=txt, color=col, at=hit["s"]); stamps.append((at + hit["s"]) / FPS)
        out.append(dict(src=f"c{i}", frames=fr, groups=groups(ws, H > W), **({"stamp": st} if st else {})))
        cuts.append(at / FPS); at += fr
        print(f"  {mid} c{i} {fr/FPS:.2f}s")
    if end_stamp:
        last = out[-1]; last["stamp"] = dict(text=end_stamp[0], color=end_stamp[1], at=max(0, last["frames"] - 26))
        stamps.append((at - 26) / FPS)
    T = (at + LOGO) / FPS; logo_at = at / FPS
    fx = sfx(sfx_kind, cuts, stamps, T, logo_at)
    write(fx, f"{d}/sfx.wav")
    has_score = score_kind is not None
    if has_score:
        marks = marks_fn(cuts, stamps, logo_at) if marks_fn else {"logo": logo_at, "build": cuts[1]}
        write(fx + score(score_kind, T, marks), f"{d}/mix.wav")
    print(f"{mid}: {T:.1f}s")
    return dict(id=mid, width=W, height=H, letterbox=W > H, logoAt=at, frames=at + LOGO, hasScore=has_score, clips=out)

if __name__ == "__main__":
    import sys
    only = sys.argv[1:]
    res = []
    gen_path = f"{ROOT}/src/montages.generated.ts"
    for it in INTROS:
        if only and it["id"] not in only: continue
        res.append(build(it["id"], it["clips"], 1920, 1080, it["look"], it["sfx"], it["score"], it.get("end_stamp")))
    mot_marks = lambda cuts, stamps, logo: {"build": cuts[3], "drop": cuts[7], "logo": logo}
    for mid, W, H in [("motivation-9x16", 1080, 1920), ("motivation-16x9", 1920, 1080)]:
        if only and mid not in only: continue
        res.append(build(mid, MOTIVATION, W, H, "cine", "thump", "epic", marks_fn=mot_marks))
    if only and os.path.exists(f"{ROOT}/scripts/.montages.json"):
        prev = {m["id"]: m for m in json.load(open(f"{ROOT}/scripts/.montages.json"))}
        for m in res: prev[m["id"]] = m
        res = list(prev.values())
    json.dump(res, open(f"{ROOT}/scripts/.montages.json", "w"))
    with open(gen_path, "w") as f:
        f.write("// Generated by scripts/build-montages.py\nimport type { MontageSpec } from \"./Montage\";\n\n")
        f.write("export const MONTAGES: MontageSpec[] = " + json.dumps(res) + ";\n")
