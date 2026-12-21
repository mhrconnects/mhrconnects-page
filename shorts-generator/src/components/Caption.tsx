import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/** Shows one line, revealing words one by one. *word* = highlighted. */
export const Caption: React.FC<{ text: string; accent: string; frames: number }> = ({
  text,
  accent,
  frames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const revealFrames = Math.min(frames * 0.6, words.length * (fps / 2.8));
  const perWord = revealFrames / words.length;
  const exit = interpolate(frame, [frames - 8, frames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 90px",
        opacity: exit,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "10px 26px",
          fontFamily: "'Montserrat', 'Arial Black', 'Helvetica Neue', sans-serif",
          fontWeight: 900,
          fontSize: 96,
          lineHeight: 1.1,
          textAlign: "center",
          textTransform: "uppercase",
        }}
      >
        {words.map((raw, i) => {
          const highlight = /^\*.*\*[.,!?]*$/.test(raw);
          const word = raw.replace(/\*/g, "");
          const p = spring({
            frame: frame - i * perWord,
            fps,
            config: { damping: 14, stiffness: 180 },
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: highlight ? accent : "#ffffff",
                opacity: p,
                transform: `translateY(${(1 - p) * 40}px) scale(${
                  highlight ? 1 + p * 0.08 : 1
                })`,
                textShadow: "0 6px 24px rgba(0,0,0,0.65)",
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
