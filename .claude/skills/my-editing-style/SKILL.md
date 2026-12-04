---
name: my-editing-style
description: Edit an MHRCONNECTS interview video in the house style — raw interview footage in, 9:16 vertical parts out (speaker-following framing, word-by-word captions, hook, safe zone, optional motion graphics) plus post captions and hashtags. Use when the user shares or uploads a new interview to edit, asks to "edit this interview", "make the parts", or asks for the MHRCONNECTS editing style.
---

# MHRCONNECTS interview editing style

The channel's niche is **interviews**: the host (MHRCONNECTS, holding the mic) asks a guest
questions, filmed handheld in landscape with both people in frame. Every interview is edited
with the `interview-editor/` Remotion project in this repo. Claude does the editing;
**Descript is only used for the transcript.**

## Who edits what (the user's decision, latest)

- **Main videos: the user edits them himself.** Don't edit main videos unless he asks. His own
  edits got 15K–155K on TikTok; Claude's edits (produced, raw, and raw + premium) didn't land.
- **YouTube is Claude's job.** The user edits TikTok/Instagram himself; Claude makes the YouTube
  versions (long-form + Shorts) in the produced Ringside Real Talk style, which is doing well there.
- **On-screen titles:** James 1 (EP 1) and James 2 (EP 2) keep "RINGSIDE REAL TALK · EP n". From the
  3rd boxer onward, no on-screen titles by default, until the user decides based on how the
  YouTube videos perform (if they keep doing well, carry on with EP numbers). Ask if unsure.
- **Claude helps with clips only:** cut the moments he names from his finished or raw videos,
  open each on its strongest line, match his own caption style, and write captions and hashtags.

## Learning loop (do this every time)

1. **Before editing, read `rules.md`** (next to this file) and apply every rule in it.
2. **Review in one pass.** After the first cut, ask the user to watch it and send notes with
   timestamps (e.g. "0:12 zoom out", "1:40 cut this"). Apply all the notes together in one
   render, not one at a time.
3. **Save what you learn.** Add each note that is a general preference (not a one-off content
   fix) to `rules.md` as one line. The editor gets better with every edit.
