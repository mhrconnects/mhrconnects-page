import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Clip } from "./types";


// Scale the source so its height fills the 1920px-tall frame, then slide it
// horizontally so the active speaker sits in the middle of the 1080px window.
const Shot: React.FC<{ clip: Clip; src: string; srcWidth: number; srcHeight: number; still?: boolean; offsetY?: number }> = ({
  clip,
  src,
  srcWidth,
  srcHeight,
  still = false,
  offsetY = 0,
}) => {
  const zoom = clip.zoom ?? 1;
  const scale = Math.max(1920 / srcHeight, 1080 / srcWidth) * zoom;
  // Zoomed shots: put the speaker's face 40% down, between the hook and the captions.
  const top =
    zoom > 1 && clip.cropY != null ? Math.min(0, Math.max(1920 - srcHeight * scale, 1920 * 0.4 - clip.cropY * scale)) : 0;
  const frame = useCurrentFrame();
  const cropX = clip.pan?.length
    ? interpolate(frame, clip.pan.map((_, i) => i * 15), clip.pan, { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) })
    : clip.cropX;
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "black" }}>
      <AbsoluteFill
        style={{
          // Slow push-in through each shot keeps the frame alive.
          // Slow push-in through the shot, plus a quick punch-in on the cut.
          scale:
            interpolate(frame, [0, clip.durationInFrames], [1.0, still ? 1.0 : 1.05], {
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
            left: Math.min(0, Math.max(1080 - srcWidth * scale, 540 - cropX * scale)),
            top: top + offsetY,
            maxWidth: "none",
          }}
        />
      </AbsoluteFill>
      {offsetY ? <AbsoluteFill style={{ height: offsetY + 120, background: "linear-gradient(to bottom, #000 0%, #000 70%, rgba(0,0,0,0) 100%)" }} /> : null}
    </AbsoluteFill>
  );
};

// "both" layout: a wide window (as wide as the source is tall) around the two people,
// shown full-width in the middle of the vertical frame over a blurred copy of the shot.
const BOTH_TOP = 420;
const BothShot: React.FC<{ clip: Clip; src: string; srcWidth: number; srcHeight: number }> = ({ clip, src, srcWidth, srcHeight }) => {
  const win = Math.min(srcWidth, srcHeight);
  const f = 1080 / win;
  const cover = Math.max(1920 / srcHeight, 1080 / srcWidth);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Video
          src={src}
          trimBefore={clip.trimBefore}
          muted
          style={{
            position: "absolute",
            width: srcWidth * cover,
            height: srcHeight * cover,
            left: 540 - (srcWidth * cover) / 2,
            top: 0,
            maxWidth: "none",
            filter: "blur(40px) brightness(0.45)",
            scale: 1.1,
          }}
        />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: BOTH_TOP, left: 0, width: 1080, height: srcHeight * f, overflow: "hidden" }}>
        <Video
          src={src}
          trimBefore={clip.trimBefore}
          style={{
            position: "absolute",
            width: srcWidth * f,
            height: srcHeight * f,
            left: 540 - clip.cropX * f,
            top: 0,
            maxWidth: "none",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const SpeakerShots: React.FC<{
  clips: Clip[];
  slug: string;
  srcWidth: number;
  srcHeight: number;
  layout: "speaker" | "both";
  offsetY?: number;
}> = ({ clips, slug, srcWidth, srcHeight, layout, offsetY = 0 }) => {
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
          {layout === "both" && srcHeight > srcWidth ? (
            <Shot clip={clip} src={src} srcWidth={srcWidth} srcHeight={srcHeight} still />
          ) : layout === "both" ? (
            <BothShot clip={clip} src={src} srcWidth={srcWidth} srcHeight={srcHeight} />
          ) : (
            <Shot clip={clip} src={src} srcWidth={srcWidth} srcHeight={srcHeight} offsetY={offsetY} still={clip.still} />
          )}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
