# MHRCONNECTS editing rules (Descript workflow)
Latest version. Supersedes the earlier Mode A / Mode B and dual-output drafts.

## 1. YouTube long-form ("Who am I here with today?" format)
- 0:00–0:15 cold open: the 2–3 most shocking or funny ~4s soundbites from later in the interview.
- 0:15: cut straight into "Who am I here with today?" and let the full conversation flow.
- Only cut dead air (>1.5s), camera/mic adjustments, repetitive rambling.
- Multi-guest street videos: order guests from highest immediate hook to deepest story; mark a scene break in Descript at every location or guest switch.
- Chapters every 30–60s (searchable, lets people jump).

## 2. TikTok & Instagram Reels (SOHK style)
- NEVER open with "Who am I here with today?". Cut the greeting from every short.
- 0:00–0:03 hook: the guest's boldest claim, biggest number, or sharpest question/answer.
- 0:03: minimalist on-screen name tag (name / title) while they're already talking. No spoken intro.
- 20–45s (up to 90s only for a high-stakes story). Delete word gaps >0.20s, cut small talk, end right on the punchline or takeaway.
- Clean white bold captions, 2–4 words, centred below the chin; green/red highlight on numbers/money.
- Flag 2–3 spots per clip for B-roll cutaways or bold text highlights.

## Standing notes
- Keep a dramatic pause when the guest uses it for effect, even in shorts.
- Add music in-app on TikTok/IG (licensed library), not baked into the file.
- Never post the same footage on two TikTok accounts (main vs MHR Daily).
- Bleep swears on YouTube.


## Audio clean-up (every video from EP 10, Hafizur 24 Dec: "reduce the background noise, nice and clear voices")
ffmpeg chain: `highpass=f=90,arnndn=m=models/cb.rnnn:mix=0.7,equalizer=f=3000:t=q:w=1.2:g=2.5,equalizer=f=250:t=q:w=1:g=-2`, then **two-pass linear loudnorm** to -16 LUFS / -1.5 dBTP.
**NEVER use a noise gate (agate), a double rnnoise pass, or mix=1 with afftdn on top.** On Rhys, v2 (gate + double AI) swallowed 259 of 1,266 words and Hafizur said "half the words are cutting out".
**Word check before sending:** `wc.py` compares each whisper word's energy, cleaned vs raw; there must be 0 words more than 9 dB below the median. v3 = 0/1266 lost, background gap 18 → 23 dB.
Send Hafizur a 15s before/after sample on a new venue before the full render.
