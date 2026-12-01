"""Flag frames that differ sharply from both neighbours while the neighbours match each other
(i.e. a single corrupted/flashing frame). Usage: python3 scripts/check_glitches.py video.mp4"""
import subprocess, sys
import numpy as np

W, H = 54, 96
path = sys.argv[1]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H},format=gray",
                      "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
bad = []
for i in range(1, len(f) - 1):
    a = np.abs(f[i] - f[i - 1]).mean()
    b = np.abs(f[i] - f[i + 1]).mean()
    c = np.abs(f[i - 1] - f[i + 1]).mean()
    if a > 12 and b > 12 and c < 0.5 * min(a, b):
        bad.append((i, round(a, 1), round(b, 1), round(c, 1)))
print(path, len(f), "frames, glitches:", bad)
