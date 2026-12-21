import type { Line, Voice } from "./types";

export const FPS = 30;
/** Frames before the voice starts in each line (the line animates in). */
export const LEAD = 6;
/** Breathing room after the voice ends. */
export const TAIL = 12;
export const CTA_MIN_SECONDS = 2.8;

/** Reading speed fallback: ~2.8 words per second, never under 1.6s. */
export const lineFrames = (line: Line) => {
  if (line.voice) return LEAD + Math.ceil(line.voice.duration * FPS) + TAIL;
  if (line.seconds) return Math.round(line.seconds * FPS);
  const words = line.text.split(/\s+/).filter(Boolean).length;
  return Math.round(Math.max(1.6, words / 2.8 + 0.8) * FPS);
};

export const ctaFrames = (voice?: Voice) =>
  Math.max(
    Math.round(CTA_MIN_SECONDS * FPS),
    voice ? LEAD + Math.ceil(voice.duration * FPS) + 30 : 0,
  );

export const totalFrames = (lines: Line[], cta?: string, ctaVoice?: Voice) =>
  lines.reduce((sum, l) => sum + lineFrames(l), 0) + (cta ? ctaFrames(ctaVoice) : 0);

/**
 * When each word is spoken (frame offset inside its line). Without word-level
 * timestamps from the TTS, words are spread over the voice by syllable-ish
 * weight, with extra time after punctuation. Accurate enough to feel synced.
 */
export const wordStarts = (words: string[], frames: number, voice?: Voice) => {
  const span = voice
    ? voice.duration * FPS
    : Math.min(frames * 0.6, words.length * (FPS / 2.8));
  const start = voice ? LEAD : 0;
  const weight = (w: string) =>
    0.6 + w.replace(/[^a-z0-9]/gi, "").length * 0.18 + (/[.,!?]$/.test(w) ? 0.9 : 0);
  const weights = words.map(weight);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map((w) => {
    const s = start + (acc / total) * span;
    acc += w;
    return s;
  });
};
