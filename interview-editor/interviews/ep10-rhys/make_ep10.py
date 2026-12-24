"""Build EP 10 (Rhys Cropper) long-form inputs: transcript.srt, words.json, config.json.
Source: public/interviews/ep10-rhys.mp4 (EP 9 grade + v3 audio clean-up). Rhys on the LEFT, host on the RIGHT.
Run: python3 -I make_ep10.py <scratch rhys dir with words.json + faces.json>
"""
import json, os, re, sys

S = sys.argv[1]; D = os.path.dirname(os.path.abspath(__file__))
HOST = [(0, 12.7), (125.8, 127.45), (172.7, 175.1), (287.95, 290.7), (343.3, 348.0), (358.3, 360.6), (385.0, 402)]
WFIX = {184.44: "Gorilla", 186.58: "Gorilla", 204.96: "Gorilla,", 206.58: "Gorilla", 105.84: "lion", 228.84: "self-respect,"}
WDROP = {229.22}
FORCE = [87.5, 94.05, 99.5, 101.05, 125.8, 137.25, 175.4, 183.05, 366.45, 367.5, 383.6]
# dropped: coach shout-out (private names), age Q + unclear answer, unclear 5-year line, kids' names, private name, thank-yous
DROP = [(87.5, 94.05), (99.5, 101.05), (125.8, 137.25), (175.4, 183.05), (366.45, 367.5), (383.6, 402)]

W = []
for w in json.load(open(f"{S}/words.json")):
    t, a, b = w
    if any(abs(a - k) < 0.03 for k in WDROP): continue
    t = next((v for k, v in WFIX.items() if abs(a - k) < 0.03), t)
    spk = "h" if any(x <= (a + b) / 2 < y for x, y in HOST) else "g"
    W.append([t, round(a, 2), round(b, 2), spk])

lines, cur = [], []
for w in W:
    if cur:
        p = cur[-1]; gap = w[1] - p[2]
        forced = any(p[1] < f <= w[1] for f in FORCE)
        if forced or w[3] != p[3] or gap > 0.6 or (re.search(r"[.?!]$", p[0]) and len(cur) >= 3) or len(cur) >= 10:
            lines.append(cur); cur = []
    cur.append(w)
lines.append(cur)

fmt = lambda t: f"{int(t // 3600):02}:{int(t // 60 % 60):02}:{int(t % 60):02},{int(round(t * 1000)) % 1000:03}"
srt, words = [], {}
for i, l in enumerate(lines, 1):
    txt = " ".join(w[0] for w in l); txt = txt[0].upper() + txt[1:]
    srt.append(f"{i}\n{fmt(l[0][1])} --> {fmt(l[-1][2])}\n{'MHRCONNECTS' if l[0][3] == 'h' else 'Rhys'}: {txt}\n")
    words[str(i)] = [[w[0], w[1], w[2]] for w in l]
open(f"{D}/transcript.srt", "w").write("\n".join(srt))
json.dump(words, open(f"{D}/words.json", "w"))

find = lambda t: min(range(len(lines)), key=lambda i: abs(lines[i][0][1] - t)) + 1
drop = {i + 1 for i, l in enumerate(lines) if any(a <= l[0][1] < b for a, b in DROP)}
keep = [i for i in range(1, len(lines) + 1) if i not in drop]
rng, a = [], keep[0]
for j in range(1, len(keep) + 1):
    if j == len(keep) or keep[j] != keep[j - 1] + 1:
        rng.append(f"{a}-{keep[j - 1]}" if a != keep[j - 1] else str(a)); a = keep[j] if j < len(keep) else None

F = json.load(open(f"{S}/faces.json"))
faces = [(s["t"], sorted([f for f in s["faces"] if f[2] > 60], key=lambda f: -f[2])[:2]) for s in F["samples"]]

