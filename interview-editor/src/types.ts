export type Speaker = "host" | "guest";
export type Clip = {
  punch: boolean;
  from: number;
  durationInFrames: number;
  trimBefore: number;
  speaker: Speaker;
  cropX: number;
  // optional slow pan: cropX keyframes every 15 frames
  pan?: number[] | null;
  // zoom > 1: punch in on the speaker (portrait footage); cropY = their face height in the source
  zoom?: number;
  cropY?: number | null;
  // raw style: no push-in, no punch
  still?: boolean;
};
export type Word = { text: string; startMs: number; endMs: number; timestampMs: number; confidence: null; speaker: Speaker; pageBreakAfter: boolean; color?: "green" | "red"; hardBreak?: boolean };
export type Quote = { startMs: number; endMs: number; lines: string[]; speaker: Speaker };
export type Sticker = { startMs: number; text: string };
export type Beat = {
  startMs: number;
  endMs: number;
  type: "card" | "counter" | "gauge" | "strike";
  style?: "glass" | "pop";
  kicker?: string;
  text?: string;
  accent?: string;
  value?: number;
  suffix?: string;
  label?: string;
  left?: string;
  right?: string;
  from?: string;
  to?: string;
};
export type Part = {
  name: string | null;
  // small white labels at the top (native style), e.g. ["Part 2", "Ringside Real Talk"]
  labels: string[];
  // e.g. "Episode 2": shown in the top pill after the hook
  episodeLabel: string | null;
  nameTagFrom: number | null;
  // frames of cold-open teaser at the start (0 = none)
  teaserFrames: number;
  totalFrames: number;
  hook: [string, string];
  motionGraphics: boolean;
  clips: Clip[];
  words: Word[];
  quotes: Quote[];
  stickers: Sticker[];
  beats: Beat[];
  endCard?: [string, string] | null;
  pinTitle?: [string, string?] | null;
  hookStyle?: "text" | "question" | "none";
  questionFrames?: number;
  // raw (School of Hard Knocks) cut: hard cuts, plain captions
  raw?: boolean;
  // output seconds to bleep (applied to the audio after rendering)
  bleeps?: [number, number][];
};
export type Interview = {
  slug: string;
  // "speaker": crop follows whoever talks; "both": both people in frame, no quick cuts
  layout: "speaker" | "both";
  // "produced": hooks, badges, graphics. "native": the user's own TikTok look (small captions, no graphics)
  style: "produced" | "native" | "raw";
  // premium finish for the raw style: colour grade, vignette, refined captions and title
  polish: boolean;
  // "top": MHRCONNECTS pill at the top; "under-captions": small, under the captions
  brandPosition: "top" | "under-captions";
  // "parts": a numbered series (Part 1, Part 2…); "clips": standalone short clips
  format: "parts" | "clips";
  title: string;
  host: string;
  guest: { name: string; role: string };
  srcWidth: number;
  srcHeight: number;
  parts: Part[];
};
export const FPS = 30;

// Composition id for a part/clip, e.g. boxer-james-part1 or boxer-james-clips-clip3.
export const compositionId = (interview: Pick<Interview, "slug" | "format">, index: number) =>
  `${interview.slug}-${interview.format === "clips" ? "clip" : "part"}${index + 1}`;
