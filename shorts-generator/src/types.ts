import type { SceneName } from "./stick/scenes";

export type Voice = { src: string; duration: number };

export type Line = {
  /** The sentence shown on screen. Wrap a word in *asterisks* to highlight it. */
  text: string;
  /** Optional: seconds this line stays on screen (ignored when it has a voice). */
  seconds?: number;
  /** Filled in by voice.py. */
  voice?: Voice;
  /** Stick-figure scene: walk, run, climb, push, lift, fall, rise, summit. "none" hides it. */
  scene?: SceneName | "none";
};

export type ShortProps = {
  /** Small label at the top, e.g. your channel name. */
  channel: string;
  lines: Line[];
  /** Colour theme for the animated background and highlights. */
  theme: "sunrise" | "ocean" | "ember" | "forest" | "midnight";
  /** Optional file in public/music, e.g. "music/track.mp3". */
  music?: string;
  /** Optional image or .mp4 in public/backgrounds, e.g. "backgrounds/mountain.mp4". */
  background?: string;
  /** Closing call to action. */
  cta?: string;
  /** Filled in by voice.py. */
  ctaVoice?: Voice;
  /** Kokoro voice used by voice.py, e.g. am_michael, am_onyx, bm_george, af_heart. */
  voice?: string;
  /** Speaking speed for voice.py (1 = normal). */
  speed?: number;
  /** Animated stick figure acting out each line. Default true. */
  stickman?: boolean;
  /** Whoosh and impact sound effects. Default true. */
  sfx?: boolean;
};

export const THEMES: Record<
  ShortProps["theme"],
  { from: string; via: string; to: string; accent: string; hue: number }
> = {
  sunrise: { from: "#1a0b2e", via: "#7a1f4b", to: "#f2994a", accent: "#ffd166", hue: 0 },
  ocean: { from: "#020c1b", via: "#0b3d6b", to: "#1fa2a6", accent: "#7ef9ff", hue: 180 },
  ember: { from: "#0d0d0d", via: "#4a0e0e", to: "#c0392b", accent: "#ff9f1c", hue: 330 },
  forest: { from: "#04130b", via: "#14452f", to: "#5a8f29", accent: "#d4f77c", hue: 70 },
  midnight: { from: "#000000", via: "#16161f", to: "#2c2c3e", accent: "#f5c542", hue: 20 },
};
