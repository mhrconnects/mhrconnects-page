import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CLIPS, TOTAL_FRAMES, type Speaker } from "./edit-data";
import { bodyFont, COLORS, headlineFont } from "./fonts";

const ease = Easing.bezier(0.16, 1, 0.3, 1);

// Opening hook: shown over the first question so viewers know why to stay.
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [3.6 * fps, 4.1 * fps], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 190 }}>
      <Interactive.Div
        name="Hook line 1"
        style={{
          fontFamily: headlineFont,
          fontSize: 118,
          lineHeight: 1,
          color: "white",
          textTransform: "uppercase",
          textAlign: "center",
          textShadow: "0 10px 40px rgba(0,0,0,0.7)",
          opacity: out,
          translate: interpolate(frame, [0, 0.5 * fps], ["0px -60px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
        }}
      >
        Bullied as a kid.
      </Interactive.Div>
      <Interactive.Div
        name="Hook line 2"
        style={{
          marginTop: 18,
          fontFamily: headlineFont,
          fontSize: 118,
          lineHeight: 1,
          color: COLORS.James,
          textTransform: "uppercase",
          textAlign: "center",
          textShadow: "0 10px 40px rgba(0,0,0,0.7)",
          opacity: Math.min(
            out,
            interpolate(frame, [0.6 * fps, 1.0 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          ),
          scale: interpolate(frame, [0.6 * fps, 1.1 * fps], [1.4, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
            output: "perceptual-scale",
          }),
        }}
      >
        Now he fights.
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const NameTag: React.FC<{ name: string; role: string; speaker: Speaker }> = ({ name, role, speaker }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ top: 1080, left: 80 }}>
      <Interactive.Div
        name={`Name tag ${name}`}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "16px 30px",
          borderRadius: 999,
          backgroundColor: "rgba(0,0,0,0.72)",
          borderLeft: `10px solid ${COLORS[speaker]}`,
          width: "fit-content",
          fontFamily: bodyFont,
          color: "white",
          opacity: interpolate(frame, [0, 8, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0, 0.4 * fps], ["-40px 0px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
        }}
      >
        <span style={{ fontWeight: 900, fontSize: 52, textTransform: "uppercase" }}>{name}</span>
        <span style={{ fontWeight: 700, fontSize: 40, opacity: 0.8 }}>{role}</span>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Name tag the first time each person is on screen.
export const NameTags: React.FC = () => {
  const { fps } = useVideoConfig();
  const firstJames = CLIPS.find((c) => c.speaker === "James")!;
  return (
    <>
      <Sequence name="Tag: James" from={firstJames.from + Math.round(1.6 * fps)} durationInFrames={Math.round(3 * fps)}>
        <NameTag name="James" role="Boxer" speaker="James" />
      </Sequence>
    </>
  );
};

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          height: 12,
          width: `${(frame / TOTAL_FRAMES) * 100}%`,
          backgroundColor: COLORS.James,
        }}
      />
    </AbsoluteFill>
  );
};

export const Brand: React.FC = () => {
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 100 }}>
      <Interactive.Div
        name="Brand"
        style={{
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 40,
          letterSpacing: 6,
          color: "white",
          padding: "10px 26px",
          borderRadius: 999,
          backgroundColor: "rgba(0,0,0,0.55)",
        }}
      >
        MHRCONNECTS
      </Interactive.Div>
    </AbsoluteFill>
  );
};