def pos(l):
    fs = [sorted(f, key=lambda f: f[0]) for t, f in faces if l[0][1] - 0.3 <= t <= l[-1][2] + 0.3 and len(f) == 2]
    if not fs: return None
    med = lambda k, j: sorted(f[k][j] for f in fs)[len(fs) // 2]
    return {"guest": (med(0, 0), med(0, 1), med(0, 2)), "host": (med(1, 0), med(1, 1), med(1, 2))}

def box(z, cx, fy):
    bw, bh = 1920 / z, 1080 / z
    return [round(z, 3), round(min(1920 - bw, max(0, cx - bw / 2))), round(min(1080 - bh, max(0, fy - bh * 0.38)))]

def single(me, other, other_on_right, z=1.7):
    bw, bh = 1920 / z, 1080 / z
    x = me[0] - bw / 2
    if other_on_right: x = min(x, other[0] - other[2] * 0.75 - bw)
    else: x = max(x, other[0] + other[2] * 0.75)
    x = min(max(x, me[0] - bw * 0.72), me[0] - bw * 0.28)
    x = min(1920 - bw, max(0, x)); y = min(1080 - bh, max(0, me[1] - bh * 0.4))
    return [z, round(x), round(y)]

angles, last, shot_start, n_q = {}, None, 0, 0
for i, l in enumerate(lines, 1):
    if i in drop: continue
    p = pos(l)
    if not p: continue
    t, dur = l[0][1], l[-1][2] - l[0][1]
    g, h = p["guest"], p["host"]
    first = last is None
    if l[0][3] == "h":
        if dur < 1.0 and not first: continue
        n_q += 1
        want = "wide" if first or n_q % 3 != 2 else "host"
    else:
        prev_h = lines[i - 2][0][3] == "h" if i > 1 else True
        if prev_h or first: want = "close"
        elif t - shot_start < 7: continue
        else: want = "medium" if last == "close" else "close"
    if want == last: continue
    angles[str(i)] = ([1, 0, 0] if want == "wide" else single(h, g, False) if want == "host"
                      else single(g, h, True) if want == "close" else box(1.22, (g[0] + h[0]) / 2, min(g[1], h[1])))
    last = want; shot_start = t

ln = lambda t: str(find(t))
cfg = {
    "title": "6 Months in Hospital, Then Back in the Ring | Rhys Cropper | Ringside Real Talk EP 10",
    "keep": ", ".join(rng),
    "source": "ep10-rhys",
    "host": "MHRCONNECTS", "hostLabel": "MHRCONNECTS",
    "guest": {"name": "Rhys Cropper", "role": "Boxer · The Celtic Warrior"},
    "hostTag": {"line": int(ln(5.0)), "name": "MHRCONNECTS", "role": "Your host", "style": "mic", "side": "right"},
    "motto": "Real people, real talk",
    "teaser": [114.0, 116.3],
    "teaserAngle": None,
    "hook": ["6 months in hospital.", "Then back in the ring."],
    "nameTagLine": int(ln(13.0)),
    "chapters": {ln(13.0): "How he started boxing", ln(33.1): "6 months in hospital",
                 ln(56.8): "Finding boxing again", ln(94.1): "First fight out of hospital",
                 ln(103.16): "The Celtic Warrior", ln(137.3): "Fighting for his kids",
                 ln(172.76): "Back in the ring in January", ln(215.3): "Advice for young people",
                 ln(288.04): "Biggest lesson in boxing", ln(343.42): "One message",
                 ln(358.34): "To his son and daughter"},
    "quotes": {ln(114.0): ["I never back down", "I never say no to a fight"],
               ln(163.9): ["No matter what gets us down", "we get back up"],
               ln(339.78): ["Don't be that sheep.", "Be the shepherd."]},
    "stickers": {ln(47.4): {"text": "6 months", "sub": "In hospital", "side": "right"},
                 ln(194.82): {"text": "Twice a day", "sub": "3x on Sundays", "side": "right"},
                 ln(211.46): {"text": "70-75 kg", "sub": "Ready in January", "side": "right"}},
    "angles": angles,
    "maxGap": 999,
    "stickerStyle": "glass",
    "hookPosition": "bottom",
    "quotePunchIn": True,
    "subscribeAt": [80],
    "thumbnail": {"frameSec": 210, "cropX": 60, "cropY": 110, "cropW": 960, "lines": ["HOSPITAL", "TO THE RING"]},
    "captionFixes": {},
}
cfg["teaserAngle"] = angles.get(ln(114.0)) or single(*[pos(lines[find(114.0) - 1])[k] for k in ("guest", "host")], True)
json.dump(cfg, open(f"{D}/config.json", "w"), indent=1)
print(len(lines), "lines; keep", cfg["keep"], "; drop", sorted(drop), ";", len(angles), "angle changes")
