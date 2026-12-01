import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { SRC_H, SRC_W, type Clip } from "./edit-data";

// Scale the 1920x1080 source so its height fills the 1920px-tall frame,
// then slide it horizontally so the active speaker sits in the 1080px window.
const SCALE = 1920 / SRC_H;

// Crop keyframes are spaced 0.5s apart from the start of the shot.
const cropAt = (clip: Clip, frame: number) =>
  clip.cropKeys.length === 1
    ? clip.cropKeys[0]
    : interpolate(
        frame,
        clip.cropKeys.map((_, i) => i * 15),
        clip.cropKeys,
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) },
      );

const Shot: React.FC<{ clip: Clip }> = ({ clip }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "black" }}>
      <AbsoluteFill
        style={{
          // Slow push-in through each shot keeps the frame alive.
          // Slow push-in through the shot, plus a quick punch-in on the cut.
          scale:
            interpolate(frame, [0, clip.durationInFrames], [1.0, 1.05], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            (clip.punch
              ? interpolate(frame, [0, 7], [1.08, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                })
              : 1),
          transformOrigin: "50% 35%",
        }}
      >
        <Video
          src={staticFile("raw.mp4")}
          trimBefore={clip.trimBefore}
          style={{
            position: "absolute",
            width: SRC_W * SCALE,
            height: SRC_H * SCALE,
            left: 540 - cropAt(clip, frame) * SCALE,
            top: 0,
            maxWidth: "none",
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const SpeakerShots: React.FC<{ clips: Clip[] }> = ({ clips }) => {
  return (
    <AbsoluteFill>
      {clips.map((clip, i) => (
        <Sequence
          key={i}
          name={`${clip.speaker} @ ${(clip.trimBefore / 30).toFixed(1)}s`}
          from={clip.from}
          durationInFrames={clip.durationInFrames}
          premountFor={30}
        >
          <Shot clip={clip} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
