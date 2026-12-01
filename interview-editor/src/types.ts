export type Speaker = "host" | "guest";
export type Clip = { punch: boolean; from: number; durationInFrames: number; trimBefore: number; speaker: Speaker; cropX: number };
export type Word = { text: string; startMs: number; endMs: number; timestampMs: number; confidence: null; speaker: Speaker; pageBreakAfter: boolean };
export type Quote = { startMs: number; endMs: number; lines: string[]; speaker: Speaker };
export type Sticker = { startMs: number; text: string };
export type Part = {
  totalFrames: number;
  hook: [string, string];
  motionGraphics: boolean;
  clips: Clip[];
  words: Word[];
  quotes: Quote[];
  stickers: Sticker[];
};
export type Interview = {
  slug: string;
  title: string;
  host: string;
  guest: { name: string; role: string };
  srcWidth: number;
  srcHeight: number;
  parts: Part[];
};
export const FPS = 30;
