# Shorts Generator: motivational YouTube Shorts

Turns a short JSON script into a finished **1080×1920 (9:16) YouTube Short** with:
an animated gradient background (or your own image or video), word-by-word animated
captions, highlighted keywords, a channel label, a progress bar, optional music, and an end call to action.

## Setup (once)

```bash
cd shorts-generator
npm install
```

## Make a video

1. Copy a file in `scripts/` (for example `scripts/discipline.json`) and edit the lines.
   - Wrap a word in `*asterisks*` to highlight it.
   - Each line stays on screen long enough to read it. To set the time yourself, add `"seconds": 3`.
   - `theme`: `sunrise`, `ocean`, `ember`, `forest` or `midnight`.
2. Optional: put a music track in `public/music/` and add `"music": "music/track.mp3"`.
   Use only royalty-free or licensed music, such as the YouTube Audio Library.
3. Optional: put a background image or `.mp4` in `public/backgrounds/` and add
   `"background": "backgrounds/mountain.mp4"`. Stock footage from Pexels or Pixabay works well.
4. Render:

```bash
npm run render:all            # every script in scripts/ → out/<name>.mp4
node render-all.mjs morning   # just one
npm run dev                   # live preview and editing in Remotion Studio
```

## Ideas for automation

- Write 30 scripts at once, save them in `scripts/`, run `npm run render:all`, and upload in a batch.
- Schedule uploads in YouTube Studio, or with a tool like Buffer.
- Change `channel` and the CTA text to match your channel name.
