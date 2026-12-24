// Build the long-form (YouTube, 16:9) edits: every interviews/<slug>/config.json with a "keep"
// list becomes a <slug>-youtube composition. Writes src/full.generated.ts.
//   node scripts/build-full.mjs
import fs from "node:fs";
import path from "node:path";
import { parseSrt } from "@remotion/captions";

const FPS = 30;
const PRE = 0.3;
const POST = 0.6;
const MAX_GAP = 3;
const TEASER_PAD = 0.25;
const END_CARD = 8; // seconds; room for YouTube end-screen elements
const root = path.resolve(import.meta.dirname, "..");

const parseLines = (spec) =>
  spec.split(",").flatMap((r) => {
    const [a, b] = r.trim().split("-").map(Number);
    return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i);
  });

const build = (slug) => {
  const dir = path.join(root, "interviews", slug);
  const c = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
  const { captions } = parseSrt({ input: fs.readFileSync(path.join(dir, "transcript.srt"), "utf8") });
  let speaker = "host";
  const lines = captions.map((cap, i) => {
    let text = cap.text.replace(/\s+/g, " ").trim();
    const m = text.match(/^([^:]{1,40}):\s*/);
    if (m) {
      speaker = m[1].trim().toLowerCase() === (c.hostLabel ?? c.host).toLowerCase() ? "host" : "guest";
      text = text.slice(m[0].length);
    }
    return { idx: i + 1, start: cap.startMs / 1000, end: cap.endMs / 1000, speaker, text: c.captionFixes?.[i + 1] ?? text };
  });
  const line = (n) => lines[n - 1];
  // optional real per-word timings (words.json: { lineIdx: [[word, startSec, endSec], ...] })
  const wf = path.join(dir, "words.json");
  const wordTimes = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, "utf8")) : null;
  const maxGap = c.maxGap ?? MAX_GAP;

  // runs of kept lines (pauses up to MAX_GAP stay in)
  const runs = [];
  for (const n of parseLines(c.keep)) {
    const r = runs.at(-1);
    if (r && r.at(-1).idx === n - 1 && line(n).start - r.at(-1).end <= maxGap) r.push(line(n));
    else runs.push([line(n)]);
  }

  const segments = [];
  const words = [];
  const lineAt = {};
  let out = 0; // seconds in the output timeline
  const addSegment = (ls, s, e, kind) => {
    const from = Math.round(out * FPS);
    const durationInFrames = Math.round((e - s) * FPS);
    segments.push({ kind, from, durationInFrames, trimBefore: Math.round(s * FPS) });
    const shift = out - s;
    for (const l of ls) {
      if (kind === "main") lineAt[l.idx] = { startMs: Math.round((l.start + shift) * 1000), endMs: Math.round((l.end + shift) * 1000) };
      const ws = l.text.split(" ").filter(Boolean);
      const wts = ws.map((w) => w.length + 2);
      const tot = wts.reduce((a, b) => a + b, 0);
      const real = wordTimes?.[l.idx];
      let t = l.start;
      ws.forEach((w, i) => {
        let d = ((l.end - l.start) * wts[i]) / tot;
        if (real?.length) {
          // map caption word i onto the spoken words it covers
          const a = Math.floor((i * real.length) / ws.length);
          const b = Math.max(a, Math.floor(((i + 1) * real.length) / ws.length) - 1);
          t = real[a][1];
          d = Math.max(0.08, (i === ws.length - 1 ? real.at(-1)[2] : real[Math.min(real.length - 1, b + 1)][1]) - t);
        }
        words.push({
          text: " " + w,
          startMs: Math.round((t + shift) * 1000),
          endMs: Math.round((t + d + shift) * 1000),
          timestampMs: null,
          confidence: null,
          speaker: l.speaker,
          pageBreakAfter: i === ws.length - 1 && /[.?!]$/.test(w),
        });
        t += d;
      });
    }
    out += durationInFrames / FPS;
  };

  // cold-open teaser
  let teaserFrames = 0;
  if (Array.isArray(c.teaser)) {
    // teaser as [fromSec, toSec]: exact soundbite across lines
    const [a, b] = c.teaser;
    const ls = lines.filter((l) => l.end > a && l.start < b).map((l) => ({ ...l, start: Math.max(l.start, a), end: Math.min(l.end, b) }));
    addSegment(ls, a, b, "teaser");
    teaserFrames = segments[0].durationInFrames;
  } else if (c.teaser) {
    const l = line(c.teaser);
    addSegment([l], l.start - TEASER_PAD, l.end + TEASER_PAD, "teaser");
    teaserFrames = segments[0].durationInFrames;
  }
  runs.forEach((ls, i) => {
    const s = Math.max(0, ls[0].start - PRE);
    let e = ls.at(-1).end + POST;
    if (runs[i + 1]) e = Math.min(e, runs[i + 1][0].start - PRE - 0.05);
    addSegment(ls, s, e, "main");
  });
  for (let i = 0; i < words.length - 1; i++) if (words[i].speaker !== words[i + 1].speaker) words[i].pageBreakAfter = true;
  const mainEnd = Math.round(out * FPS);

  const at = (n) => lineAt[n];
  const chapters = Object.entries(c.chapters ?? {})
    .filter(([n]) => at(n))
    .map(([n, label]) => ({ startMs: at(n).startMs, label }));
  const quotes = Object.entries(c.quotes ?? {})
    .filter(([n]) => at(n))
    .map(([n, l]) => ({ ...at(n), lines: l, speaker: line(Number(n)).speaker }));
  const stickers = Object.entries(c.stickers ?? {})
    .filter(([n]) => at(n))
    .map(([n, v]) => (typeof v === "string" ? { startMs: at(n).startMs, text: v } : { startMs: at(n).startMs, ...v }));
  // optional premium graphics: section title cards, a prediction->result callback card
  const sections = Object.entries(c.sections ?? {})
    .filter(([n]) => at(n))
    .map(([n, [title, sub]]) => ({ startMs: at(n).startMs, title, sub }));
  const callback = c.callback && at(c.callback.line) ? { startMs: at(c.callback.line).startMs, said: c.callback.said, result: c.callback.result, side: c.callback.side ?? "right" } : null;
  const firstGuest = segments.find((s) => s.kind === "main");
  const guestLine = lines.find((l) => l.speaker === "guest" && lineAt[l.idx] && l.end - l.start > 2);

  const total = mainEnd + END_CARD * FPS;
  console.log(`${slug}-youtube: ${Math.floor(total / FPS / 60)}:${String(Math.round((total / FPS) % 60)).padStart(2, "0")} (teaser ${(teaserFrames / FPS).toFixed(1)}s, ${chapters.length} chapters)`);
  // chapter times for the YouTube description
  console.log(chapters.map((ch) => `${Math.floor(ch.startMs / 60000)}:${String(Math.floor((ch.startMs / 1000) % 60)).padStart(2, "0")} ${ch.label}`).join("\n"));
  // angles {line: [zoom, x, y]}: camera angle changes (a locked 16:9 box zoomed from the 1920x1080
  // shot) starting just before that line. Splits main segments there; the angle carries forward.
  if (c.angles) {
    const cuts = Object.entries(c.angles)
      .filter(([n]) => at(n))
      .map(([n, z]) => ({ f: Math.round((at(n).startMs / 1000 - 0.12) * FPS), z }))
      .sort((a, b) => a.f - b.f);
    const split = [];
    let cur = [1, 0, 0];
    for (const sg of segments) {
      if (sg.kind !== "main") { split.push({ ...sg, zoom: c.teaserAngle ?? [1, 0, 0] }); continue; }
      let start = sg.from;
      const end = sg.from + sg.durationInFrames;
      for (const k of cuts) {
        if (k.f <= start) { if (k.f > sg.from - 1) cur = k.z; continue; }
        if (k.f >= end) break;
        if (k.f - start >= 15) split.push({ ...sg, from: start, durationInFrames: k.f - start, trimBefore: sg.trimBefore + (start - sg.from), zoom: cur });
        else if (split.length && split.at(-1).from + split.at(-1).durationInFrames === start) { /* too short: keep previous angle */ }
        cur = k.z;
        if (k.f - start >= 15) start = k.f;
      }
      split.push({ ...sg, from: start, durationInFrames: end - start, trimBefore: sg.trimBefore + (start - sg.from), zoom: cur });
    }
    segments.length = 0;
    segments.push(...split);
  }
  // frame {w, right}: punch in to a 16:9 box w px wide that follows the guest's face, with its right
  // edge `right` px past the face (leaves out someone on the guest's right). Splits segments where
  // the camera moved, so each piece gets its own framing.
  let framed = segments;
  if (c.frame) {
    const tr = JSON.parse(fs.readFileSync(path.join(root, "interviews", c.source, "track.json"), "utf8"));
    const want = (sec) => {
      const fx = tr.guest[Math.min(tr.guest.length - 1, Math.max(0, Math.round(sec / tr.step)))];
      return Math.round(Math.min(1920 - c.frame.w, Math.max(0, fx + c.frame.right - c.frame.w)));
    };
    framed = [];
    for (const sg of segments) {
      let piece = { ...sg, durationInFrames: 0, frameX: want(sg.trimBefore / FPS) };
      for (let k = 0; k < sg.durationInFrames; k += 15) {
        const x = want((sg.trimBefore + k) / FPS);
        if (Math.abs(x - piece.frameX) > 90 && k - (piece.trimBefore - sg.trimBefore) >= 60) {
          piece.durationInFrames = k - (piece.trimBefore - sg.trimBefore);
          framed.push(piece);
          piece = { ...sg, from: sg.from + k, trimBefore: sg.trimBefore + k, durationInFrames: 0, frameX: x };
        }
      }
      piece.durationInFrames = sg.from + sg.durationInFrames - piece.from;
      framed.push(piece);
    }
  }
  return {
    slug,
    source: c.source,
    host: c.host,
    guest: c.guest,
    motto: c.motto ?? "Real people, real talk",
    hook: c.hook,
    teaserFrames,
    mainEnd,
    totalFrames: total,
    nameTagMs: c.nameTagLine && at(c.nameTagLine) ? at(c.nameTagLine).startMs : guestLine ? lineAt[guestLine.idx].startMs : (firstGuest.from / FPS) * 1000,
    subscribeAt: (c.subscribeAt ?? []).map((s) => Math.round(s * FPS)),
    segments: framed,
    words,
    chapters,
    quotes,
    stickers,
    guestTags: Object.entries(c.guestTags ?? {}).filter(([n]) => at(n)).map(([n, [name, role]]) => ({ ms: at(n).startMs, name, role })),
    hostTag: c.hostTag && at(c.hostTag.line) ? { ms: at(c.hostTag.line).startMs, name: c.hostTag.name, role: c.hostTag.role, style: c.hostTag.style, side: c.hostTag.side } : null,
    thumbnail: c.thumbnail ?? null,
    frame: c.frame ?? null,
    sections,
    callback,
    stickerStyle: c.stickerStyle ?? "sticker",
    hookPosition: c.hookPosition ?? "top",
    quotePunchIn: c.quotePunchIn ?? false,
  };
};

const slugs = fs
  .readdirSync(path.join(root, "interviews"))
  .filter((d) => {
    const f = path.join(root, "interviews", d, "config.json");
    return fs.existsSync(f) && JSON.parse(fs.readFileSync(f, "utf8")).keep;
  });
fs.writeFileSync(
  path.join(root, "src", "full.generated.ts"),
  `// Generated by scripts/build-full.mjs — do not edit by hand.\nimport type { FullInterview } from "./FullInterview";\nexport const FULL_INTERVIEWS: FullInterview[] = ${JSON.stringify(slugs.map(build))};\n`,
);
