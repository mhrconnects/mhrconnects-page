import { useWindowedAudioData, visualizeAudio } from "@remotion/media-utils";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/** A soft glow and audiogram bars that breathe with the narrator's voice. */
export const VoiceGlow: React.FC<{ src: string; accent: string; bars?: boolean }> = ({ src, accent, bars: showBars = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src: staticFile(src),
    frame,
    fps,
    windowInSeconds: 10,
  });
  if (!audioData) return null;

  const bins = visualizeAudio({
    fps,
    frame,
    audioData,
    numberOfSamples: 32,
    optimizeFor: "speed",
    dataOffsetInSeconds,
  });
  const level = Math.min(1, (bins.slice(0, 8).reduce((a, b) => a + b, 0) / 8) * 4);
  const bars = bins.slice(1, 15);
  const mirrored = [...bars].reverse().concat(bars);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 22% at 50% ${showBars ? 50 : 28}%, ${accent} 0%, transparent 70%)`,
          opacity: 0.08 + level * 0.25,
          mixBlendMode: "screen",
        }}
      />
      {showBars ? <div
        style={{
          position: "absolute",
          bottom: 330,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 8,
          height: 90,
        }}
      >
        {mirrored.map((v, i) => (
          <div
            key={i}
            style={{
              width: 8,
              height: 8 + Math.min(1, Math.sqrt(v) * 2.2) * 82,
              borderRadius: 4,
              background: accent,
              opacity: 0.75,
              boxShadow: `0 0 12px ${accent}`,
            }}
          />
        ))}
      </div> : null}
    </AbsoluteFill>
  );
};
