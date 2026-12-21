import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { display } from "../fonts";
import { wordStarts } from "../timing";
import type { Voice } from "../types";

const isHighlight = (w: string) => /^\*.*\*[.,!?']*$/.test(w);

/** Kinetic caption: words land as they are spoken; *words* glow in the accent. */
export const Caption: React.FC<{
  text: string;
  accent: string;
  frames: number;
  voice?: Voice;
  size?: number;
}> = ({ text, accent, frames, voice, size = 120 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const starts = wordStarts(words, frames, voice);

  // Scene camera: punch in, slow push, blur-zoom out
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 120 } });
  const push = interpolate(frame, [0, frames], [0, 0.05]);
  const exitP = interpolate(frame, [frames - 7, frames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = 1.08 - 0.08 * enter + push + exitP * 0.15;

  // Shake when a highlighted word lands
  const hitStart = starts.find((_, i) => isHighlight(words[i]));
  const since = hitStart === undefined ? -1 : frame - hitStart;
  const shake = since >= 0 && since < 12 ? Math.exp(-since / 3) * 9 : 0;
  const sx = Math.sin(frame * 2.7) * shake;
  const sy = Math.cos(frame * 3.3) * shake;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 90px",
        opacity: 1 - exitP,
        filter: `blur(${exitP * 14}px)`,
        transform: `translate(${sx}px, ${sy}px) scale(${scale})`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: `${size * 0.08}px ${size * 0.24}px`,
          fontFamily: display,
          fontSize: size,
          lineHeight: 1.05,
          textAlign: "center",
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {words.map((raw, i) => {
          const highlight = isHighlight(raw);
          const word = raw.replace(/\*/g, "");
          const local = frame - starts[i];
          const p = spring({
            frame: local,
            fps,
            config: { damping: 12, stiffness: 200, mass: 0.6 },
          });
          const spoken = local >= 0;
          const bar = spring({ frame: local - 3, fps, config: { damping: 18 } });
          const active =
            local >= 0 && (i === words.length - 1 || frame < starts[i + 1]);
          const glow = highlight ? 0.6 + 0.4 * Math.sin(frame / 5) : 0;

          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                fontSize: highlight ? "1.12em" : undefined,
                color: highlight && spoken ? accent : "#ffffff",
                opacity: spoken ? 0.22 + 0.78 * Math.min(1, p * 1.4) : 0.22,
                filter: spoken ? `blur(${(1 - Math.min(1, p)) * 8}px)` : "none",
                transform: spoken
                  ? `translateY(${(1 - p) * -30}px) scale(${
                      (1.35 - 0.35 * p) * (active ? 1.05 : 1)
                    }) rotate(${(1 - p) * (i % 2 ? 4 : -4)}deg)`
                  : "none",
                textShadow: highlight && spoken
                  ? `0 0 ${30 * glow}px ${accent}, 0 8px 30px rgba(0,0,0,0.6)`
                  : "0 8px 30px rgba(0,0,0,0.6)",
              }}
            >
              {highlight && spoken ? (
                <span
                  style={{
                    position: "absolute",
                    left: -12,
                    right: -12,
                    top: "52%",
                    height: "42%",
                    background: accent,
                    opacity: 0.28,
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
