"""Long-form 16:9 YouTube episode from one or more raw interviews. Hard cuts only, no graphics.

Usage: python3 -I yt-full.py <episode.json> <outdir>
episode.json:
  {"id": "...", "maxPause": 1.5, "keepPause": 0.5,
   "sources": {"dani": {"src": "orig.mov", "wav": "a16.wav", "words": "words.json",
                        "nameTag": "...", "bleep": [[t0, t1]], "fixes": {"<word start>": "text"},
                        "replace": [[from, to, [[word, s, e], ...]]]}},
   "parts": [["dani", from, to, "label"], ...],          # in order; label "cold" = cold open bite
   "chapters": {"dani": [[t, "title"]], ...}}             # source times -> output chapter list
Dead air longer than maxPause (RMS silence) is shortened to keepPause. Every part end runs on
until the voice stops, so no word is clipped.
"""
import json, os, re, subprocess, sys, wave
import numpy as np

cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
base = os.path.dirname(os.path.abspath(sys.argv[1]))
P = lambda p: p if os.path.isabs(p) else os.path.join(base, p)

SRC = {}
for k, s in cfg["sources"].items():
    w = wave.open(P(s["wav"])); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    rms = np.sqrt(np.convolve(a ** 2, np.ones(480) / 480, "same")[::160])  # 10ms hop
    W = [x for x in json.load(open(P(s["words"])))]
    for fr, to, new in s.get("replace", []):
        W = [x for x in W if not (fr <= x["s"] < to)] + [{"w": n, "s": a0, "e": a1} for n, a0, a1 in new]
    W.sort(key=lambda x: x["s"])
    for x in W:
        f = s.get("fixes", {}).get(f"{x['s']:.2f}".rstrip("0").rstrip("."))
        if f is not None: x["w"] = f
    gain = 0.1 / max(1e-4, float(np.percentile(rms, 90)))  # match speech level across sources
    SRC[k] = dict(s, rms=rms, W=W, gain=gain)

def voice_end(rms, t, limit):
    """First moment after t where the voice stays quiet for 120ms (max `limit`)."""
    thr = max(0.006, float(np.percentile(rms[int((t - 2) * 100):int(t * 100)], 60)) * 0.12)
    for i in range(int(t * 100), int(limit * 100)):
        if all(rms[i:i + 12] < thr): return i / 100 + 0.08
    return limit

def split_pauses(rms, st, en, mp, keep):
    thr = max(0.006, float(np.percentile(rms[int(st * 100):int(en * 100)], 60)) * 0.12)
    pieces, a, run = [], st, None
    for i in range(int(st * 100), int(en * 100)):
        q = rms[i] < thr
        if q and run is None: run = i
        if (not q or i == int(en * 100) - 1) and run is not None:
            q0, q1 = run / 100, i / 100
            if q1 - q0 > mp and q0 > st + 0.1 and q1 < en - 0.1:
                pieces.append((a, q0 + keep / 2)); a = q1 - keep / 2
            run = None
    pieces.append((a, en)); return pieces

def ass_time(t):
    t = max(0, t); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"

segs, caps, tags, t_out, chap = [], [], [], 0.0, []
seen = set()
for k, fr, to, label in cfg["parts"]:
    s = SRC[k]; rms = s["rms"]
    ws = [x for x in s["W"] if fr - 0.02 <= x["s"] < to]
    en = to if label == "cold" else voice_end(rms, max(to, ws[-1]["e"]) - 0.1, to + 0.6)
    pieces = [(fr, en)] if label == "cold" else split_pauses(rms, fr, en, cfg.get("maxPause", 1.5), cfg.get("keepPause", 0.5))
    if label != "cold" and k not in seen:
        seen.add(k); tags.append((t_out + 2.6, s["nameTag"]))
    outs = []
    for a, b in pieces:
        segs.append((k, a, b)); outs.append(t_out); t_out += b - a
    def to_out(t):
        for (a, b), o in zip(pieces, outs):
            if a - 0.05 <= t <= b + 0.05: return o + min(max(t, a), b) - a
        return None
    for x in ws:
        o = to_out(x["s"])
        if o is None: continue
        e = to_out(min(x["e"], en)) or o + 0.2
        caps.append((o, max(e, o + 0.08), x["w"], len(segs)))
    if label != "cold":
        for t, title in cfg.get("chapters", {}).get(k, []):
            if fr <= t < en and to_out(t) is not None: chap.append((to_out(max(t - 0.3, fr)), title))
    caps.append(None)  # hard break between parts
