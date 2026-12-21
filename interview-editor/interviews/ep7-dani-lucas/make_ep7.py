"""Build EP 7 (Dani Bobo + Lucas) long-form inputs: transcript.srt, words.json, config.json.
The joined source public/interviews/ep7-dani-lucas.mp4 = Dani 0-138s, then Lucas 0-260s (graded,
swears bleeped). Run: python3 -I make_ep7.py <scratch dir with dani/ and lucus/ words + faces>
"""
import json, os, re, sys

S = sys.argv[1]; D = os.path.dirname(os.path.abspath(__file__))
OFF = {"dani": 0.0, "lucas": 138.0}
HOST = {
    "dani": [(0, 0.59), (2.4, 3.99), (27.7, 30.5), (46.1, 50.5), (58.4, 60.99), (76.7, 78.09), (90.1, 90.9),
             (93.6, 96.1), (108.0, 110.2), (118.6, 122.5), (128.5, 130.4), (135.93, 138)],
    "lucas": [(0, 1.2), (2.0, 2.95), (4.8, 5.1), (5.6, 6.5), (16.8, 18.55), (20.3, 21.5), (31.3, 32.6), (36.3, 38.6),
              (53.85, 54.5), (55.3, 58.1), (77.0, 80.5), (104.8, 112.1), (136.8, 137.5), (145.1, 149.5), (154.0, 157.2),
              (183.4, 186.4), (206.5, 209.6), (225.5, 228.2), (236.9, 239.6), (250.8, 252.2), (257.3, 258.8)],
}
FORCE = {"dani": [20.4, 21.95, 111.8, 114.5, 66.7, 71.9], "lucas": [43.4, 46.0, 67.3, 69.0, 253.1]}
FIX = {"dani": {"danny": "Dani", "fucking": "f***ing", "shit": "sh**", "shane": "sh** ain't", "fuck": "f***"},
       "lucas": {"misfits": "Misfits", "misfits,": "Misfits,", "sixteen.": "16.", "sixteen?": "16?", "sixteen,": "16,"}}
REPLACE_DANI = [["Who", 0.0, 0.08], ["am", 0.08, 0.1], ["I", 0.1, 0.14], ["here", 0.14, 0.26], ["with", 0.26, 0.4], ["today?", 0.4, 0.58]]

def load(name, folder):
    W = [[w["w"], w["s"], w["e"]] for w in json.load(open(f"{S}/{folder}/words.json"))]
    if name == "dani": W = REPLACE_DANI + [w for w in W if w[1] >= 0.6]
    out = []
    for t, a, b in W:
        k = t.lower(); core = re.sub(r"[^\w']", "", k)
        t = FIX[name].get(k) or (FIX[name].get(core) + t[len(core):] if FIX[name].get(core) else t)
        spk = "h" if any(x <= (a + b) / 2 < y for x, y in HOST[name]) else "g"
        out.append([t, round(a + OFF[name], 2), round(b + OFF[name], 2), spk, name])
    return out

W = load("dani", "dani") + load("lucas", "lucus")
lines, cur = [], []
for w in W:
    if cur:
        p = cur[-1]; gap = w[1] - p[2]
        forced = any(p[1] < f + OFF[w[4]] <= w[1] for f in FORCE[w[4]]) or w[4] != p[4]
        if forced or w[3] != p[3] or gap > 0.6 or (re.search(r"[.?!]$", p[0]) and len(cur) >= 3) or len(cur) >= 10:
            lines.append(cur); cur = []
    cur.append(w)
lines.append(cur)

fmt = lambda t: f"{int(t // 3600):02}:{int(t // 60 % 60):02}:{int(t % 60):02},{int(round(t * 1000)) % 1000:03}"
srt, words = [], {}
for i, l in enumerate(lines, 1):
    txt = " ".join(w[0] for w in l); txt = txt[0].upper() + txt[1:]
    srt.append(f"{i}\n{fmt(l[0][1])} --> {fmt(l[-1][2])}\n{'MHRCONNECTS' if l[0][3] == 'h' else ('Dani' if l[0][4] == 'dani' else 'Lucas')}: {txt}\n")
    words[str(i)] = [[w[0], w[1], w[2]] for w in l]
open(f"{D}/transcript.srt", "w").write("\n".join(srt))
json.dump(words, open(f"{D}/words.json", "w"))

def find(t):  # line whose start is closest to joined time t
    return min(range(len(lines)), key=lambda i: abs(lines[i][0][1] - t)) + 1

# ---- keep: everything except Dani's host thank-you, Lucas's repeated line, and the closing thank-yous
drop = {i + 1 for i, l in enumerate(lines) if
        (l[0][4] == "dani" and l[0][1] >= 135.9) or (l[0][4] == "lucas" and (43.4 <= l[0][1] - 138 < 46.0 or l[0][1] - 138 >= 257.0))}
keep = [i for i in range(1, len(lines) + 1) if i not in drop]
rng, a = [], keep[0]
for j in range(1, len(keep) + 1):
    if j == len(keep) or keep[j] != keep[j - 1] + 1:
        rng.append(f"{a}-{keep[j - 1]}" if a != keep[j - 1] else str(a)); a = keep[j] if j < len(keep) else None

# ---- camera angles per line (locked framing per shot)
faces = {}
for name, folder in (("dani", "dani"), ("lucas", "lucus")):
    F = json.load(open(f"{S}/{folder}/faces.json"))
    faces[name] = [(s["t"] + OFF[name], sorted([f for f in s["faces"] if f[2] > 90], key=lambda f: -f[2])[:2]) for s in F["samples"]]

