# Editing rules learned from the user's feedback

Every time the user asks for a change, add one line here (what they said → the rule), then follow
it on every future edit. Check this file at the start of every edit. Newest at the bottom.

- Camera framing must stay locked per shot; a background face once made the frame drift at the
  start of a video ("the camera isn't focusing, it's moving"). → Track only the two people; never pan.
- The user wanted text kept clear of app buttons and captions. → Keep all text inside the safe
  zone (src/safe-zone.ts); no progress bar.
- Motion graphics (quote slams, stickers, punch-in zooms) only where the user asks, not by default.
  → They asked for them on Part 2 only.
- A 110 MB file wouldn't share from a phone. → Keep exports under 100 MB (render at crf 20, or
  make a "-share" copy).
- Never include phone numbers or contact-detail swaps said on camera.
- The user cuts their own short clips for now. → Edit only the full video unless asked for clips.
- Next videos: both people in frame the whole time, no quick cuts, natural pauses kept
  (`"layout": "both"`).
- A 3½-minute YouTube video was "too short". → Aim for 8–15 minutes; combine interviews if needed.
- Canva misspelled the thumbnail's main word ("BULIED"). → Always read the words in any
  AI-generated design before sending it.
- The user was not told that long, two-part videos usually get fewer views. → Flag likely
  view-killers (length, slow opening, parts that need each other) BEFORE building.
- A spoken brand motto: "Real people, real talk."
- Sending the user a file counts only after checking frames from the finished render, not just
  the preview stills.
- Portrait (upright) footage: "both" = the full frame as filmed; "speaker" = zoom ~1.8x on whoever is
  talking, face 40% down the frame so it clears the hook and captions.
- Descript labels the host "Speaker"; keep that as hostLabel and show MHRCONNECTS on screen.
- If the host asks the same question twice (or the guest repeats the same answer), cut the repeat.
- Open on the strongest line (cold open with "COMING UP"), not on the host's first question.
- The user asked for graphics on the James Acheson video: quote slams, fact stickers, punch-in cuts.
- Episodes for TikTok/Instagram: split the full episode into two standalone ~60s videos (e.g. "the loss" / "the comeback"), each with its own cold open and hook; the full episode goes to YouTube. Topic clips only when asked.
- Do not open a video on a drug/alcohol mention (reach risk); keep it in the middle instead.
- Too many camera switches felt busy ("too much extra camera shots"). → Shot-by-shot edits use minShot 2.5s: short questions stay on the guest (captions still blue), Framing still follows each person per shot (locking one framing per person looked "off"; keep lockCrops off).
- minShot 2.5s hid the host's questions entirely ("look at video 1"). → Use minShot 1.0s: show the host for every real question, keep only one-word interjections ("Yeah") on the guest.
- Never end a video on the host's question with no answer; end on the guest's line.
- "Keep it raw, don't cut at the pauses, keep it real." → TikTok edits are one continuous take with captions and a title only.
- After trying produced, raw, and raw + premium edits, the user decided: "not gonna use this for the main videos anymore, maybe the clipping". Main videos = his own edits; Claude does clips only, unless asked.
- The user wants honest disagreement: give my real opinion first and stand by it with reasons; don't just follow a rule or agree to please, and don't flip when asked "what do you think".

- Graphics (beats): only where they add something (2–3 per clip max), not on every line. Never on a line the guest contradicts. Styles: explainer (dark full-screen), glass (frosted card on footage, chest area so the face stays clear), pop (marker-highlight words). Test: interviews/teddy-styles.
- Ringside Real Talk from EP 5 on: every episode = long 16:9 video (Videos tab) + Shorts clips. EP 2 and EP 3 went out as Shorts only, so the Videos tab skips from EP 1 to EP 4; that was accepted, not to be redone.
- Playlist "Ringside Real Talk" = full episodes only, never clips (confirmed again for EP 4).
- Platforms (from 7 Dec): focus on TikTok, Instagram, YouTube only. Captions for those three only. Facebook = auto-share from Instagram Reels. Snapchat, X, Threads, LinkedIn dropped for now.
- YouTube captions: ALWAYS give title + full description + hashtags together for every video, ready to paste. Never one without the others.
- File sends from the cloud session (7 Dec): a 635 MB and a 425 MB file were refused (limit 400–500 MB); a 338 MB file went through. → Send long videos as a copy under ~380 MB (about 4.7 Mbps at 1080p for 9–10 min), keep the full-quality master for YouTube. Phone sharing over 100 MB is a separate question, not settled yet.
- Long-form premium look (EP 5, user approved "look 2"): match the two shoots first, then one shared warm-cinematic grade; glass fact cards at chest height, section title cards between shoots, a prediction→result callback card, punch-in on quote slams, hook placed at chest height so it never covers a face.
- EP 5 v1 had "so much random cutting". → Long-form: keep every pause (`"maxGap": 999`) and keep banter; cut only whole sections that must go (2–4 cuts per episode), never small trims inside a conversation.
- Captions were out of sync with the audio. → Time captions from real per-word timestamps (`interviews/<slug>/words.json` from faster-whisper word_timestamps), never spread evenly across a line.
- The before-fight shoot was "still too bright" after grading. → In bright/white rooms grade darker: match the brighter shoot down to the darker one. User picked: exposure -0.4 (like the iPhone slider) plus highlights pulled down so faces lose the shine (EP 5 "C").
- Captions on EP 5 were "missing bare words": faster-whisper small.en drops words and whole phrases. → Transcribe with faster-whisper **large-v3** (word_timestamps, a disfluent initial_prompt) and show the words as spoken; don't tidy captions by hand except bleeped swears.
- EP 5 cut AP off at the very end ("didn't even let him finish"). → Always end on the guest's last finished thought, even if it runs past the planned ending.
- Two shoots in one video: the host's face looked "two different colours". → Match skin tone between shoots (measure face colour), not just overall brightness.
- Ringside Real Talk EP 5 = AP (before + after his last fight). Its files keep the slug `ap-ep6`; the next new interview is EP 6.
- EP 7 (21 Dec): "add graphics and chapters, make it premium and exciting, change angle if needed". → YouTube long-form = premium style with camera angles: wide on questions (sometimes a 1.6x close-up on the host), 1.7x close-up on the guest at the start of each answer, a 1.22x medium every ~7s in long answers. Each shot is locked (no pans), and the other person is kept out of close-ups (`angles` in config, built by the episode's make script).
