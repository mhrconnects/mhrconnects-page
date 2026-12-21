import type { Line } from "./types";

export const FPS = 30;
export const INTRO_FRAMES = 0;
export const OUTRO_SECONDS = 2.5;

/** Reading speed: ~2.8 words per second, plus a pause, never under 1.6s. */
export const lineFrames = (line: Line) => {
  if (line.seconds) return Math.round(line.seconds * FPS);
  const words = line.text.split(/\s+/).filter(Boolean).length;
  return Math.round(Math.max(1.6, words / 2.8 + 0.8) * FPS);
};

export const totalFrames = (lines: Line[], hasCta: boolean) =>
  lines.reduce((sum, l) => sum + lineFrames(l), 0) +
  (hasCta ? Math.round(OUTRO_SECONDS * FPS) : 0);
