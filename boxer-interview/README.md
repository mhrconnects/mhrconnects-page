# Boxer interview — 9:16 edit (Remotion)

The MHRCONNECTS interview with James (boxer) as two vertical 9:16 parts (Part 1 ≈ 1:26, Part 2 ≈ 1:38), edited in code.

- **Cut list** (`scripts/build-edit.mjs` → `PARTS`): which transcript lines are kept, by line number in `scripts/raw-transcript.srt`.
- **Speaker framing**: the 1920×1080 source is cropped to 9:16 around whoever is talking. Face positions come from `scripts/faces.json` (OpenCV detections sampled at 4 fps), locked per shot (no panning), with stray background faces ignored.
- **Captions**: word-by-word, colour-coded by speaker (James gold, MHRCONNECTS blue). Clean caption text overrides live in `TEXT`.
- **Overlays** (`src/Overlays.tsx`): per-part opening hook, James name tag, "MHRCONNECTS · PART n" badge, "Watch part 2" teaser. Part settings live in `src/Root.tsx`.

- **Motion graphics** (`src/MotionGraphics.tsx`): kinetic quote slams on the strongest lines and pop-up fact stickers — pick them in `QUOTES` / `STICKERS` in `scripts/build-edit.mjs`. Every cut gets a quick punch-in zoom. Switched on per part with `motionGraphics` in `src/Root.tsx` (currently Part 2 only).
- **Safe zone** (`src/safe-zone.ts`): all text stays inside the area TikTok, Reels and Shorts don't cover with their buttons and captions. Preview it with `--props='{"showSafeZone":true}'`.

Descript is used only for the transcript (`raw-transcript.srt`).

## Rebuild

```bash
# 1. Put the source footage in public/ (not committed)
ffmpeg -i IMG_2804.MOV -map 0:v:0 -map 0:a:0 -vf fps=30 -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac public/raw.mp4

# 2. Regenerate src/edit-data.ts after changing the cut or caption text
node scripts/build-edit.mjs

# 3. Preview / render
npx remotion studio
npx remotion render BoxerInterview-Part1 out/boxer-interview-part1-9x16.mp4 --codec=h264 --crf=18
npx remotion render BoxerInterview-Part2 out/boxer-interview-part2-9x16.mp4 --codec=h264 --crf=18
```
