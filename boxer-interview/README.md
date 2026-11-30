# Boxer interview — 9:16 edit (Remotion)

A 1:35 vertical cut of the MHRCONNECTS interview with James (boxer), edited in code.

- **Cut list** (`scripts/build-edit.mjs` → `GROUPS`): which transcript lines are kept, by line number in `scripts/raw-transcript.srt`.
- **Speaker framing**: the 1920×1080 source is cropped to 9:16 around whoever is talking. Face positions come from `scripts/faces.json` (OpenCV detections sampled at 4 fps), smoothed so the crop glides.
- **Captions**: word-by-word, colour-coded by speaker (James gold, MHRCONNECTS blue). Clean caption text overrides live in `TEXT`.
- **Overlays** (`src/Overlays.tsx`): opening hook, James name tag, MHRCONNECTS badge, progress bar.

Descript is used only for the transcript (`raw-transcript.srt`).

## Rebuild

```bash
# 1. Put the source footage in public/ (not committed)
ffmpeg -i IMG_2804.MOV -map 0:v:0 -map 0:a:0 -vf fps=30 -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac public/raw.mp4

# 2. Regenerate src/edit-data.ts after changing the cut or caption text
node scripts/build-edit.mjs

# 3. Preview / render
npx remotion studio
npx remotion render BoxerInterview out/boxer-interview-9x16.mp4 --codec=h264 --crf=18
```
