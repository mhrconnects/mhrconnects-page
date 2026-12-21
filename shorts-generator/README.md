# Shorts Generator: motivational YouTube Shorts with AI voiceover

Turns a short JSON script into a finished **1080×1920 (9:16) YouTube Short**, with:

- **AI voiceover** (Kokoro TTS: free, offline, natural-sounding), with captions synced to the voice
- **Kinetic captions**: words punch in with blur and spin as they're spoken, unspoken words wait faintly,
  and `*highlighted*` words glow in the accent colour with a marker sweep and a camera shake
- **Cinematic look**: drifting glow orbs, rising bokeh particles, film grain, vignette, and a slow camera push
- **Light-leak flashes** on every cut, with a whoosh sound, plus an impact sound on highlighted words
- A **voice-reactive glow and audiogram** that move with the narrator
- **Cinematic stick-figure scenes** acting out each line. The hero is a backlit silhouette with a glowing rim light,
  set in a full-screen world with parallax mountains, fog, god rays, clouds and birds, plus camera push-ins and shakes:
  - `walk`: golden-hour hills · `run`: night city sprint · `climb`: giant steps into the clouds
  - `push`: boulder up a windswept slope · `lift`: overhead press in front of a giant sun, with embers
  - `fall`: storm, lightning and impact, then the clouds part as the figure gets back up
  - `rise`: sitting in the dark until dawn breaks · `summit`: plants a flag above a sea of clouds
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
   - `"scene"` on a line picks the stick-figure animation: `walk`, `run`, `climb`, `push`, `lift`, `fall`, `rise`,
     `summit`, or `none`. Consecutive lines with the same scene play as one continuous scene, and a line without one
     continues the previous scene. If no line names a scene, lines are paired up, each pair gets a scene from its
     words ("fail" → `fall`, "push" → `push`, …), and the video ends on the `summit`.
     Set `"stickman": false` on the script to turn the figure off.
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
                                 # (the "StickLab" composition previews one stick-figure scene)
```

Rendering takes about 1 second per frame, so roughly 10 minutes per 20-second Short. The project renders one
frame at a time on purpose: the heavy cinematic effects can glitch in headless Chrome when frames render in parallel.

## How it fits together

- `voice.py` speaks each line, trims silence, and writes `public/voice/<name>/` plus
  `generated/<name>.json` (your script with the voice timings added).
- `render-all.mjs` runs `voice.py`, then renders each `generated/*.json` with Remotion.
- `src/`: the video. `Short.tsx` arranges the scenes, and `components/` holds the background,
  captions, light leak, voice glow and subscribe button.
- `src/stick/`: the stick figure. `skeleton.ts` has the joints, poses and walk/run cycle,
  `world.tsx` has the environment layers (sky, sun, god rays, mountain ranges, city, clouds, rain, lightning, embers),
  `scenes.tsx` has the eight scenes and their camera moves, and `StickScene.tsx` draws the lit silhouette and colour grade.
- `make-sfx.py` synthesises the whoosh and impact sounds in `public/sfx/`, so they're royalty-free.
