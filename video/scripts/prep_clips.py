"""Pre-render speed-ramped, motion-blended clips for every segment in src/segments.json.
Usage: python3 scripts/prep_clips.py  (expects public/bagels.mp4)"""
import json, os, subprocess

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
segs = json.load(open(os.path.join(root, "src", "segments.json")))
src = os.path.join(root, "public", "bagels.mp4")

def name(s):
    return f"clip_{s['from']}_{s['to']}_{s['rate']}".replace(".", "p") + ".mp4"

done = set()
for variant in segs.values():
    for s in variant:
        if "freeze" in s:
            out = os.path.join(root, "public", f"still_{s['freeze']}".replace(".", "p") + ".png")
            if not os.path.exists(out):
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["freeze"]), "-i", src,
                                "-frames:v", "1", out], check=True)
                print("made", os.path.basename(out))
            continue
        out = os.path.join(root, "public", name(s))
        if out in done or os.path.exists(out):
            done.add(out); continue
        r = s["rate"]
        blend = min(int(r), 3) if r >= 2 else (2 if r > 1 else 1)  # cap to avoid ghosting
        vf = []
        if r < 1:
            # smooth slow motion via motion interpolation
            vf.append(f"minterpolate=fps={30 / r:g}:mi_mode=mci:mc_mode=aobmc:vsbmc=1")
        if blend > 1:
            vf.append(f"tmix=frames={blend}:weights=1")
        if r != 1:
            vf.append(f"setpts=PTS/{r}")
        vf += ["fps=30", "tpad=stop_mode=clone:stop_duration=1"]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["from"]), "-t", str(s["to"] - s["from"]),
                        "-i", src, "-an", "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast",
                        "-crf", "18", "-pix_fmt", "yuv420p", "-g", "15", out], check=True)
        done.add(out)
        print("made", os.path.basename(out))
