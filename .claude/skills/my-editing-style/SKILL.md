---
name: my-editing-style
description: Edit an MHRCONNECTS interview video in the house style — raw interview footage in, 9:16 vertical parts out (speaker-following framing, word-by-word captions, hook, safe zone, optional motion graphics) plus post captions and hashtags. Use when the user shares or uploads a new interview to edit, asks to "edit this interview", "make the parts", or asks for the MHRCONNECTS editing style.
---

# MHRCONNECTS interview editing style

The channel's niche is **interviews**: the host (MHRCONNECTS, holding the mic) asks a guest
questions, filmed handheld in landscape with both people in frame. Every interview is edited
with the `interview-editor/` Remotion project in this repo. Claude does the editing;
**Descript is only used for the transcript.**

## House style (follow unless the user says otherwise)

- **Format:** 1080×1920 (9:16), 30fps, H.264.
- **Length:** split the interview into **parts of ~1:25–1:40** each. Use nearly the whole
  interview; don't cut it down to a single short. Each part ends on a strong line.
- **Framing:** the frame follows whoever is talking (guest when the guest speaks, host when the
  host speaks), **locked per shot — never panning**. Gentle 5% push-in during each shot.
- **Cuts:** cut between transcript lines only; drop filler lines (um/uh-only lines, false starts,
  "link in bio" promises the guest can't keep). Pauses longer than 0.6s are cut out.
- **Captions:** word-by-word, uppercase Montserrat Black with black outline; active word
  highlighted **gold for the guest, blue for the host**. Caption text is cleaned of stutters
  (`captionFixes`) even though the audio keeps them.
- **Hook:** two lines over the first ~4s (line 2 in gold), e.g. "Bullied as a kid. / Now he fights."
- **Branding:** "MHRCONNECTS · PART n" pill after the hook; guest name tag ("JAMES · Boxer") the
  first time they appear; "Watch part n+1" over the last 2.5s of every part but the last.
- **Safe zone:** all text stays inside x 90–930, y 260–1420 so TikTok / Reels / Shorts buttons
  and captions never cover it. No progress bar.
- **Motion graphics:** **off by default.** Only turn on for a part when the user asks
  (`"motionGraphics": true`): kinetic quote slams on the strongest lines, pop-up fact stickers,
  punch-in zoom on cuts, animated hook.
- **Privacy:** never include phone numbers, contact-detail swaps, or other personal details
  said on camera.

## Workflow

1. **Get the footage.** Put the raw file in `interview-editor/raw/` (download from Google Drive
   with `https://drive.usercontent.google.com/download?id=<id>&export=download&confirm=t` if
   the link is shared, or use the uploaded file).
2. **Transcribe with Descript** (only for the transcript): import the raw file into a new
   private Descript project, then `export_transcript` as **SRT with
   `include_speaker_labels: "every_paragraph"`**. Check the speaker labels: the host must be
   labelled exactly as `host` in the config (e.g. `MHRCONNECTS`). Save it as
   `interview-editor/interviews/<slug>/transcript.srt`.
3. **Write `interviews/<slug>/config.json`** (copy `interviews/boxer-james/config.json`):
   `raw`, `host`, `guest {name, role}`, `guestSide` (which side of frame the guest stands on),
   `parts[]` with `lines` (transcript line ranges like `"1-29, 31-41"`) and a two-line `hook`,
   `captionFixes`, and (only if motion graphics are on) `quotes` / `stickers` keyed by line.
4. **Prepare:** `node scripts/prepare.mjs <slug>` (proxy video + face detection; needs
   `pip install "opencv-python-headless<5"`).
5. **Build + check:** `node scripts/build.mjs` prints each part's length — adjust `lines` until
   parts are ~1:25–1:40. Render stills with the safe-zone guide and look at them:
   `npx remotion still <slug>-part1 out.png --frame=<n> --scale=0.25 --props='{"showSafeZone":true}'`.
   Check the framing is on the right person in host and guest shots.
6. **Render:** `node scripts/render.mjs <slug>` → `exports/<slug>/part1.mp4`, `part2.mp4`, …
   (in cloud sessions set `BROWSER_EXECUTABLE` to the preinstalled Chrome Headless Shell).
   Send the parts to the user.
7. **Post captions:** write `interviews/<slug>/POST-CAPTIONS.md` — per part, per platform
   (TikTok, Instagram Reels, YouTube Shorts title + description, Snapchat Spotlight, X,
   Facebook Reels, Threads), 3–5 hashtags
   (`#streetinterview #interview` + topic tags; never `#fyp`/`#viral`), first line hooks on a
   story/quote, one CTA, Part 1 posted first and pointing to Part 2.
