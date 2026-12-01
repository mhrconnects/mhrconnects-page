import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Clip } from "./types";


// Scale the source so its height fills the 1920px-tall frame, then slide it
// horizontally so the active speaker sits in the middle of the 1080px window.
const Shot: React.FC<{ clip: Clip; src: string; srcWidth: number; srcHeight: number }> = ({ clip, src, srcWidth, srcHeight }) => {
  const scale = Math.max(1920 / srcHeight, 1080 / srcWidth);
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
          src={src}
          trimBefore={clip.trimBefore}
          style={{
            position: "absolute",
            width: srcWidth * scale,
            height: srcHeight * scale,
            left: 540 - clip.cropX * scale,
            top: 0,
            maxWidth: "none",
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const SpeakerShots: React.FC<{ clips: Clip[]; slug: string; srcWidth: number; srcHeight: number }> = ({
  clips,
  slug,
  srcWidth,
  srcHeight,
}) => {
  const src = staticFile(`interviews/${slug}.mp4`);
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
          <Shot clip={clip} src={src} srcWidth={srcWidth} srcHeight={srcHeight} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
