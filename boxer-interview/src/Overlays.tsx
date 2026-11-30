import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { type Clip, type Speaker } from "./edit-data";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";

// Box covering the safe zone width; children are centred inside it.
const safeBox = (top: number): React.CSSProperties => ({ top, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" });

const ease = Easing.bezier(0.16, 1, 0.3, 1);

// Opening hook: shown over the first question so viewers know why to stay.
export const Hook: React.FC<{ line1: string; line2: string }> = ({ line1, line2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [3.6 * fps, 4.1 * fps], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 20)}>
      <Interactive.Div
        name="Hook line 1"
        style={{
          fontFamily: headlineFont,
          fontSize: 96,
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
        {line1}
      </Interactive.Div>
      <Interactive.Div
        name="Hook line 2"
        style={{
          marginTop: 18,
          fontFamily: headlineFont,
          fontSize: 96,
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
        {line2}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const NameTag: React.FC<{ name: string; role: string; speaker: Speaker }> = ({ name, role, speaker }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ top: 930, left: SAFE.left }}>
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
export const NameTags: React.FC<{ clips: Clip[] }> = ({ clips }) => {
  const { fps } = useVideoConfig();
  const firstJames = clips.find((c) => c.speaker === "James")!;
  return (
    <>
      <Sequence name="Tag: James" from={firstJames.from + Math.round(1.6 * fps)} durationInFrames={Math.round(3 * fps)}>
        <NameTag name="James" role="Boxer" speaker="James" />
      </Sequence>
    </>
  );
};

export const Brand: React.FC<{ label: string }> = ({ label }) => {
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 10)}>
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
        MHRCONNECTS · {label}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// "Part 2" teaser over the last seconds of Part 1.
export const NextPart: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 110)}>
      <Interactive.Div
        name="Next part"
        style={{
          fontFamily: headlineFont,
          fontSize: 100,
          color: COLORS.James,
          textTransform: "uppercase",
          textShadow: "0 10px 40px rgba(0,0,0,0.7)",
          opacity: interpolate(frame, [0, 0.3 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [0, 0.5 * fps], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
            output: "perceptual-scale",
          }),
        }}
      >
        {text}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Preview-only guide showing the safe zone (off in renders).
export const SafeZoneGuide: React.FC = () => (
  <AbsoluteFill>
    <div
      style={{
        position: "absolute",
        top: SAFE.top,
        left: SAFE.left,
        width: SAFE_WIDTH,
        height: SAFE.bottom - SAFE.top,
        border: "6px dashed #ff3b3b",
      }}
    />
  </AbsoluteFill>
);
