// Builds the edit (cut list, speaker crops, captions) for the 9:16 interview.
// Inputs:  scripts/raw-transcript.srt (Descript transcript of the raw footage)
//          scripts/faces.json         (face detections sampled at 4fps from the raw footage)
// Output:  src/edit-data.ts
import fs from "node:fs";
import { parseSrt } from "@remotion/captions";

const FPS = 30;
const SRC_W = 1920;
const SRC_H = 1080;
const CROP_W = (SRC_H * 9) / 16; // 607.5px wide window in the source
const PRE = 0.1; // seconds of air before a kept line
const POST = 0.15; // seconds of air after a kept line

// The cut: each group is a run of transcript lines played continuously.
const GROUPS = [
  [3, 8], // "What made you get into it?" -> bullied as a kid, boxing changed my life
  [21, 21], // "What made you stay, though?"
  [22, 25], // the pride
  [27, 28], // young person watching, what advice
  [29, 29], // jump on in
  [31, 32], // day one is now
  [34, 38], // just go to the gym...
  [43, 43], // have you lost any fights?
  [44, 45], // couple of losses
  [74, 75], // where do you see yourself in five years?
  [76, 76], // DAZN
  [78, 79], // big paychecks, champion
  [80, 83], // I just turned 18 today
  [84, 88], // start now, don't let anybody...
  [90, 91], // jump into it, smash it
  [95, 99], // scared of failing
  [100, 102], // we're all gonna be buried one day
];

// Clean caption text (the audio keeps natural stutters; captions read cleanly).
const TEXT = {
  6: "I got bullied as a kid in school, and it always happened until one day I",
  22: "The pride.",
  24: "I go into that ring on the night, and I show everything I've",
  43: "Have you lost in any fights or anything like that?",
  76: "We see ourselves fighting on DAZN, the big fights.",
  79: "We're gonna be a champion.",
  84: "Start now.",
  86: "Don't let any negative thoughts, don't let anybody tell",
  87: "you anything different.",
  88: "Just go.",
};

const srt = fs.readFileSync(new URL("./raw-transcript.srt", import.meta.url), "utf8");
const { captions: lines } = parseSrt({ input: srt });
let speaker = "MHRCONNECTS";
const L = lines.map((c, i) => {
  let text = c.text.replace(/\s+/g, " ").trim();
  const m = text.match(/^(MHRCONNECTS|James):\s*/);
  if (m) {
    speaker = m[1];
    text = text.slice(m[0].length);
  }
  return { idx: i + 1, start: c.startMs / 1000, end: c.endMs / 1000, speaker, text: TEXT[i + 1] ?? text };
});
const line = (n) => L[n - 1];

// --- face tracks -------------------------------------------------------------
const faces = JSON.parse(fs.readFileSync(new URL("./faces.json", import.meta.url), "utf8"));
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const jamesAt = [];
const interviewerAt = [];
for (const { t, faces: fs_ } of faces) {
  const big = fs_.filter((f) => f[2] >= 140 && f[1] < 700);
  const james = big.filter((f) => f[0] > 500 && f[0] < 1150).sort((a, b) => b[2] - a[2])[0];
  if (james) jamesAt.push({ t, x: james[0] });
  const ref = james ? james[0] : 850;
  const iv = big.filter((f) => f[0] > ref + 250).sort((a, b) => b[2] - a[2])[0];
  if (iv) interviewerAt.push({ t, x: iv[0] });
}
const clampCenter = (x) => Math.min(SRC_W - CROP_W / 2, Math.max(CROP_W / 2, x));
// Per-sample estimates (4 samples/sec) for each person, with gaps filled.
const STEP = 0.25;
const N = faces.length;
const fill = (arr) => {
  // linear interpolation over nulls, hold at the ends
  const out = [...arr];
  let last = -1;
  for (let i = 0; i < N; i++) {
    if (out[i] == null) continue;
    if (last === -1) for (let k = 0; k < i; k++) out[k] = out[i];
    else for (let k = last + 1; k < i; k++) out[k] = out[last] + ((out[i] - out[last]) * (k - last)) / (i - last);
    last = i;
  }
  for (let k = last + 1; k < N; k++) out[k] = out[last];
  return out;
};
const jRaw = new Array(N).fill(null);
const iRaw = new Array(N).fill(null);
for (const p of jamesAt) jRaw[Math.round(p.t / STEP)] = p.x;
for (const p of interviewerAt) iRaw[Math.round(p.t / STEP)] = p.x;
const jFilled = fill(jRaw);
// Interviewer detections are sparse (profile view): estimate from the local offset to James.
const offsets = interviewerAt.map((p) => ({ t: p.t, d: p.x - jFilled[Math.round(p.t / STEP)] }));
const globalOffset = median(offsets.map((o) => o.d)) ?? 480;
const iFilled = jFilled.map((jx, k) => {
  if (iRaw[k] != null) return iRaw[k];
  const near = offsets.filter((o) => Math.abs(o.t - k * STEP) < 4).map((o) => o.d);
  return jx + (median(near) ?? globalOffset);
});
// Heavy smoothing so the virtual camera glides instead of jittering.
const smooth = (arr, radius) =>
  arr.map((_, i) => {
    const w = arr.slice(Math.max(0, i - radius), i + radius + 1).sort((a, b) => a - b);
    return w[Math.floor(w.length / 2)];
  });
