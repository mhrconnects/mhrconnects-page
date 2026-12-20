import cv2, json, sys
src, model, out = sys.argv[1:4]
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS)
det = cv2.FaceDetectorYN.create(model, "", (960, 540), 0.6, 0.3, 50)
samples, i = [], 0
step = int(round(fps / 4))
while True:
    ok = cap.grab()
    if not ok: break
    if i % step == 0:
        _, img = cap.retrieve(); img = cv2.resize(img, (960, 540))
        _, f = det.detect(img)
        faces = [[int((x + w / 2) * 2), int((y + h / 2) * 2), int(w * 2), round(float(s), 2)] for x, y, w, h, *_, s in (f if f is not None else [])]
        samples.append({"t": round(i / fps, 3), "faces": faces})
    i += 1
json.dump({"width": 1920, "height": 1080, "step": 0.25, "samples": samples}, open(out, "w"))
print(len(samples), sum(1 for s in samples if s["faces"]))
