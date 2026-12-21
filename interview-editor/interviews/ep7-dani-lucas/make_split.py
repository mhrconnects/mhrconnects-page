"""Split the joined EP 7 edit into two separate long-form episodes (Hafizur, 21 Dec):
Dani Bobo = Ringside Real Talk EP 7, Lucas = EP 8. Both reuse the joined graded source, transcript
and camera angles; only the kept lines, cold open, hook, name tag and graphics differ.
Run after make_ep7.py:  python3 -I make_split.py
"""
import json, os, shutil

D = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(D)
base = json.load(open(f"{D}/config.json"))
base.pop("guestTags", None); base.pop("sections", None)

def write(slug, over):
    out = f"{root}/{slug}"; os.makedirs(out, exist_ok=True)
    for f in ("transcript.srt", "words.json"): shutil.copy(f"{D}/{f}", f"{out}/{f}")
    json.dump({**base, **over}, open(f"{out}/config.json", "w"), indent=1)

write("ep7-dani-bobo", {
    "title": "Injured, Still Won the Belt | Dani Bobo | Ringside Real Talk EP 7",
    "keep": "1-63",
    "guest": {"name": "Dani Bobo", "role": "King of the Ring champ"},
    "teaser": [66.72, 71.9], "hook": ["Injured.", "Still won the belt."],
    "nameTagLine": 2, "subscribeAt": [70],
})
write("ep8-lucas", {
    "title": "16, Fight on Friday, GCSEs on Monday | Lucas | Ringside Real Talk EP 8",
    "keep": "65-94, 96-195",
    "guest": {"name": "Lucas", "role": "16 · Boxer"},
    "teaser": [138 + 24.95, 138 + 29.25], "teaserAngle": [1.7, 137, 128],
    "hook": ["Fight on Friday.", "GCSEs on Monday."],
    "nameTagLine": 66, "subscribeAt": [150],
})
# the joined version is replaced by the two episodes: stop building it
os.rename(f"{D}/config.json", f"{D}/config.joined.json")
print("ok")
