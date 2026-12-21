export type Line = {
  /** The sentence shown on screen. Wrap a word in *asterisks* to highlight it. */
  text: string;
  /** Optional: seconds this line stays on screen. Defaults to reading speed. */
  seconds?: number;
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
};

export const THEMES: Record<
  ShortProps["theme"],
  { from: string; via: string; to: string; accent: string }
> = {
  sunrise: { from: "#1a0b2e", via: "#7a1f4b", to: "#f2994a", accent: "#ffd166" },
  ocean: { from: "#020c1b", via: "#0b3d6b", to: "#1fa2a6", accent: "#7ef9ff" },
  ember: { from: "#0d0d0d", via: "#4a0e0e", to: "#c0392b", accent: "#ff9f1c" },
  forest: { from: "#04130b", via: "#14452f", to: "#5a8f29", accent: "#d4f77c" },
  midnight: { from: "#000000", via: "#16161f", to: "#2c2c3e", accent: "#f5c542" },
};
