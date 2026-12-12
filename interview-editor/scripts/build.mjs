// Turn every interviews/<slug>/ (config.json + transcript.srt + faces.json) into
// src/interviews.generated.ts, which the Remotion compositions read.
//   node scripts/build.mjs
import fs from "node:fs";
import path from "node:path";
import { parseSrt } from "@remotion/captions";

const FPS = 30;
// Cut timing per layout. "speaker": tight jump cuts. "both": natural pace, pauses kept.
const TIMING = {
  speaker: { pre: 0.1, post: 0.15, maxGap: 0.6 },
  both: { pre: 0.35, post: 0.5, maxGap: 3 },
};
const root = path.resolve(import.meta.dirname, "..");

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const parseLines = (spec) =>
  spec.split(",").flatMap((r) => {
    const [a, b] = r.trim().split("-").map(Number);
    return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i);
  });

const buildInterview = (slug) => {
  const dir = path.join(root, "interviews", slug);
  const config = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
  const faces = JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8"));
  const { captions } = parseSrt({ input: fs.readFileSync(path.join(dir, "transcript.srt"), "utf8") });
  const W = faces.width;
  const H = faces.height;
  // layout "speaker": 9:16 crop that follows whoever is talking.
  // layout "both": both people in one wide shot, no speaker switching, no quick cuts.
  const layout = config.layout === "both" ? "both" : "speaker";
  const { pre: PRE, post: POST, maxGap: MAX_GAP } = { ...TIMING[layout], ...(config.maxGap ? { maxGap: config.maxGap } : {}) };
  const vertical = H > W;
  const zoom = layout === "speaker" && vertical ? (config.speakerZoom ?? 1.8) : 1;
  const CROP_W = layout === "both" ? (vertical ? W : Math.min(W, H)) : Math.min(W, (H * 9) / 16) / zoom;

  // --- transcript lines, with speaker = "host" | "guest" ---------------------------------
  const labelRe = /^([^:]{1,40}):\s*/;
  let speaker = "host";
  const lines = captions.map((c, i) => {
    let text = c.text.replace(/\s+/g, " ").trim();
    const m = text.match(labelRe);
    if (m) {
      speaker = m[1].trim().toLowerCase() === (config.hostLabel ?? config.host).toLowerCase() ? "host" : "guest";
      text = text.slice(m[0].length);
    }
    const n = i + 1;
    return { idx: n, start: c.startMs / 1000, end: c.endMs / 1000, speaker, text: config.captionFixes?.[n] ?? text };
  });
  const wf = path.join(dir, "words.json");
  const wordTimes = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, "utf8")) : null;
  for (const [n, who] of Object.entries(config.speakers ?? {})) if (lines[n - 1]) lines[n - 1].speaker = who;
  const line = (n) => {
    if (!lines[n - 1]) throw new Error(`${slug}: transcript has no line ${n}`);
    return lines[n - 1];
  };

  // --- face tracks for host and guest -----------------------------------------------------
  const N = faces.samples.length;
  const minSize = W * 0.07;
  const maxGap = W * (config.pairGap ?? (vertical ? 0.7 : 0.34)); // how far apart the two people can stand
  // guestSwitch: { t, side } — the guest changes side at time t (two shoots joined together).
  const side0 = (config.guestSide ?? "left") === "left";
  const sw = config.guestSwitch;
  const gY = [];
  const hY = [];
  const sideAt = (t) => (sw && t >= sw.t ? sw.side === "left" : side0);
  const trackFor = (guestLeft, inRange) => {
  const big = faces.samples.map(({ t, faces: fs_ }) => (inRange(t) ? fs_.filter((f) => f[2] >= minSize && f[1] < H * 0.65) : []));
  // Pass 1: where does the guest usually stand? Use frames with two people side by side.
  const pairGuestX = [];
  for (const fs_ of big) {
    const two = [...fs_].sort((p, q) => q[2] - p[2]).slice(0, 2).sort((p, q) => p[0] - q[0]);
    if (two.length === 2 && two[1][0] - two[0][0] > W * 0.13 && two[1][0] - two[0][0] < maxGap)
      pairGuestX.push(guestLeft ? two[0][0] : two[1][0]);
  }
  const guestHome =
    median(pairGuestX) ?? median(big.flatMap((fs_) => fs_.map((f) => f[0]))) ?? W * (guestLeft ? 0.42 : 0.62);
  // Pass 2: guest = biggest face near their usual spot; host = a face beside the guest at a
  // sensible distance (anything further away is someone in the background).
  const gRaw = new Array(N).fill(null);
  const hRaw = new Array(N).fill(null);
  big.forEach((fs_, k) => {
    const g = fs_.filter((f) => Math.abs(f[0] - guestHome) < W * 0.17).sort((p, q) => q[2] - p[2])[0];
    if (g) { gRaw[k] = g[0]; gY.push({ t: faces.samples[k].t, y: g[1] }); }
    const ref = g ? g[0] : guestHome;
    const h = fs_
      .filter((f) => {
        const d = guestLeft ? f[0] - ref : ref - f[0];
        return d > W * 0.13 && d < maxGap;
      })
      .sort((p, q) => q[2] - p[2])[0];
    if (h) { hRaw[k] = h[0]; hY.push({ t: faces.samples[k].t, y: h[1] }); }
  });
  const fill = (arr, fallback) => {
    const out = [...arr];
    let last = -1;
    for (let i = 0; i < N; i++) {
      if (out[i] == null) continue;
      if (last === -1) for (let k = 0; k < i; k++) out[k] = out[i];
      else for (let k = last + 1; k < i; k++) out[k] = out[last] + ((out[i] - out[last]) * (k - last)) / (i - last);
      last = i;
    }
    if (last === -1) return out.map(() => fallback);
    for (let k = last + 1; k < N; k++) out[k] = out[last];
    return out;
  };
  const gFilled = fill(gRaw, W * (guestLeft ? 0.42 : 0.62));
  // host is often in profile (fewer detections): fill gaps from the local offset to the guest
  const offs = hRaw.map((x, k) => (x == null ? null : x - gFilled[k]));
  const globalOff = median(offs.filter((o) => o != null)) ?? W * (guestLeft ? 0.25 : -0.25);
  const hFilled = gFilled.map((gx, k) => {
    if (hRaw[k] != null) return hRaw[k];
    const local = offs.slice(Math.max(0, k - 16), k + 17).filter((o) => o != null);
    return gx + (median(local) ?? globalOff);
  });
  const smooth = (arr, r) =>
    arr.map((_, i) => {
      const w = arr.slice(Math.max(0, i - r), i + r + 1).sort((a, b) => a - b);
      return w[Math.floor(w.length / 2)];
    });
  const avg = (arr, r) =>
    arr.map((_, i) => {
      const w = arr.slice(Math.max(0, i - r), i + r + 1);
      return w.reduce((a, b) => a + b, 0) / w.length;
    });
    const t = { guest: avg(smooth(gFilled, 4), 4), host: avg(smooth(hFilled, 4), 4), fg: smooth(gFilled, 2), fh: smooth(hFilled, 2) };
    t.host = t.host.map((x) => x + (guestLeft ? 20 : -20));
    return t;
  };
  const tA = trackFor(side0, (t) => !sw || t < sw.t);
  const tB = sw ? trackFor(sw.side === "left", (t) => t >= sw.t) : tA;
  const pick = (k) => tA[k].map((x, i) => (sw && faces.samples[i].t >= sw.t ? tB[k][i] : x));
  const fastTrack = { guest: pick("fg"), host: pick("fh").map((x) => x + (side0 ? 20 : -20)) };
  const track = { guest: tA.guest.map((x, k) => (sw && faces.samples[k].t >= sw.t ? tB.guest[k] : x)), host: tA.host.map((x, k) => (sw && faces.samples[k].t >= sw.t ? tB.host[k] : x)) };

  // saved so the long-form build can follow the guest too
  fs.writeFileSync(path.join(dir, "track.json"), JSON.stringify({ step: faces.step, guest: track.guest.map(Math.round) }));
  const clamp = (x) => Math.min(W - CROP_W / 2, Math.max(CROP_W / 2, x));
  const cropFor = (who, a, b) => {
    const ks = [];
    for (let t = a; t <= b + 1e-6; t += 0.5) ks.push(track[who][Math.min(N - 1, Math.round(t / faces.step))]);
    let x = clamp(median(ks));
    // guestShift: move the guest crop sideways (px) to leave out someone sitting right next to them
    const gs = curPart?.guestShift ?? config.guestShift;
    if (who === "guest" && gs) x = clamp(x + gs);
    if (who === "host" && config.hostShift && (!sw || b < sw.t)) x = clamp(x + config.hostShift);
    return Math.round(x); // locked per shot: no panning
  };
  // Face height for zoomed shots: median face y near the shot, else over the whole video.
  const cropYFor = (who, a, b) => {
    const ys = who === "guest" ? gY : hY;
    return Math.round(median(ys.filter((p) => p.t >= a - 1 && p.t <= b + 1).map((p) => p.y)) ?? median(ys.map((p) => p.y)) ?? H * 0.3);
  };
  // Centre of the two people, for the "both" layout.
  const pairCenter = (a, b) => {
    const ks = [];
    for (let t = a; t <= b + 1e-6; t += 0.5) {
      const k = Math.min(N - 1, Math.round(t / faces.step));
      ks.push((track.guest[k] + track.host[k]) / 2);
    }
    return Math.round(clamp(median(ks)));
  };

  // --- parts --------------------------------------------------------------------------------
  // follow: a slow virtual camera that only moves when the speaker leaves a dead zone.
  // Returns cropX keyframes every 0.5s (null if the camera barely moves).
  const panFor = (who, a, b) => {
    const DZ = config.follow.deadZone ?? 110;
    const xs = [];
    for (let f = a; f <= b; f += FPS / 2) xs.push(fastTrack[who][Math.min(N - 1, Math.round(f / FPS / faces.step))]);
    let cam = cropFor(who, a / FPS, Math.min(b, a + 2 * FPS) / FPS);
    const cams = xs.map((x) => {
      if (x - cam > DZ) cam = x - DZ;
      else if (cam - x > DZ) cam = x + DZ;
      return cam;
    });
    const sm = cams.map((_, i) => {
      const w = cams.slice(Math.max(0, i - 1), i + 2);
      return Math.round(clamp(w.reduce((p, q) => p + q, 0) / w.length));
    });
    return Math.max(...sm) - Math.min(...sm) > 20 ? sm : null;
  };
  // --- raw cuts (School of Hard Knocks style) -----------------------------------------------
  // part.segs: [[fromSec, toSec], ...] in source seconds, played in that order with hard cuts.
  // Inside each segment, gaps between words over 0.20s are cut down to 0.08s, filler words and
  // part.drop ranges are removed, swears in config.bleepWords are bleeped (audio + captions).
  const FILLER = /^(uh|um|erm|uhm)$/i;
  const allWords = Object.entries(wordTimes ?? {}).flatMap(([n, ws]) => ws.map(([t, a, b]) => ({ t, a, b, n: Number(n) })));
  const norm = (t) => t.toLowerCase().replace(/[^a-z0-9']/g, "");
  const buildRawPart = (part) => {
    curPart = part;
    const PAD = 0.04; // half of the 0.08s gap left after shortening
    const EDGE_PRE = 0.06;
    const EDGE_POST = 0.12;
    const inDrop = (w) => (part.drop ?? []).some(([a, b]) => (w.a + w.b) / 2 >= a && (w.a + w.b) / 2 < b);
    const bleepRe = new RegExp(`^(${(config.bleepWords ?? []).join("|") || "$^"})$`, "i");
    const clips = [];
    const words = [];
    const bleeps = [];
    let outFrame = 0;
    for (const seg of part.segs) {
      const [sa, sb, segCrop] = seg; // optional 3rd value: fixed cropX for this segment
      const segWords = allWords.filter((w) => (w.a + w.b) / 2 >= sa && (w.a + w.b) / 2 < sb).sort((x, y) => x.a - y.a);
      // runs of kept words with no cut between them
      const runs = [];
      let cur = null;
      for (const w of segWords) {
        const skip = FILLER.test(norm(w.t)) || inDrop(w);
        if (skip) { cur = null; continue; }
        const who = line(w.n).speaker;
        if (cur && w.a - cur.words.at(-1).b <= 0.2 && cur.speaker === who) cur.words.push(w);
        else { cur = { speaker: who, words: [w] }; runs.push(cur); }
      }
      runs.forEach((r, i) => {
        const first = i === 0;
        const last = i === runs.length - 1;
        r.a = Math.max(sa - 0.02, r.words[0].a - (first ? EDGE_PRE : PAD));
        r.b = Math.min(sb + 0.02, r.words.at(-1).b + (last ? EDGE_POST : PAD));
        if (!first) r.a = Math.max(r.a, runs[i - 1].b);
      });
      // one locked crop per speaker stretch inside a segment (jump cuts keep the same framing)
      let k = 0;
      while (k < runs.length) {
        let j = k;
        while (j + 1 < runs.length && runs[j + 1].speaker === runs[k].speaker) j++;
        const who = runs[k].speaker;
        const cropXGroup = cropFor(who, runs[k].a, runs[j].b);
        for (let i = k; i <= j; i++) {
          const r = runs[i];
          // each jump cut re-frames on the speaker (people drift; no panning in the raw look)
          const cropX = segCrop ?? (r.b - r.a >= 0.5 ? cropFor(who, r.a, r.b) : cropXGroup);
          const f0 = Math.round(r.a * FPS);
          const f1 = Math.max(f0 + 1, Math.round(r.b * FPS));
          const offsetMs = (outFrame - f0) * (1000 / FPS);
          clips.push({ punch: false, still: true, from: outFrame, durationInFrames: f1 - f0, trimBefore: f0, speaker: who, cropX, pan: null, zoom, cropY: zoom > 1 ? cropYFor(who, r.a, r.b) : null });
          r.words.forEach((w, wi) => {
            const core = w.t.replace(/[^A-Za-z]/g, "");
            const swear = bleepRe.test(core);
            if (swear) bleeps.push([Math.max(0, w.a * 1000 + offsetMs - 30) / 1000, (w.b * 1000 + offsetMs + 30) / 1000]);
            const text = swear ? w.t.replace(core, core[0] + "*".repeat(core.length - 2) + core.at(-1)) : w.t;
            const nextW = r.words[wi + 1];
            words.push({
              text: (w.t.startsWith("-") ? "" : " ") + text,
              startMs: Math.round(w.a * 1000 + offsetMs),
              endMs: Math.round(w.b * 1000 + offsetMs),
              timestampMs: Math.round(((w.a + w.b) / 2) * 1000 + offsetMs),
              confidence: null,
              speaker: who,
              pageBreakAfter: /[.?!,]$/.test(w.t) || !nextW,
              hardBreak: !nextW,
            });
          });
          outFrame += f1 - f0;
        }
        k = j + 1;
      }
    }
    // green / red highlights: phrases matched against the spoken words
    for (const [color, phrases] of Object.entries(part.highlights ?? {})) {
      for (const ph of phrases) {
        const toks = ph.split(/\s+/).map(norm);
        for (let i = 0; i + toks.length <= words.length; i++) {
          if (toks.every((t, j) => norm(words[i + j].text) === t)) for (let j = 0; j < toks.length; j++) words[i + j].color = color;
        }
      }
    }
    for (let i = 0; i < words.length - 1; i++) if (words[i].speaker !== words[i + 1].speaker) words[i].hardBreak = true;
    // name tag at ~0:03, but only while the guest is on screen
    let nameTagFrom = null;
    if (part.nameTagAt != null) {
      const at = Math.round(part.nameTagAt * FPS);
      const c = clips.find((c) => c.speaker === "guest" && c.from + c.durationInFrames > at + 30);
      if (c) nameTagFrom = Math.max(at, c.from);
    }
    return { raw: true, bleeps, pinTitle: null, hookStyle: "none", questionFrames: 0, name: part.name ?? null, endCard: null, beats: [], labels: [], episodeLabel: null, nameTagFrom, teaserFrames: 0, totalFrames: outFrame, hook: [], motionGraphics: false, clips, words, quotes: [], stickers: [] };
  };
  let curPart = null;
  const buildPart = (part) => {
    curPart = part;
    // trim: { line: [fromSec|null, toSec|null] } cuts a line to part of it (exact word times)
    const seen = {};
    const tl = (n) => {
      const l = line(n);
      seen[n] = (seen[n] ?? 0) + 1;
      // "120#1" = only the first time line 120 is used (e.g. a different cut for the cold open)
      const tr = part.trim?.[`${n}#${seen[n]}`] ?? part.trim?.[n];
      return tr ? { ...l, oStart: l.start, oEnd: l.end, start: tr[0] ?? l.start, end: tr[1] ?? l.end } : l;
    };
    const groups = [];
    for (const n of parseLines(part.lines)) {
      const g = groups.at(-1);
      const prev = g?.at(-1);
      const cur = tl(n);
      if (prev && prev.idx === n - 1 && cur.start - prev.end <= (part.maxGap ?? MAX_GAP)) g.push(cur);
      else groups.push([cur]);
    }
    const clips = [];
    const words = [];
    const lineTimes = {};
    let outFrame = 0;
    // coldOpen: the first group of lines is a teaser played before the interview starts
    let teaserFrames = 0;
    for (const [gi, ls] of groups.entries()) {
      const gStart = Math.max(0, Math.round((ls[0].start - PRE) * FPS));
      const gEnd = Math.round((ls.at(-1).end + POST) * FPS);
      const shots = [];
      let cur = { speaker: ls[0].speaker, start: gStart };
      for (let i = 1; i < ls.length; i++) {
        if (layout === "speaker" && ls[i].speaker !== ls[i - 1].speaker) {
          const cut = Math.round(((ls[i - 1].end + ls[i].start) / 2) * FPS);
          shots.push({ ...cur, end: cut });
          cur = { speaker: ls[i].speaker, start: cut };
        }
      }
      shots.push({ ...cur, end: gEnd });
      // minShot: a shot shorter than this keeps the camera on whoever was on screen before
      // (or after, at the start of a group), so short questions don't cause quick switches.
      // The captions still colour the words by who is speaking.
      if (layout === "speaker" && config.minShot) {
        const min = config.minShot * FPS;
        for (let i = 0; i < shots.length; i++) {
          if (shots[i].end - shots[i].start >= min || shots.length < 2) continue;
          const nb = i > 0 ? shots[i - 1] : shots.find((x, j) => j > i && x.end - x.start >= min) ?? shots[i + 1];
          shots[i].speaker = nb.speaker;
        }
        for (let i = shots.length - 1; i > 0; i--) {
          if (shots[i].speaker === shots[i - 1].speaker) {
            shots[i - 1].end = shots[i].end;
            shots.splice(i, 1);
          }
        }
      }
      // reframe: when the speaker drifts too far from the locked crop, cut to a new framing
      const DRIFT = config.reframeDrift ?? 0;
      const split = [];
      for (const s of shots) {
        if (!DRIFT || layout !== "speaker") { split.push(s); continue; }
        let a = s.start;
        let center = cropFor(s.speaker, a / FPS, Math.min(s.end, a + 2 * FPS) / FPS);
        for (let f = a + FPS; f < s.end - 0.8 * FPS; f += FPS / 2) {
          const x = track[s.speaker][Math.min(N - 1, Math.round(f / FPS / faces.step))];
          if (Math.abs(x - center) > DRIFT && f - a >= 1.5 * FPS) {
            split.push({ ...s, start: a, end: f });
            a = f;
            center = cropFor(s.speaker, a / FPS, Math.min(s.end, a + 2 * FPS) / FPS);
          }
        }
        split.push({ ...s, start: a });
      }
      // patternEvery: cut each shot into ~N-second chunks that alternate wide / punched-in framing,
      // so something on screen changes every few seconds.
      const every = (part.patternEvery ?? 0) * FPS;
      const chunks = [];
      for (const s of split) {
        if (!every || layout !== "speaker") { chunks.push(s); continue; }
        for (let a = s.start; a < s.end; a += every) {
          const b = s.end - (a + every) < every * 0.5 ? s.end : Math.min(s.end, a + every);
          chunks.push({ ...s, start: a, end: b, pz: (chunks.length % 2) === 1 });
          if (b === s.end) break;
        }
      }
      for (const s of chunks) {
        if (s.end <= s.start) continue;
        if (s.pz !== undefined) {
          const zz = s.pz ? 1.3 : 1;
          clips.push({ punch: true, from: outFrame + (s.start - gStart), durationInFrames: s.end - s.start, trimBefore: s.start, speaker: s.speaker, cropX: cropFor(s.speaker, s.start / FPS, s.end / FPS), zoom: zz, cropY: zz > 1 ? cropYFor(s.speaker, s.start / FPS, s.end / FPS) : null, pan: null });
          continue;
        }
        clips.push({
          punch: !!part.motionGraphics,
          from: outFrame + (s.start - gStart),
          durationInFrames: s.end - s.start,
          trimBefore: s.start,
          speaker: s.speaker,
          cropX: layout === "both" ? (vertical ? Math.round(W / 2) : pairCenter(s.start / FPS, s.end / FPS)) : cropFor(s.speaker, s.start / FPS, s.end / FPS),
          pan: layout === "speaker" && config.follow ? panFor(s.speaker, s.start, s.end) : null,
          zoom,
          cropY: zoom > 1 ? cropYFor(s.speaker, s.start / FPS, s.end / FPS) : null,
        });
      }
      const offsetMs = (outFrame - gStart) * (1000 / FPS);
      for (const l of ls) {
        lineTimes[l.idx] = { startMs: Math.round(l.start * 1000 + offsetMs), endMs: Math.round(l.end * 1000 + offsetMs) };
        const ws = l.text.split(" ").filter(Boolean);
        const weights = ws.map((w) => w.length + 2);
        const total = weights.reduce((x, y) => x + y, 0);
        const ls0 = l.oStart ?? l.start;
        let t = ls0 * 1000;
        const dur = ((l.oEnd ?? l.end) - ls0) * 1000;
        ws.forEach((w, i) => {
          let d = (weights[i] / total) * dur;
          const real = wordTimes?.[l.idx];
          if (real?.length) {
            const a = Math.floor((i * real.length) / ws.length);
            const b = Math.max(a, Math.floor(((i + 1) * real.length) / ws.length) - 1);
            t = real[a][1] * 1000;
            d = Math.max(80, ((i === ws.length - 1 ? real.at(-1)[2] : real[Math.min(real.length - 1, b + 1)][1]) * 1000) - t);
          }
          if (t < l.start * 1000 - 60 || t >= l.end * 1000 - 30) { t += d; return; }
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
      if (gi === 0 && part.coldOpen) teaserFrames = outFrame;
    }
    for (let i = 0; i < words.length - 1; i++) if (words[i].speaker !== words[i + 1].speaker) words[i].pageBreakAfter = true;
    // lockCrops (off by default): one crop per person for the whole video. Only for footage where
    // nobody moves; it misframes people who shift around, so per-shot framing is the default.
    if (layout === "speaker" && config.lockCrops) {
      for (const who of ["guest", "host"]) {
        const mine = clips.filter((c) => c.speaker === who);
        if (!mine.length) continue;
        const mx = median(mine.map((c) => c.cropX));
        const ys = mine.map((c) => c.cropY).filter((y) => y != null);
        const my = ys.length ? median(ys) : null;
        for (const c of mine) {
          c.cropX = mx;
          if (c.cropY != null) c.cropY = my;
        }
      }
    }
    const mg = !!part.motionGraphics;
    const quotes = mg
      ? Object.entries(config.quotes ?? {})
          .filter(([n]) => lineTimes[n])
          .map(([n, l]) => ({ ...lineTimes[n], lines: l, speaker: line(Number(n)).speaker }))
      : [];
    const stickers = mg
      ? Object.entries(config.stickers ?? {})
          .filter(([n]) => lineTimes[n])
          .map(([n, text]) => ({ startMs: lineTimes[n].startMs, text }))
      : [];
    // Name tag: when the guest first talks for 2s+ (works with one continuous shot too).
    const firstGuestLine = Object.entries(lineTimes).map(([n, t]) => ({ n: Number(n), ...t })).sort((a, b) => a.startMs - b.startMs).find((t) => line(t.n).speaker === "guest" && t.endMs - t.startMs >= 2000 && t.startMs >= (teaserFrames / FPS) * 1000);
    const nameTagFrom = firstGuestLine ? Math.round((firstGuestLine.startMs / 1000) * FPS) : null;
    // Explainer graphics: each beat is tied to a transcript line (shown from its start, max 2.6s)
    const beats = (part.beats ?? []).filter((b) => lineTimes[b.line]).map(({ line: n, offsetMs, durMs, ...b }) => ({ ...b, startMs: lineTimes[n].startMs + (offsetMs ?? 0), endMs: durMs ? lineTimes[n].startMs + (offsetMs ?? 0) + durMs : Math.min(lineTimes[n].endMs, lineTimes[n].startMs + (offsetMs ?? 0) + 2600) }));
    // question style: card stays up until the guest starts answering (max 6s)
    const qEnd = Object.entries(lineTimes).map(([n, t]) => ({ n: Number(n), ...t })).sort((a, b) => a.startMs - b.startMs).find((t) => line(t.n).speaker === "guest" && t.startMs >= (teaserFrames / FPS) * 1000);
    const questionFrames = qEnd ? Math.min(Math.round(6 * FPS), Math.max(Math.round(2 * FPS), Math.round((qEnd.startMs / 1000) * FPS) - teaserFrames + 10)) : 125;
    return { pinTitle: part.pinTitle ?? null, hookStyle: part.hookStyle ?? (part.hook?.length ? "text" : "none"), questionFrames, name: part.name ?? null, endCard: part.endCard ?? config.endCard ?? null, beats, labels: part.labels ?? [], episodeLabel: part.episodeLabel ?? null, nameTagFrom, teaserFrames, totalFrames: outFrame, hook: part.hook, motionGraphics: mg, clips, words, quotes, stickers };
  };

  const parts = config.parts.map((p) => (p.segs ? buildRawPart(p) : buildPart(p)));
  const part_name = (p) => (p.name ? ` (${p.name})` : "");
  parts.forEach((p, i) => {
    const sec = p.totalFrames / FPS;
    console.log(
      `${slug} ${config.format === "clips" ? "clip" : "part"} ${i + 1}${part_name(p)}: ${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}, ${p.clips.length} shots` +
        (p.motionGraphics ? `, ${p.quotes.length} quotes, ${p.stickers.length} stickers` : ""),
    );
  });
  return { slug, layout, polish: !!config.polish, style: ["native", "raw"].includes(config.style) ? config.style : "produced", brandPosition: config.brandPosition === "under-captions" ? "under-captions" : "top", host: config.host, format: config.format === "clips" ? "clips" : "parts", title: config.title, guest: config.guest, srcWidth: W, srcHeight: H, parts };
};

const slugs = fs.readdirSync(path.join(root, "interviews")).filter((d) => fs.existsSync(path.join(root, "interviews", d, "faces.json")));
const all = slugs.map(buildInterview);
fs.writeFileSync(
  path.join(root, "src", "interviews.generated.ts"),
  `// Generated by scripts/build.mjs — do not edit by hand.\nimport type { Interview } from "./types";\nexport const INTERVIEWS: Interview[] = ${JSON.stringify(all)};\n`,
);
