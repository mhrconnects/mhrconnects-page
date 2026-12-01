"""Detect faces in sampled frames (4 fps) and write <out>.json.

Usage: python3 -I faces.py <frames_dir> <out_json> <src_width> <src_height>
Frames are expected at 960px wide; coordinates are written in source pixels.
"""
import glob
import json
import sys

import cv2

frames_dir, out_path, src_w, src_h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
frontal = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
profile = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_profileface.xml")

samples = []
files = sorted(glob.glob(frames_dir + "/*.jpg"))
for i, f in enumerate(files):
    img = cv2.imread(f)
    h, w = img.shape[:2]
    k = src_w / w
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    dets = []
    for casc, flip in ((frontal, False), (profile, False), (profile, True)):
        im = cv2.flip(g, 1) if flip else g
        for (x, y, fw, fh) in casc.detectMultiScale(im, 1.1, 6, minSize=(int(w * 0.07), int(w * 0.07))):
            if flip:
                x = w - x - fw
            dets.append([int((x + fw / 2) * k), int((y + fh / 2) * k), int(fw * k)])
    samples.append({"t": i / 4, "faces": dets})

json.dump({"width": src_w, "height": src_h, "step": 0.25, "samples": samples}, open(out_path, "w"))
print(f"{len(samples)} samples, faces found in {sum(1 for s in samples if s['faces'])}")
