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

// The cut, as two parts. Each entry is a transcript line number (scripts/raw-transcript.srt).
// Consecutive lines play continuously; pauses longer than MAX_GAP are tightened out.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const PARTS = {
  // Intro -> bullied as a kid -> passion -> wanting to quit -> pride -> advice -> losses ("we keep on going")
  Part1: [...range(1, 29), ...range(31, 41), ...range(43, 47)],
  // Learning from losses -> advice to young people -> younger self -> five years -> 18 today -> fear of failing
  // (skips the "link in bio" lines: he didn't have a link to give)
  Part2: [...range(49, 54), ...range(55, 58), ...range(62, 88), ...range(90, 102)],
};
const MAX_GAP = 0.6;

// Motion graphics -----------------------------------------------------------
// Big kinetic "quote slams" on the strongest lines (replace normal captions while on screen).
// Each entry: transcript line -> the lines of text to slam in.
const QUOTES = {
  8: ["Boxing changed", "my life"],
  22: ["The", "pride"],
  31: ["Day one", "is now"],
  79: ["Gonna be a", "champion"],
  84: ["Start", "now"],
  100: ["We're all gonna be", "buried one day"],
};
// Pop-up fact stickers, shown when the line starts.
const STICKERS = {
  45: "More wins than losses",
  67: "Age 30",
  76: "5-year goal: DAZN",
  82: "18 today",
};

// Clean caption text (the audio keeps natural stutters; captions read cleanly).
const TEXT = {
  20: "But we must do it because it's what makes us men.",
  33: "That's the most important part.",
  41: "Just keep it going.",
  46: "So tonight, we're hoping to keep that momentum going.",
  62: "Just get into it.",
  70: "Of course.",
  71: "We always wanted to do boxing when we were younger, and we're still at it now.",
  72: "We keep training hard, and that's all that matters.",
  77: "We're gonna be a big fighter.",
  101: "So what does it matter, you know?",
  49: "I'm guessing every single time you lost in this ring, it always showed you",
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
  // The interviewer stands just to James's right; anything further out is someone in the background.
  const iv = big.filter((f) => f[0] > ref + 250 && f[0] < ref + 650).sort((a, b) => b[2] - a[2])[0];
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
  // Lock the frame for the whole shot (no panning), like a fixed camera on the speaker.
  return [Math.round(median(keys))];
};

// --- build clips + captions -----------------------------------------------------
const buildPart = (lineNumbers) => {
  // group consecutive line numbers whose gap is small
  const groups = [];
  for (const n of lineNumbers) {
    const g = groups.at(-1);
    const prev = g?.at(-1);
    if (prev && prev.idx === n - 1 && line(n).start - prev.end <= MAX_GAP) g.push(line(n));
    else groups.push([line(n)]);
  }
  const clips = [];
  const words = [];
  const lineTimes = {};
  let outFrame = 0;
  for (const ls of groups) {
    const gStart = Math.max(0, Math.round((ls[0].start - PRE) * FPS));
    const gEnd = Math.round((ls.at(-1).end + POST) * FPS);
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
      if (s.end - s.start <= 0) continue;
      clips.push({
        // punch-in zoom on every cut (start of a group or a speaker change)
        punch: true,
        from: outFrame + (s.start - gStart),
        durationInFrames: s.end - s.start,
        trimBefore: s.start,
        speaker: s.speaker,
        cropKeys: cropKeys(s.speaker, s.start / FPS, s.end / FPS),
      });
    }
    const offsetMs = (outFrame - gStart) * (1000 / FPS);
    for (const l of ls) {
      lineTimes[l.idx] = { startMs: Math.round(l.start * 1000 + offsetMs), endMs: Math.round(l.end * 1000 + offsetMs) };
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
  const quotes = Object.entries(QUOTES)
    .filter(([n]) => lineTimes[n])
    .map(([n, lines]) => ({ ...lineTimes[n], lines, speaker: line(Number(n)).speaker }));
  const stickers = Object.entries(STICKERS)
    .filter(([n]) => lineTimes[n])
    .map(([n, text]) => ({ startMs: lineTimes[n].startMs, text }));
  return { totalFrames: outFrame, clips, words, quotes, stickers };
};

// Report how far each speaker's face drifts from the locked frame centre (window is ±304px).
const drift = (clip) => {
  const track = clip.speaker === "James" ? jTrack : iTrack;
  let max = 0;
  for (let f = 0; f < clip.durationInFrames; f += 7) {
    const k = Math.min(N - 1, Math.round((clip.trimBefore + f) / FPS / STEP));
    max = Math.max(max, Math.abs(track[k] - clip.cropKeys[0]));
  }
  return Math.round(max);
};

const parts = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, buildPart(v)]));

const header = `// Generated by scripts/build-edit.mjs — do not edit by hand.\n`;
const body = `export type Speaker = "James" | "MHRCONNECTS";
export type Clip = { punch: boolean; from: number; durationInFrames: number; trimBefore: number; speaker: Speaker; cropKeys: number[] };
export type Word = { text: string; startMs: number; endMs: number; timestampMs: number; confidence: null; speaker: Speaker; pageBreakAfter: boolean };
export type Quote = { startMs: number; endMs: number; lines: string[]; speaker: Speaker };
export type Sticker = { startMs: number; text: string };
export type PartData = { totalFrames: number; clips: Clip[]; words: Word[]; quotes: Quote[]; stickers: Sticker[] };
export const FPS = ${FPS};
export const SRC_W = ${SRC_W};
export const SRC_H = ${SRC_H};
export const PARTS: Record<"Part1" | "Part2", PartData> = ${JSON.stringify(parts)};
`;
fs.writeFileSync(new URL("../src/edit-data.ts", import.meta.url), header + body);
for (const [k, p] of Object.entries(parts)) {
  const sec = p.totalFrames / FPS;
  console.log(`${k} worst face drift inside locked frame: ${Math.max(...p.clips.map(drift))}px`);
  console.log(`${k} quotes: ${p.quotes.map((q) => q.lines.join(" ")).join(" | ")} / stickers: ${p.stickers.map((x) => x.text).join(" | ")}`);
  console.log(`${k}: ${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")} (${sec.toFixed(1)}s), ${p.clips.length} shots, ${p.words.length} words`);
}