def pos(l):
    fs = [sorted(f, key=lambda f: f[0]) for t, f in faces[l[0][4]] if l[0][1] - 0.3 <= t <= l[-1][2] + 0.3 and len(f) == 2]
    if not fs: return None
    med = lambda k, j: sorted(f[k][j] for f in fs)[len(fs) // 2]
    return {"guest": (med(0, 0), med(0, 1), med(0, 2)), "host": (med(1, 0), med(1, 1), med(1, 2))}

def box(z, cx, fy, fw=None):
    bw, bh = 1920 / z, 1080 / z
    x = min(1920 - bw, max(0, cx - bw / 2)); y = min(1080 - bh, max(0, fy - bh * 0.38))
    return [round(z, 3), round(x), round(y)]

def single(me, other, who, z=1.7):
    """Close-up on one face, centred, with the frame edge placed so the other person stays out."""
    bw, bh = 1920 / z, 1080 / z
    x = me[0] - bw / 2
    if who == "guest": x = min(x, other[0] - other[2] * 0.75 - bw)   # other is on the right
    else: x = max(x, other[0] + other[2] * 0.75)                      # other is on the left
    x = min(max(x, me[0] - bw * 0.72), me[0] - bw * 0.28)            # keep my face well inside
    x = min(1920 - bw, max(0, x)); y = min(1080 - bh, max(0, me[1] - bh * 0.4))
    return [z, round(x), round(y)]

angles, last, shot_start, n_q = {}, None, 0, 0
for i, l in enumerate(lines, 1):
    if i in drop: continue
    p = pos(l)
    if not p: continue
    t, dur = l[0][1], l[-1][2] - l[0][1]
    g, h = p["guest"], p["host"]
    new_section = last is None or (lines[i - 2][0][4] != l[0][4] if i > 1 else True)
    if l[0][3] == "h":
        if dur < 1.0 and not new_section: continue  # "Yeah" etc. stay on the current shot
        n_q += 1
        want = ("wide",) if new_section or n_q % 3 != 2 else ("host",)
    else:
        prev_h = lines[i - 2][0][3] == "h" if i > 1 else True
        held = t - shot_start
        if prev_h or new_section: want = ("close",)
        elif held < 7: continue
        else: want = ("medium",) if last and last[0] == "close" else ("close",)
    if last and want[0] == last[0] and not new_section: continue
    if want[0] == "wide": a = [1, 0, 0]
    elif want[0] == "host": a = single(h, g, "host")
    elif want[0] == "close": a = single(g, h, "guest")
    else: a = box(1.22, (g[0] + h[0]) / 2, min(g[1], h[1]), None)
    angles[str(i)] = a; last = want; shot_start = t

ln = lambda name, t: str(find(t + OFF[name]))
cfg = {
    "title": "Dani Bobo + Lucas | Ringside Real Talk EP 7",
    "keep": ", ".join(rng),
    "source": "ep7-dani-lucas",
    "host": "MHRCONNECTS", "hostLabel": "MHRCONNECTS",
    "guest": {"name": "Dani Bobo", "role": "King of the Ring champ"},
    "motto": "Real people, real talk",
    "teaser": [66.72, 71.9],
    "teaserAngle": angles.get(ln("dani", 66.7)) or [1.7, 54, 100],
    "hook": ["Injured.", "Still won the belt."],
    "nameTagLine": int(ln("dani", 0.6)),
    "guestTags": {ln("lucas", 9.14): ["Lucas", "16 · Boxer"]},
    "chapters": {ln("dani", 0): "Dani Bobo, King of the Ring champ",
                 ln("dani", 27.7): "Boxing makes you calmer", ln("dani", 46.1): "Advice for new boxers",
                 ln("dani", 58.4): "Nearly pulled out injured", ln("dani", 76.7): "Wanting to quit",
                 ln("dani", 93.6): "Younger self", ln("dani", 118.6): "Five years from now",
                 ln("lucas", 0): "Lucas, 16", ln("lucas", 16.8): "Fight Friday, GCSEs Monday",
                 ln("lucas", 31.3): "Record + biggest lesson", ln("lucas", 55.3): "Learning from losses",
                 ln("lucas", 77.0): "How to warm up for a fight", ln("lucas", 104.8): "How to cut weight",
                 ln("lucas", 145.1): "Gym over school", ln("lucas", 183.4): "Teachers vs parents",
                 ln("lucas", 206.5): "Five years + Misfits", ln("lucas", 250.8): "Message to the audience"},
    "quotes": {ln("dani", 20.4): ["Sacrifice is", "just pain"],
               ln("dani", 111.8): ["Take the ups the same way", "you take the downs"],
               ln("lucas", 67.3): ["You learn more from losses", "than you do from wins"]},
    "stickers": {ln("dani", 4.0): {"text": "King of the Ring champ", "sub": "Just won the belt", "side": "right"},
                 ln("dani", 66.7): {"text": "Nearly pulled out", "sub": "Bicep + shoulder hurting", "side": "right"},
                 ln("lucas", 3.6): {"text": "16 years old", "sub": "Fight camp during his GCSEs", "side": "right"},
                 ln("lucas", 112.4): {"text": "Cutting 5kg", "sub": "Slowly, not the day before", "side": "right"},
                 ln("lucas", 229.6): {"text": "Misfits", "sub": "\"The biggest white collar event\"", "side": "right"}},
    "sections": {ln("lucas", 0): ["Lucas, 16", "Boxing since a phone call"]},
    "angles": angles,
    "maxGap": 999,
    "stickerStyle": "glass",
    "hookPosition": "bottom",
    "quotePunchIn": True,
    "subscribeAt": [95, 300],
    "thumbnail": None,
    "captionFixes": {},
}
json.dump(cfg, open(f"{D}/config.json", "w"), indent=1)
print(len(lines), "lines; keep", cfg["keep"], "; drop", sorted(drop), ";", len(angles), "angle changes")