total = t_out

# captions: 2-4 words, break on punctuation / part change
groups, g = [], []
for c in caps:
    if c is None or not (c and c[2]):
        if g and c is None: groups.append(g); g = []
        continue
    g.append(c)
    if len(g) == 4 or re.search(r"[.,?!]$", c[2]): groups.append(g); g = []
if g: groups.append(g)
ev = []
for i, g in enumerate(groups):
    s0 = g[0][0]; nxt = groups[i + 1][0][0] if i + 1 < len(groups) else total
    e0 = min(nxt, g[-1][1] + 0.5)
    line = " ".join(re.sub(r"[.,]$", "", x[2].upper()) for x in g)
    ev.append(f"Dialogue: 0,{ass_time(s0)},{ass_time(e0)},Cap,,0,0,0,,{line}")
for t, name in tags:
    ev.append(f"Dialogue: 1,{ass_time(t)},{ass_time(t + 4)},Tag,,0,0,0,,{name}")
ass = os.path.join(out, cfg["id"] + ".ass")
open(ass, "w").write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display Black,64,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,2,2,200,200,90,1
Style: Tag,Inter Display Bold,46,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,3,1,7,90,90,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")

parts = []
for i, (k, st, en) in enumerate(segs):
    s = SRC[k]; d = en - st
    bl = [(max(0, b0 - st), min(d, b1 - st)) for b0, b1 in s.get("bleep", []) if b1 > st and b0 < en]
    mute = "".join(f",volume=0:enable='between(t,{a:.3f},{b:.3f})'" for a, b in bl)
    beep = "+".join(f"between(t,{a:.3f},{b:.3f})" for a, b in bl) or "0"
    af = (f"[0:a]aresample=48000,afade=t=in:d=0.012,afade=t=out:st={max(0, d - 0.015):.3f}:d=0.015{mute},"
          f"volume={s['gain']:.3f}[m];"
          f"sine=f=1000:r=48000:d={d:.3f},volume='0.15*({beep})':eval=frame[bp];[m][bp]amix=inputs=2:normalize=0:duration=first[ao]")
    sp = os.path.join(out, f"_{cfg['id']}_{i}.mkv"); parts.append(sp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{st:.3f}", "-i", P(s["src"]), "-t", f"{d:.3f}",
                    "-filter_complex", f"[0:v]fps=30,scale=1920:1080,setsar=1[vo];{af}", "-map", "[vo]", "-map", "[ao]",
                    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "10", "-c:a", "pcm_s16le", sp], check=True)
lst = os.path.join(out, "_list.txt")
open(lst, "w").write("".join(f"file '{os.path.abspath(p)}'\n" for p in parts))
mp4 = os.path.join(out, cfg["id"] + ".mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                "-vf", f"ass={ass}", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000",
                "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", mp4], check=True)
for p in parts + [lst]: os.remove(p)
fmt = lambda t: f"{int(t // 60)}:{int(t % 60):02d}"
print(cfg["id"], f"{total:.1f}s", f"{len(segs)} cuts", f"{os.path.getsize(mp4) / 1e6:.0f}MB")
print("CHAPTERS\n0:00 Cold open\n" + "\n".join(f"{fmt(t)} {n}" for t, n in chap))
