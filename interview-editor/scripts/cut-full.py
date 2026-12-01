"""Cut a full-length landscape version of an interview (for YouTube etc).

Both people stay in the original wide shot, pauses stay in, and only whole
transcript lines you drop are removed. Writes <out>.mp4 and <out>.srt.

Usage: python3 -I cut-full.py <raw_video> <transcript.srt> <config.json> <out_base>
config.json: {"keep": "1-58, 62-103", "title": "...", "captionFixes": {"6": "..."}}
"""
import json, re, subprocess, sys

raw, srt_path, cfg_path, out = sys.argv[1:5]
cfg = json.load(open(cfg_path))
PRE, POST, MAX_GAP = 0.3, 0.6, 3.0

def ts(t):
    h, m, s = t.split(":"); s, ms = s.split(","); return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000

lines = []
for block in re.split(r"\n\s*\n", open(srt_path).read().strip()):
    p = block.split("\n")
    a, b = p[1].split(" --> ")
    text = " ".join(p[2:]).strip()
    lines.append({"start": ts(a), "end": ts(b), "text": text})

keep = []
for r in cfg["keep"].split(","):
    a, _, b = r.strip().partition("-"); keep += range(int(a), int(b or a) + 1)

# group kept lines into continuous runs (pauses up to MAX_GAP stay in)
runs = []
for n in keep:
    l = lines[n - 1]
    if runs and runs[-1][-1][0] == n - 1 and l["start"] - lines[n - 2]["end"] <= MAX_GAP:
        runs[-1].append((n, l))
    else:
        runs.append([(n, l)])
segs = []
for i, run in enumerate(runs):
    s = max(0, run[0][1]["start"] - PRE)
    e = run[-1][1]["end"] + POST
    if i + 1 < len(runs):  # never run into the next kept run's lead-in
        e = min(e, runs[i + 1][0][1]["start"] - PRE - 0.05)
    segs.append((s, e, run))

# caption file with shifted times
srt, t0, k = [], 0.0, 1
fixes = cfg.get("captionFixes", {})
def fmt(t):
    ms = int(round(t * 1000)); return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
for s, e, run in segs:
    for n, l in run:
        text = fixes.get(str(n), re.sub(r"^[^:]{1,40}:\s*", "", l["text"]))
        srt.append(f"{k}\n{fmt(t0 + l['start'] - s)} --> {fmt(t0 + l['end'] - s)}\n{text}\n"); k += 1
    t0 += e - s
open(out + ".srt", "w").write("\n".join(srt))
total = t0

# Encode each section on its own (keeps memory low), then join them without re-encoding.
import os, tempfile
title = cfg["title"].replace("'", "\u2019").replace(":", "\\:")
tmp = tempfile.mkdtemp(prefix="cutfull-")
files = []
for i, (s, e, _) in enumerate(segs):
    d = e - s
    vf = "fps=30"
    if i == 0:  # title fades in/out over the first seconds
        vf += (
            f",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='{title}':fontsize=64:fontcolor=white:"
            "borderw=4:bordercolor=black@0.8:x=(w-text_w)/2:y=h*0.12:enable='between(t,0.3,3.3)':"
            "alpha='if(lt(t,0.8),(t-0.3)/0.5,if(gt(t,2.8),(3.3-t)/0.5,1))'"
        )
    af = f"afade=t=in:d=0.08,afade=t=out:st={d-0.08:.3f}:d=0.08"
    if i == len(segs) - 1:  # gentle fade-out at the very end
        af = f"afade=t=in:d=0.08,afade=t=out:st={d-0.6:.3f}:d=0.6"
    seg = os.path.join(tmp, f"seg{i}.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s:.3f}", "-t", f"{d:.3f}", "-i", raw, "-vf", vf, "-af", af,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    seg], check=True)
    files.append(seg)
lst = os.path.join(tmp, "list.txt")
open(lst, "w").write("".join(f"file '{f}'\n" for f in files))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out + ".mp4"], check=True)
for f in files + [lst]: os.remove(f)
os.rmdir(tmp)
print(f"{len(segs)} segments, {total:.1f}s ({int(total//60)}:{int(total%60):02})")
for s, e, run in segs: print(f"  raw {s:6.1f}-{e:6.1f}  lines {run[0][0]}-{run[-1][0]}")
