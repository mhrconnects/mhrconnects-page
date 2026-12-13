"""Builds the sound-on intro variants: extracts clips (with audio), makes SFX beds,
writes src/introStyles.generated.ts. Footage paths are local; clips land in public/intro/<style>/."""
import json, os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRIVE = "/tmp/claude-0/s/432386567936/scratchpad/drive/full"
SRC = {
    "SH": (f"{ROOT}/public/interviews/sharky.mp4", None),
    "AP": (f"{ROOT}/public/interviews/ap-ep6.mp4", None),
    "TD": (f"{ROOT}/raw/teddy-brown.MOV", None),
    "KR": (f"{DRIVE}/kyleriley.mov", 0.10),
    "T2": (f"{DRIVE}/t2theb.mov", 0.27),
    "MHR": (f"{DRIVE}/mhrinterview.mov", 0.12),
}
PRE, POST = 0.08, 0.22  # never cut mid-word
FPS, LOGO = 30, 66

STYLES = [
    dict(id="questions", look="natural", motion="still", captionColor="#FFFFFF", stamp=None, kind="tick", clips=[
        ("SH", 0.00, 0.76, "Who am I here with today?", "today"),
        ("AP", 0.00, 1.10, "Who am I here with today?", "today"),
        ("T2", 0.00, 0.62, "Who am I here with today?", "today"),
        ("TD", 234.32, 236.46, "I'm 18, what advice can you give me?", "advice"),
        ("AP", 359.18, 360.05, "Am I invited? That's the real question.", "invited"),
    ]),
    dict(id="realtalk", look="bw", motion="push", captionColor="#FFFFFF", stamp=None, kind="drone", clips=[
        ("SH", 84.54, 87.30, "I've opened like 64 businesses, about 60 of them have failed", "64 60 failed"),
        ("TD", 153.12, 155.45, "Look him in his eyes and you can see it in his eyes", "eyes"),
        ("MHR", 16.32, 17.95, "I felt like a failure. I didn't know what to do.", "failure"),
        ("AP", 719.80, 722.50, "Forget the haters, man. Forget the background noise.", "haters noise"),
    ]),
    dict(id="bloopers", look="natural", motion="punch", captionColor="#FFFFFF", stamp="REAL PEOPLE.", kind="pop", clips=[
        ("AP", 177.90, 179.00, "What was I going to say? One sec", "sec"),
        ("TD", 231.64, 233.90, "What, you're 18? You're 18? Wait, what'd you say?", "18"),
        ("T2", 55.90, 57.95, "Mmm, I don't know, man. Haha", "haha"),
        ("KR", 7.94, 9.05, "Uh, we had no choice.", "choice"),
        ("SH", 154.24, 155.45, "In terms of wisdom, 70.", "70"),
        ("AP", 365.06, 366.45, "I'm going to have a double smash burger.", "burger"),
    ]),
    dict(id="rollercoaster", look="warm", motion="punch", captionColor="#FFFFFF", stamp=None, kind="thump", clips=[
        ("SH", 0.00, 0.76, "Who am I here with today?", "today"),
        ("TD", 75.04, 77.95, "I like getting punched, ask anyone. I don't like getting punched", "punched"),
        ("SH", 84.54, 87.30, "I've opened like 64 businesses, about 60 of them have failed", "64 60 failed"),
        ("T2", 56.38, 57.95, "I don't know, man. Haha", "haha"),
        ("AP", 719.80, 721.15, "Forget the haters, man.", "haters"),
        ("TD", 101.14, 101.75, "I've not lost any.", "any"),
    ]),
]

def extract(style, i, key, s, e):
    path, crop = SRC[key]
    a, b = max(0, s - PRE), e + POST
    frames = round((b - a) * FPS)
    dur = frames / FPS
    vf = (f"crop=iw:iw*9/16:0:ih*{crop}," if crop is not None else "") + "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p"
    out = f"{ROOT}/public/intro/{style}/c{i}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", path, "-t", f"{dur:.3f}", "-vf", vf,
                    "-af", f"afade=t=in:d=0.02,afade=t=out:st={dur-0.04:.3f}:d=0.04,aresample=48000",
                    "-c:v", "libx264", "-crf", "15", "-c:a", "aac", "-b:a", "192k", "-ac", "2", out], check=True)
    return frames