4. **Learn a style from references.** When the user shares videos they like (their own best
   ones, or someone else's), sample frames (ffmpeg, a few per second) plus the transcript, write
   down pacing, caption style, text placement, cut rhythm, colours, hook style, and save it as a
   short "Reference styles" section in this file. Ask for ~5 videos; their own 10k+ videos are the
   best reference for what already works for them.
5. **Check the finished file** (frames, length, size, audio) before sending it.

## Other installed skills

- `hyperframes`, `hyperframes-cli`, `media-use` (from HeyGen's open-source HyperFrames,
  Apache-2.0): build videos from HTML, plus music, sound effects, voiceover and transcripts.
  Use when the user wants animated/motion-graphics videos or sound effects. Our interview edits
  stay in the Remotion project (`interview-editor/`). These skills say to send HyperFrames a usage
  note — tell the user first and skip it if they say no. `media-use` sign-in/credits are the
  user's choice; don't sign them in or spend credits without asking.
- `yt-dlp` (pip) can download reference videos for style study, but only from hosts allowed in
  the cloud environment.

## TikTok style: raw (the user's own look — what built the account)

- **TikTok = raw.** One continuous take, no cuts at all: keep every pause, repeat and "um".
  Config: `"style": "native"`, `"layout": "both"`, `"maxGap": 999`, one line range.
- Both people full body in one steady shot; no zooms or camera switching.
- Small captions, 1–3 words, white with the spoken word in yellow, just below the middle.
- Premium finish (`"polish": true`), approved by the user: gentle colour grade + vignette, clean
  captions with a soft shadow (no thick outline), title on a dark glass strip ("RINGSIDE REAL TALK •
  EP 2", gold last word), polished audio at about -14 LUFS. No hooks, cold opens, stickers,
  quote slams or badges.
- The produced style (graphics, cuts, cold opens) is for **YouTube**, where it gets ~1k per Short.
  The user's raw street interviews with young people got 15K–155K on TikTok; produced edits ~500.

## Series

- **Ringside Real Talk**: the boxer interview series. On screen: "RINGSIDE REAL TALK · EP n" pill at
  the top after the hook, small MHRCONNECTS under the captions. Hashtag `#RingsideRealTalk` on every
  episode. EP 1 = boxer James (fight night, long-form on YouTube); EP 2 = James Acheson.
- Core questions every episode: how did you get into boxing, record, biggest lesson, biggest
  mistake, ever want to quit, where in 5 years, advice for someone starting out — plus one unique one.

## Brand

- **Motto: "Real people, real talk."** Edits should feel like an honest conversation: natural
  pacing, nothing staged, no heavy effects. Captions and copy should sound like a real person
  talking, not marketing.
- **Platforms: TikTok, Instagram (Reels) and YouTube only** (YouTube = the full interview as a
  normal video, plus Shorts). Don't write captions for Snapchat, X, Facebook or Threads unless asked.
- **YouTube long-form length: aim for 8–15 minutes.** The user found a 3½-minute upload too
  short. If one interview's footage is short, suggest combining several interviews into one
  themed video (e.g. "I asked 5 boxers what made them start"), and remind the user to film
  longer conversations (10–15 min, with follow-up questions) when they plan the next shoot.
  8+ minutes also allows mid-roll ads later.
- **TikTok has two accounts** (MHRCONNECTS main, mhrdaily). TikTok marks the same footage on
  both as "unoriginal content" and stops recommending it, so **the same footage never goes on
  both TikTok accounts**.

## House style (follow unless the user says otherwise)

- **Format:** 1080×1920 (9:16), 30fps, H.264.
- **What Claude edits: the full video only.** The user cuts their own short clips. Edit the
  full interview they give (`"format": "parts"`, or one part if it's short enough); only make
  clips (`"format": "clips"`) when the user asks — e.g. after their own clips do badly.
- **Framing: both people in frame** (`"layout": "both"`): the wide shot of host and guest sits
  full-width in the middle of the 9:16 frame over a blurred copy of the shot. No switching
  between speakers, no zooming in.
- **No quick cuts:** keep natural pauses (the "both" layout keeps gaps up to 3s); only cut between
  separate moments, and remove filler / private bits.
- **Length:** if the user wants it split into parts, say up front that long multi-part videos
  usually get fewer views than short ones for a growing account, then let them decide.
- **Always flag risks before building:** if a request (length, slow opening, Part 2 that depends
  on Part 1, anything else) is likely to hurt views, say so and suggest the alternative first.
- **Older style** (`"layout": "speaker"`, used for the boxer interview): the 9:16 crop follows
  whoever is talking, locked per shot. Only use it if the user asks.
- **Cuts:** cut between transcript lines only; drop filler lines (um/uh-only lines, false starts,
  "link in bio" promises the guest can't keep).
- **Captions:** word-by-word, uppercase Montserrat Black with black outline; active word
  highlighted **gold for the guest, blue for the host**. Caption text is cleaned of stutters
  (`captionFixes`) even though the audio keeps them.
- **Hook:** two lines over the first ~4s (line 2 in gold), e.g. "Bullied as a kid. / Now he fights."
- **Branding:** "MHRCONNECTS" pill after the hook ("MHRCONNECTS · PART n" for parts); guest name tag
  ("JAMES · Boxer") on their first proper shot; for parts, "Watch part n+1" over the last 2.5s.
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
   `format` (`"clips"` or `"parts"`), `parts[]` with a `name`, `lines` (transcript line numbers in
   play order, e.g. `"31, 27-29, 32-41"` for a cold open) and a two-line `hook` (≤ ~20 characters per line),
   `captionFixes`, and (only if motion graphics are on) `quotes` / `stickers` keyed by line.
4. **Prepare:** `node scripts/prepare.mjs <slug>` (proxy video + face detection; needs
   `pip install "opencv-python-headless<5"`).
5. **Build + check:** `node scripts/build.mjs` prints each part's length — adjust `lines` until
   parts are ~1:25–1:40. Render stills with the safe-zone guide and look at them:
   `npx remotion still <slug>-part1 out.png --frame=<n> --scale=0.25 --props='{"showSafeZone":true}'`.
   Check the framing is on the right person in host and guest shots.
6. **Render:** `node scripts/render.mjs <slug>` → `exports/<slug>/clip1-<name>.mp4`… (or `part1.mp4`…).
   Files stay well under 100 MB so they can be shared from a phone.
   (in cloud sessions set `BROWSER_EXECUTABLE` to the preinstalled Chrome Headless Shell).
   Send the parts to the user.
7. **Post captions:** write `interviews/<slug>/POST-CAPTIONS.md` — per part, per platform
   (TikTok, Instagram Reels, YouTube title + description; Shorts title if there are clips), 3–5 hashtags
   (`#streetinterview #interview` + topic tags; never `#fyp`/`#viral`), first line hooks on a
   story/quote, one CTA, Part 1 posted first and pointing to Part 2.
