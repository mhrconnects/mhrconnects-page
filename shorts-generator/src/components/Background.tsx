import { noise2D } from "@remotion/noise";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { THEMES, type ShortProps } from "../types";

const media = { width: "100%", height: "100%", objectFit: "cover" } as const;

export const Background: React.FC<{ theme: ShortProps["theme"]; src?: string }> = ({
  theme,
  src,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const t = THEMES[theme];
  const zoom = interpolate(frame, [0, durationInFrames], [1.05, 1.2]);
  const pan = interpolate(frame, [0, durationInFrames], [-20, 20]);
  const angle = interpolate(frame, [0, durationInFrames], [160, 230]);

  const orbs = [t.to, t.via, t.accent];

  return (
    <AbsoluteFill style={{ backgroundColor: t.from, overflow: "hidden" }}>
      {src ? (
        <AbsoluteFill style={{ transform: `scale(${zoom}) translateX(${pan}px)` }}>
          {/\.(mp4|webm|mov)$/i.test(src) ? (
            <OffthreadVideo src={staticFile(src)} muted style={media} />
          ) : (
            <Img src={staticFile(src)} style={media} />
          )}
          {/* Colour grade toward the theme */}
          <AbsoluteFill
            style={{
              background: `linear-gradient(180deg, ${t.from}cc 0%, ${t.via}55 50%, ${t.from}dd 100%)`,
              mixBlendMode: "multiply",
            }}
          />
        </AbsoluteFill>
      ) : (
        <>
          <AbsoluteFill
            style={{
              background: `linear-gradient(${angle}deg, ${t.from} 0%, ${t.via} 55%, ${t.to} 100%)`,
            }}
          />
          {/* Slow, drifting glow orbs */}
          {orbs.map((c, i) => {
            const x = width * (0.5 + 0.45 * noise2D(`ox${i}`, frame / 260, i));
            const y = height * (0.5 + 0.4 * noise2D(`oy${i}`, i, frame / 300));
            const size = width * (0.9 + 0.25 * i);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  height: size,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${c} 0%, transparent 65%)`,
                  opacity: i === 2 ? 0.22 : 0.5,
                  mixBlendMode: "screen",
                }}
              />
            );
          })}
        </>
      )}

      {/* Rising dust particles with soft bokeh */}
      {new Array(45).fill(0).map((_, i) => {
        const speed = 0.5 + random(`s${i}`) * 1.6;
        const size = 3 + random(`r${i}`) ** 3 * 22;
        const x =
          random(`x${i}`) * width + Math.sin(frame / (40 + i) + i) * 18;
        const y =
          (((random(`y${i}`) * height - frame * speed) % height) + height) % height;
        const twinkle = 0.5 + 0.5 * Math.sin(frame / 12 + i * 3);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: t.accent,
              opacity: (0.12 + random(`o${i}`) * 0.4) * (0.6 + 0.4 * twinkle),
              filter: `blur(${size > 12 ? 4 : 1}px)`,
              boxShadow: `0 0 ${size * 2}px ${t.accent}`,
            }}
          />
        );
      })}

      {/* Vignette for text contrast */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.75) 100%)",
        }}
      />

      {/* Film grain */}
      <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: "overlay" }}>
        <svg width={width} height={height}>
          <filter id="grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="2"
              seed={frame % 10}
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
