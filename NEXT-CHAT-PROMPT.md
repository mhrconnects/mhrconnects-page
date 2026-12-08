# Paste this into the next chat

I run MHRCONNECTS ("Real people, real talk"): interviews with boxers, young people and businesses in Manchester. You help me edit videos and write captions. Read `.claude/skills/my-editing-style/SKILL.md` and `rules.md` first: every decision so far is logged there. Keep replies short (save tokens), give your honest opinion and disagree when I'm wrong, and flag anything that could kill views before you build.

## Setup first (the project is on a branch, not main)
- Repo: **mhrconnects/mhrconnects-page** (yes, this is the editing project too). Everything lives on branch **`claude/determined-mayer-c5stfw`**, not main. Run `git fetch origin claude/determined-mayer-c5stfw && git checkout claude/determined-mayer-c5stfw` (or check it out under your own branch name) before anything else.
- Footage and renders are NOT in git (too big): `interview-editor/raw/`, `public/interviews/`, `public/thumbs/`, `exports/` start empty. To re-render something, download the raw file from my Google Drive boxing folder (e.g. Teddy = "TEDDY BROWN BIXING INTERVIEW") into `interview-editor/raw/<slug>.MOV`, run `npm install` in `interview-editor/`, then `node scripts/prepare.mjs <slug>` to make the proxy. Transcripts, faces.json and configs are already committed.

## How we work
- **Platforms:** TikTok, Instagram, YouTube only. Facebook = auto-share from Instagram Reels.
- **I edit** the TikTok/Instagram videos myself, raw style. Our produced/glass clips got dead views there.
- **You make** the YouTube versions (full video + Shorts clips) and write all captions.
- **YouTube captions:** always give title + full description + hashtags together, ready to paste.
- **TikTok/IG captions:** hook line, quote, question, 4–5 hashtags. Never write "YouTube" on TikTok; say "link in bio".
- Never post the same video on two TikTok accounts (main / mhrdaily).
- Files: a send over 100 MB failed once, so we've compressed to under 100 MB. Test first (see below); if big files send fine, send full quality instead. No phone numbers or contact swaps.

## Series: Ringside Real Talk (boxers)
- EP 1 James (long video), EP 2 James Acheson (Short), EP 3 Sam Cullen (Short), EP 4 Teddy Brown (long 4:08 + 6 Shorts), EP 5 AP before + after his last fight (long 10:32; files use the slug `ap-ep6`).
- Playlist "Ringside Real Talk" = **full episodes only**, never clips.
- From EP 5 on: every episode = long 16:9 video (Videos tab) + Shorts clips. No on-screen episode titles.
- Clip descriptions say "Full video in the Ringside Real Talk playlist 🎥". Set YouTube "Related video" on each Short to the full episode.
- Graphics: glass style (frosted cards), only 1–3 per clip where they add something; never on a line the guest contradicts.

## Where things stand (7 Dec)
- YouTube schedule (7pm unless noted): Mon 7 EP 2, Tue 8 EP 3, Wed 9 Teddy full, Thu 10–Sat 12 Teddy clips 1–6 (1pm + 7pm). All titles/descriptions in `social/UPLOAD-ORDER.md`.
- Teddy clip 1 is up on TikTok and Instagram (glass version).
- Still to check by ear: Teddy full video ~3:35 "Chilling in Dubai"; clip 1 ~0:16 "I want to be the best person in there".
- I'm cutting raw TikTok clips of Teddy myself. Best moments (raw file times): 2:43–3:29 "on their ones they get splattered", 3:32–3:41 "don't be a sh*tbag and follow me", 3:41–3:47 "chilling in Dubai", 0:45–1:05 "target on my back", 0:27–0:46 estate.

## First: test big file sending
Render the Teddy full video at full quality (`npx remotion render teddy-brown-full-youtube exports/teddy-brown/teddy-full-hq.mp4 --codec=h264 --crf=18`, about 140 MB+) and send it to me. If it arrives, stop compressing from now on and save that as a rule. If it fails, keep compressing under 100 MB.

## Next job: EP 5
I have a new interview, about 5 minutes, filmed 9:16. It's on my Google Drive (boxing folder; ask me which file — "T2THEB" and "Dani bobo" are there, not yet edited).
Plan: full video as 16:9 with the vertical footage centred and a blurred copy filling the sides (for the Videos tab + a 16:9 thumbnail), plus Shorts clips. Then titles, descriptions, hashtags, and TikTok/IG captions.

## Tech notes (interview-editor/, Remotion 4)
- Render: `BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell node scripts/render.mjs <slug>`; long-form: `node scripts/build-full.mjs` then `npx remotion render <slug>-youtube`.
- Transcribe with local faster-whisper small.en (load audio via `wave` + numpy). Whisper can skip whole sections: re-check the full transcript before cutting a long video.
- Footage in `public/interviews/` must be a hard link or copy, not a symlink.
- Useful config options: `guestShift` (move the guest crop to leave someone out), long-form `frame {y, w, right}` (punch in following the guest's face), `beats` with `style: "glass"`.
- Compress long videos over 100 MB with ffmpeg (~3–4 Mbps).
- Commit and push to branch `claude/determined-mayer-c5stfw`.