def sfx(kind, cuts, logo_at, total, out):
    SR = 48000; n = int(SR * total); o = np.zeros(n); rng = np.random.default_rng(3)
    def place(sig, t):
        i = int(t * SR); e = min(n, i + len(sig)); o[i:e] += sig[: e - i]
    def lp(x, a):
        y = np.zeros_like(x); acc = 0.0
        for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
        return y
    tt = lambda d: np.arange(int(SR * d)) / SR
    for c in cuts:
        if kind == "tick":
            t = tt(0.06); place(np.sin(2*np.pi*2400*t)*np.exp(-t*90)*0.25 + rng.standard_normal(len(t))*np.exp(-t*200)*0.12, c)
        elif kind == "pop":
            t = tt(0.12); f = 900*np.exp(-t*30)+200; place(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*35)*0.35, c)
        elif kind in ("thump", "drone"):
            t = tt(0.2); f = 90*np.exp(-t*18)+40; place(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*16)*(0.45 if kind=="thump" else 0.3), c)
    if kind == "drone":
        t = tt(logo_at); bed = (np.sin(2*np.pi*55*t)+0.5*np.sin(2*np.pi*82.5*t))*0.12*np.clip(t/1.0,0,1)
        bed += lp(rng.standard_normal(len(t)), 0.01)*0.6*np.clip(t/logo_at,0,1)**2
        place(bed, 0)
    # riser into logo
    t = tt(1.0); nz = rng.standard_normal(len(t)); r = (lp(nz, 0.03)+lp(nz, 0.2)*t)*t**2.5
    place(r/np.max(np.abs(r))*0.35, logo_at-1.0)
    t = tt(2.0); f = 70*np.exp(-t*6)+32
    place(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.2) + lp(rng.standard_normal(len(t))*np.exp(-t*25), 0.25)*0.8
          + lp(rng.standard_normal(len(t)), 0.05)*np.exp(-t*2.5)*0.5, logo_at)
    t = tt(1.8); place(sum(np.sin(2*np.pi*q*t)*a for q, a in [(880,.05),(1320,.03),(1760,.02)])*np.exp(-t*2), logo_at+0.05)
    fe = int(SR*0.4); o[-fe:] *= np.linspace(1, 0, fe)
    o = np.tanh(o*1.3); o = o/np.max(np.abs(o))*0.89
    with wave.open(out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.stack([o, o], 1)*32767).astype("<i2").tobytes())

gen = []
for st in STYLES:
    os.makedirs(f"{ROOT}/public/intro/{st['id']}", exist_ok=True)
    clips, cuts, at = [], [], 0
    for i, (k, s, e, cap, hl) in enumerate(st["clips"]):
        fr = extract(st["id"], i, k, s, e)
        clips.append(dict(src=f"c{i}", frames=fr, caption=cap, highlight=hl))
        cuts.append(at / FPS); at += fr
    sfx(st["kind"], cuts, at / FPS, (at + LOGO) / FPS, f"{ROOT}/public/intro/{st['id']}-sfx.wav")
    gen.append(dict(id=st["id"], look=st["look"], motion=st["motion"], captionColor=st["captionColor"],
                    **({"stamp": st["stamp"]} if st["stamp"] else {}), sfx=f"{st['id']}-sfx.wav", clips=clips))
    print(st["id"], f"{(at+LOGO)/FPS:.1f}s")
with open(f"{ROOT}/src/introStyles.generated.ts", "w") as f:
    f.write("// Generated by scripts/build-intro-styles.py\nimport type { IntroStyle } from \"./IntroStyles\";\n\n")
    f.write("export const INTRO_STYLES: IntroStyle[] = " + json.dumps(gen, indent=2) + ";\n")
