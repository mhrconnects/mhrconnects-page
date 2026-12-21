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

export const Background: React.FC<{
  theme: ShortProps["theme"];
  src?: string;
}> = ({ theme, src }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const t = THEMES[theme];
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.15]);
  const angle = interpolate(frame, [0, durationInFrames], [160, 220]);

  return (
    <AbsoluteFill style={{ backgroundColor: t.from }}>
      {src ? (
        <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
          {src.endsWith(".mp4") || src.endsWith(".webm") ? (
            <OffthreadVideo
              src={staticFile(src)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <Img
              src={staticFile(src)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            background: `linear-gradient(${angle}deg, ${t.from} 0%, ${t.via} 55%, ${t.to} 100%)`,
          }}
        />
      )}

      {/* Drifting light particles */}
      {new Array(40).fill(0).map((_, i) => {
        const x = random(`x${i}`) * width;
        const speed = 0.4 + random(`s${i}`) * 1.2;
        const size = 3 + random(`r${i}`) * 7;
        const y =
          (((random(`y${i}`) * height - frame * speed) % height) + height) %
          height;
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
              opacity: 0.15 + random(`o${i}`) * 0.35,
              filter: "blur(1px)",
            }}
          />
        );
      })}

      {/* Darken for text contrast */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.5) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
