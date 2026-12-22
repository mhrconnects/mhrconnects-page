"""Build EP 9 (Zakir Khan) long-form inputs: transcript.srt, words.json, config.json.
Source: public/interviews/ep9-zakir.mp4 (graded, no swears). Host on the LEFT, Zakir on the RIGHT.
Run: python3 -I make_ep9.py <scratch zakir dir with words.json + faces.json>
"""
import json, os, re, sys

S = sys.argv[1]; D = os.path.dirname(os.path.abspath(__file__))
HOST = [(0, 0.9), (2.0, 3.9), (19.1, 21.5), (36.9, 39.45), (44.85, 45.9), (58.8, 61.5), (81.6, 82.7), (83.9, 86.2),
        (94.5, 96.85), (104.3, 106.9), (107.5, 108.9), (132.1, 137.0), (144.0, 147.0), (159.6, 162.1), (162.15, 164.0),
        (165.6, 167.3), (189.3, 191.5), (211.1, 218.0), (256.7, 259.7), (269.3, 276.0), (287.4, 293.3), (307.0, 309.5),
        (319.4, 320.75), (321.1, 322.5)]
FIX = {"hits,": "Hitters", "promotions,": "Promotions,", "a": None}
WFIX = {51.48: "Big", 51.8: "Hitters", 52.0: "Promotions,", 78.64: "an", 78.82: "eight-figure", 313.14: "1,000",
        222.32: "up,", 164.3: "Movement", 165.4: "Supplements."}
WDROP = {313.28, 222.5, 317.72, 318.06}
FORCE = [137.2, 147.16, 164.3, 309.68]
# lines dropped from the episode: "what was the other question", friend-name question + China bit, repeat + thank-yous
DROP = [(240.1, 244.6), (287.4, 307.0), (315.4, 322.5)]

W = []
for w in json.load(open(f"{S}/words.json")):
    a, b, t = w["s"], w["e"], w["w"]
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
    srt.append(f"{i}\n{fmt(l[0][1])} --> {fmt(l[-1][2])}\n{'MHRCONNECTS' if l[0][3] == 'h' else 'Zakir'}: {txt}\n")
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
faces = [(s["t"], sorted([f for f in s["faces"] if f[2] > 90], key=lambda f: -f[2])[:2]) for s in F["samples"]]

def pos(l):
    fs = [sorted(f, key=lambda f: f[0]) for t, f in faces if l[0][1] - 0.3 <= t <= l[-1][2] + 0.3 and len(f) == 2]
    if not fs: return None
    med = lambda k, j: sorted(f[k][j] for f in fs)[len(fs) // 2]
    return {"host": (med(0, 0), med(0, 1), med(0, 2)), "guest": (med(1, 0), med(1, 1), med(1, 2))}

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
    angles[str(i)] = ([1, 0, 0] if want == "wide" else single(h, g, True) if want == "host"
                      else single(g, h, False) if want == "close" else box(1.22, (g[0] + h[0]) / 2, min(g[1], h[1])))
    last = want; shot_start = t

ln = lambda t: str(find(t))
cfg = {
    "title": "23, Boxer and Building an 8-Figure Brand | Zakir Khan | Ringside Real Talk EP 9",
    "keep": ", ".join(rng),
    "source": "ep9-zakir",
    "host": "MHRCONNECTS", "hostLabel": "MHRCONNECTS",
    "guest": {"name": "Zakir Khan", "role": "Boxer & founder, Movement"},
    "motto": "Real people, real talk",
    "teaser": [309.6, 313.9],
    "teaserAngle": angles.get(ln(309.68)) or single(*[pos(lines[find(309.68) - 1])[k] for k in ("guest", "host")], False),
    "hook": ["23 years old.", "Eight figures in 5 years?"],
    "nameTagLine": int(ln(1.0)),
    "chapters": {ln(0): "Zakir Khan, boxer + business owner", ln(2.08): "Why he started boxing",
                 ln(19.22): "Boxing while working", ln(37.0): "Nearly quitting boxing",
                 ln(58.86): "Going pro in 5 years", ln(83.96): "Advice to his younger self",
                 ln(104.38): "How to get disciplined", ln(132.22): "Advice for new boxers",
                 ln(144.08): "Won with one spar", ln(160.7): "Movement Supplements",
                 ln(189.4): "Starting the business", ln(211.2): "Naming the brand with AI",
                 ln(256.74): "Pricing + profit", ln(307.14): "Eight figures + 1,000 stores"},
    "quotes": {ln(118.24): ["Choose your crowd", "correctly"],
               ln(277.08): ["You've got to think smart", "when you're building your brand"]},
    "stickers": {ln(4.32): {"text": "Zakir Khan", "sub": "Boxer · founder of Movement", "side": "left"},
                 ln(150.78): {"text": "One spar", "sub": "All fight camp", "side": "left"},
                 ln(218.44): {"text": "Named with AI", "sub": "Movement Supplements", "side": "left"},
                 ln(309.68): {"text": "Goal: 1,000 stores", "sub": "In 5 years", "side": "left"}},
    "angles": angles,
    "maxGap": 999,
    "stickerStyle": "glass",
    "hookPosition": "bottom",
    "quotePunchIn": True,
    "subscribeAt": [80],
    "thumbnail": None,
    "captionFixes": {},
}
json.dump(cfg, open(f"{D}/config.json", "w"), indent=1)
print(len(lines), "lines; keep", cfg["keep"], "; drop", sorted(drop), ";", len(angles), "angle changes")
