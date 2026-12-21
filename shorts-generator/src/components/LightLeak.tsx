import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Cinematic light-leak flash over a cut: warm blooms sweep across the frame,
 * peak at the cut, and fade. Pure CSS, so it renders on any machine.
 */
export const LightLeak: React.FC<{ seed: number; accent: string }> = ({ seed, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const p = frame / (durationInFrames - 1);
  const intensity = Math.sin(Math.PI * Math.min(1, Math.max(0, p))) ** 1.5;
  const dir = random(`d${seed}`) > 0.5 ? 1 : -1;
  const blooms = [
    { c: accent, r: 1.1, y: 0.3 },
    { c: "#ff7a3d", r: 0.8, y: 0.65 },
    { c: "#fff2d6", r: 0.5, y: 0.45 },
  ];
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      {blooms.map((b, i) => {
        const x = interpolate(p, [0, 1], dir > 0 ? [-0.3, 1.3] : [1.3, -0.3]) * width +
          (random(`x${seed}-${i}`) - 0.5) * 300;
        const size = width * b.r * (1.2 + intensity);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - size / 2,
              top: height * (b.y + (random(`y${seed}-${i}`) - 0.5) * 0.2) - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${b.c} 0%, transparent 62%)`,
              opacity: intensity * (i === 2 ? 0.7 : 0.85),
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: "#fff6e8", opacity: intensity * 0.18 }} />
    </AbsoluteFill>
  );
};
