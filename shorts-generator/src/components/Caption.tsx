import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { display } from "../fonts";
import { wordStarts } from "../timing";
import type { Voice } from "../types";

const isHighlight = (w: string) => /^\*.*\*[.,!?']*$/.test(w);

/**
 * Caption for one line. The whole line is readable at once (no words waiting
 * faintly), the word being spoken lights up, *highlighted* words stay in the
 * accent colour. Nothing is scaled, so words can never overlap.
 */
export const Caption: React.FC<{
  text: string;
  accent: string;
  frames: number;
  voice?: Voice;
  size?: number;
  /** Show fully on frame 0 (first line of the video: a sharp first frame). */
  instant?: boolean;
}> = ({ text, accent, frames, voice, size = 120, instant }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const starts = wordStarts(words, frames, voice);

  const enter = instant ? 1 : interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const exit = interpolate(frame, [frames - 5, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Small kick when the first highlighted word is spoken
  const hitStart = starts.find((_, i) => isHighlight(words[i]));
  const since = hitStart === undefined ? -1 : frame - hitStart;
  const kick = since >= 0 && since < 10 ? Math.exp(-since / 3) * 5 : 0;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 80px",
        opacity: enter * exit,
        transform: `translate(${Math.sin(frame * 2.7) * kick}px, ${(1 - enter) * 24 + Math.cos(frame * 3.1) * kick}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: size * 0.26,
          rowGap: size * 0.06,
          fontFamily: display,
          fontSize: size,
          lineHeight: 1.08,
          textAlign: "center",
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {words.map((raw, i) => {
          const highlight = isHighlight(raw);
          const word = raw.replace(/\*/g, "");
          const local = frame - starts[i];
          const spoken = local >= 0;
          const active = local >= 0 && (i === words.length - 1 || frame < starts[i + 1]);
          const pop = active ? interpolate(local, [0, 4, 10], [0, 1, 0.6], { extrapolateRight: "clamp" }) : 0;
          const bar = interpolate(local, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const color = highlight ? accent : active ? "#fff4d6" : "#ffffff";
          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                color,
                opacity: spoken ? 1 : 0.92,
                transform: `translateY(${-pop * 6}px)`,
                textShadow: [
                  "0 6px 26px rgba(0,0,0,0.75)",
                  highlight || active ? `0 0 ${18 + pop * 22}px ${highlight ? accent : "rgba(255,230,180,0.8)"}` : "",
                ].filter(Boolean).join(", "),
                ...(highlight ? { fontSize: "1.1em", lineHeight: 1 } : {}),
              }}
            >
              {highlight ? (
                <span
                  style={{
                    position: "absolute",
                    left: -8,
                    right: -8,
                    bottom: "8%",
                    height: "30%",
                    background: accent,
                    opacity: 0.3,
                    transform: `scaleX(${bar}) skewX(-12deg)`,
                    transformOrigin: "left center",
                    borderRadius: 6,
                    zIndex: -1,
                  }}
                />
              ) : null}
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