const avg = (arr, radius) =>
  arr.map((_, i) => {
    const w = arr.slice(Math.max(0, i - radius), i + radius + 1);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
const jTrack = avg(smooth(jFilled, 4), 4);
// The interviewer is in profile facing left: bias the window toward the space he faces.
const iTrack = avg(smooth(iFilled, 4), 4).map((x, k) => Math.max(x + 20, jTrack[k] + 380));
// Crop keyframes for a shot, in source seconds -> crop centre x.
const cropKeys = (who, a, b) => {
  const track = who === "James" ? jTrack : iTrack;
  const keys = [];
  for (let t = a; t <= b + 1e-6; t += 0.5) keys.push(Math.round(clampCenter(track[Math.min(N - 1, Math.round(t / STEP))])));
  // Ease out tiny wobbles: if the whole shot moves less than 60px, hold it still.
  if (Math.max(...keys) - Math.min(...keys) < 60) return [Math.round(median(keys))];
  return keys;
};

// --- build clips + captions ---------------------------------------------------
const clips = [];
const words = [];
let outFrame = 0;
for (const [a, b] of GROUPS) {
  const ls = [];
  for (let n = a; n <= b; n++) ls.push(line(n));
  const gStart = Math.round((ls[0].start - PRE) * FPS);
  const gEnd = Math.round((ls.at(-1).end + POST) * FPS);
  // split into shots at speaker changes (cut at the midpoint of the gap)
  const shots = [];
  let cur = { speaker: ls[0].speaker, start: gStart };
  for (let i = 1; i < ls.length; i++) {
    if (ls[i].speaker !== ls[i - 1].speaker) {
      const cut = Math.round(((ls[i - 1].end + ls[i].start) / 2) * FPS);
      shots.push({ ...cur, end: cut });
      cur = { speaker: ls[i].speaker, start: cut };
    }
  }
  shots.push({ ...cur, end: gEnd });
  for (const s of shots) {
    clips.push({
      from: outFrame + (s.start - gStart),
      durationInFrames: s.end - s.start,
      trimBefore: s.start,
      speaker: s.speaker,
      cropKeys: cropKeys(s.speaker, s.start / FPS, s.end / FPS),
    });
  }
  // words: spread each line's duration over its words, weighted by length
  const offsetMs = (outFrame - gStart) * (1000 / FPS);
  for (const l of ls) {
    const ws = l.text.split(" ").filter(Boolean);
    const weights = ws.map((w) => w.length + 2);
    const total = weights.reduce((x, y) => x + y, 0);
    let t = l.start * 1000;
    const dur = (l.end - l.start) * 1000;
    ws.forEach((w, i) => {
      const d = (weights[i] / total) * dur;
      words.push({
        text: " " + w,
        startMs: Math.round(t + offsetMs),
        endMs: Math.round(t + d + offsetMs),
        timestampMs: Math.round(t + d / 2 + offsetMs),
        confidence: null,
        speaker: l.speaker,
        pageBreakAfter: i === ws.length - 1 && /[.?!]$/.test(w),
      });
      t += d;
    });
  }
  outFrame += gEnd - gStart;
}
for (let i = 0; i < words.length - 1; i++) {
  if (words[i].speaker !== words[i + 1].speaker) words[i].pageBreakAfter = true;
}

const header = `// Generated by scripts/build-edit.mjs — do not edit by hand.\n`;
const body = `export type Speaker = "James" | "MHRCONNECTS";
export type Clip = { from: number; durationInFrames: number; trimBefore: number; speaker: Speaker; cropKeys: number[] };
export type Word = { text: string; startMs: number; endMs: number; timestampMs: number; confidence: null; speaker: Speaker; pageBreakAfter: boolean };
export const FPS = ${FPS};
export const SRC_W = ${SRC_W};
export const SRC_H = ${SRC_H};
export const TOTAL_FRAMES = ${outFrame};
export const CLIPS: Clip[] = ${JSON.stringify(clips, null, 1)};
export const WORDS: Word[] = ${JSON.stringify(words)};
`;
fs.writeFileSync(new URL("../src/edit-data.ts", import.meta.url), header + body);
console.log(`clips=${clips.length} words=${words.length} duration=${(outFrame / FPS).toFixed(2)}s`);
console.log(clips.map((c) => `${(c.from / FPS).toFixed(1)}s ${c.speaker.padEnd(11)} x=${c.cropKeys.join(',')} (${(c.durationInFrames / FPS).toFixed(1)}s, raw ${(c.trimBefore / FPS).toFixed(1)}s)`).join("\n"));
console.log("james samples", jamesAt.length, "interviewer samples", interviewerAt.length);
