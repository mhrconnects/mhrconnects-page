# Shorts Generator: motivational YouTube Shorts with AI voiceover

Turns a short JSON script into a finished **1080×1920 (9:16) YouTube Short**, with:

- **AI voiceover** (Kokoro TTS: free, offline, natural-sounding), with captions synced to the voice
- **Kinetic captions**: words punch in with blur and spin as they're spoken, unspoken words wait faintly,
  and `*highlighted*` words glow in the accent colour with a marker sweep and a camera shake
- **Cinematic look**: drifting glow orbs, rising bokeh particles, film grain, vignette, and a slow camera push
- **Light-leak flashes** on every cut, with a whoosh sound, plus an impact sound on highlighted words
- A **voice-reactive glow and audiogram** that move with the narrator
- An **animated Subscribe button** at the end (springs in, cursor clicks, bell rings)
- Optional background music (lowered automatically under the voice) and optional background footage

## Setup (once)

```bash
cd shorts-generator
npm install
pip install -r requirements.txt     # voiceover (Python 3.10+)
```

The first voice run downloads the voice model (about 120 MB) to `~/.cache/shorts-voice`.

## Make videos

1. Copy a file in `scripts/` and edit it:

```json
{
  "channel": "Daily Fire",
  "theme": "ember",
  "voice": "am_michael",
  "speed": 0.95,
  "lines": [
    { "text": "Nobody is coming to *save* you." },
    { "text": "*Discipline* keeps you going when it's gone." }
  ],
  "cta": "Follow for your *daily* push"
}
```

   - `*word*`: highlight it.
   - `theme`: `sunrise`, `ocean`, `ember`, `forest` or `midnight`.
   - `voice`: deep male voices `am_onyx`, `am_michael`, `am_fenrir`; British `bm_george`, `bm_lewis`;
     female `af_heart`, `af_bella`, `af_nicole`.
   - Optional: `"music": "music/track.mp3"` (file in `public/music/`; use royalty-free or licensed music only),
     `"background": "backgrounds/clip.mp4"` (image or video in `public/backgrounds/`), `"sfx": false`.

2. Render:

```bash
npm run render:all               # voice + render every script → out/<name>.mp4
node render-all.mjs morning      # just one
node render-all.mjs --no-voice   # captions only, no voiceover
npm run voice                    # only regenerate the voiceover
npm run dev                      # preview and tweak in Remotion Studio
```

## How it fits together

- `voice.py` speaks each line, trims silence, and writes `public/voice/<name>/` plus
  `generated/<name>.json` (your script with the voice timings added).
- `render-all.mjs` runs `voice.py`, then renders each `generated/*.json` with Remotion.
- `src/`: the video. `Short.tsx` arranges the scenes, and `components/` holds the background,
  captions, light leak, voice glow and subscribe button.
- `make-sfx.py` synthesises the whoosh and impact sounds in `public/sfx/`, so they're royalty-free.
