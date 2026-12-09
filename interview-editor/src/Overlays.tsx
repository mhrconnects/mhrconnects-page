import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { type Speaker } from "./types";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";

// Box covering the safe zone width; children are centred inside it.
const safeBox = (top: number): React.CSSProperties => ({ top, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" });

const ease = Easing.bezier(0.16, 1, 0.3, 1);

// Opening hook: shown over the first question so viewers know why to stay.
// Line 1 slams in word by word; line 2 lands on a highlighter bar.
const AnimatedHook: React.FC<{ line1: string; line2: string }> = ({ line1, line2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [3.6 * fps, 4.1 * fps], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const words1 = line1.split(" ");
  const line2Start = words1.length * 4 + 4;
  const slam = (start: number) => ({
    opacity: interpolate(frame, [start, start + 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    scale: interpolate(frame, [start, start + 6], [1.8, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: ease,
      output: "perceptual-scale",
    }),
  });
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 20)}>
      <Interactive.Div
        name="Hook"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          opacity: out,
          rotate: "-2deg",
          fontFamily: headlineFont,
          textTransform: "uppercase",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ display: "flex", gap: 20, fontSize: 92 }}>
          {words1.map((w, i) => (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: "white",
                WebkitTextStroke: "10px black",
                paintOrder: "stroke fill",
                textShadow: "0 10px 40px rgba(0,0,0,0.7)",
                ...slam(i * 4),
              }}
            >
              {w}
            </span>
          ))}
        </div>
        <div style={{ position: "relative", padding: "8px 24px 2px", fontSize: 96, color: "#111" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: COLORS.guest,
              borderRadius: 14,
              transformOrigin: "0% 50%",
              boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
              scale: `${interpolate(frame, [line2Start, line2Start + 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: ease,
              })} 1`,
            }}
          />
          <span style={{ position: "relative", display: "inline-block", ...slam(line2Start + 3) }}>{line2}</span>
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Plain (original) hook, used when motion graphics are off.
const PlainHook: React.FC<{ line1: string; line2: string }> = ({ line1, line2 }) => {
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
          color: COLORS.guest,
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

export const Hook: React.FC<{ line1: string; line2: string; animated: boolean }> = ({ animated, ...props }) =>
  animated ? <AnimatedHook {...props} /> : <PlainHook {...props} />;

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
export const NameTags: React.FC<{ from: number | null; name: string; role: string }> = ({ from, name, role }) => {
  const { fps } = useVideoConfig();
  if (from == null) return null;
  return (
    <Sequence name={`Tag: ${name}`} from={from + Math.round(0.3 * fps)} durationInFrames={Math.round(3 * fps)}>
      <NameTag name={name} role={role} speaker="guest" />
    </Sequence>
  );
};

export const Brand: React.FC<{ label: string | null; host: string }> = ({ label, host }) => {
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
        {label ? `${host} · ${label}` : host}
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
          color: COLORS.guest,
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

// Cold open: "COMING UP" label over the teaser, then a white flash into the interview.
export const ComingUp: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 20)}>
      <Interactive.Div
        name="Coming up"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "14px 30px",
          borderRadius: 999,
          backgroundColor: "rgba(0,0,0,0.7)",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 44,
          letterSpacing: 5,
          color: "white",
          opacity: interpolate(frame, [0, 6, durationInFrames - 6, durationInFrames], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#FF3B30", opacity: frame % 30 < 18 ? 1 : 0.3 }} />
        COMING UP
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "white",
        opacity: interpolate(frame, [0, 6], [0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      }}
    />
  );
};

// Small MHRCONNECTS mark sitting under the captions (inside the safe zone).
export const BrandUnderCaptions: React.FC<{ host: string }> = ({ host }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={safeBox(1340)}>
      <Interactive.Div
        name="Brand under captions"
        style={{
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 30,
          letterSpacing: 6,
          color: "white",
          opacity: interpolate(frame, [0, 12], [0, 0.85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          textShadow: "0 2px 10px rgba(0,0,0,0.8)",
        }}
      >
        {host}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Episode label pill at the top (where the brand pill normally sits).
export const EpisodePill: React.FC<{ label: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  // Rough width: each character is ~0.62em plus letter spacing; keep the pill within ~800px.
  const spacing = label.length > 26 ? 3 : 6;
  const fontSize = Math.min(40, Math.floor((744 / label.length - spacing) / 0.62));
  return (
    <AbsoluteFill style={safeBox(SAFE.top + 10)}>
      <Interactive.Div
        name="Episode"
        style={{
          padding: "10px 28px",
          borderRadius: 999,
          backgroundColor: COLORS.guest,
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize,
          letterSpacing: spacing,
          color: "#111",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          opacity: interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        {label}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// YouTube Shorts end card: points down at the "Related video" link that YouTube shows above the title.
export const EndCard: React.FC<{ line1: string; line2: string }> = ({ line1, line2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const o = interpolate(frame, [0, 0.25 * fps], [0, 1], c);
  const bob = Math.sin((frame / fps) * Math.PI * 3) * 10;
  return (
    <AbsoluteFill style={{ top: 1265, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <Interactive.Div
        name="End card"
        style={{
          background: "linear-gradient(135deg, rgba(25,25,25,0.72), rgba(25,25,25,0.48))",
          backdropFilter: "blur(26px) saturate(1.5)",
          border: "2px solid rgba(255,255,255,0.45)",
          boxShadow: "0 30px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.6)",
          borderRadius: 32,
          padding: "22px 34px",
          opacity: o,
          translate: interpolate(frame, [0, 0.4 * fps], ["0px 40px", "0px 0px"], { ...c, easing: ease }),
        }}
      >
        <div style={{ fontFamily: headlineFont, fontSize: 60, lineHeight: 1, color: "white", textTransform: "uppercase" }}>
          {line1} <span style={{ display: "inline-block", color: COLORS.guest, translate: `0px ${bob}px` }}>↓</span>
        </div>
        <div style={{ marginTop: 10, fontFamily: bodyFont, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: COLORS.guest, textTransform: "uppercase" }}>{line2}</div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Question-style opener: the host's question as a frosted card at the top, held until the guest answers.
export const QuestionCard: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const o = interpolate(frame, [0, 6, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], c);
  return (
    <AbsoluteFill style={{ top: SAFE.top + 30, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <Interactive.Div
        name="Question card"
        style={{
          background: "linear-gradient(135deg, rgba(20,20,20,0.74), rgba(20,20,20,0.5))",
          backdropFilter: "blur(26px) saturate(1.5)",
          border: "2px solid rgba(255,255,255,0.45)",
          boxShadow: "0 30px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.6)",
          borderRadius: 34,
          padding: "26px 38px 30px",
          maxWidth: SAFE_WIDTH,
          opacity: o,
          translate: interpolate(frame, [0, 0.45 * fps], ["0px -40px", "0px 0px"], { ...c, easing: ease }),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
          <div style={{ fontFamily: bodyFont, fontWeight: 900, fontSize: 26, letterSpacing: 4, color: "#111", background: COLORS.host, borderRadius: 999, padding: "6px 18px" }}>QUESTION</div>
          {sub ? <div style={{ fontFamily: bodyFont, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>{sub}</div> : null}
        </div>
        <div style={{ fontFamily: headlineFont, fontSize: 70, lineHeight: 1.02, color: "white", textTransform: "uppercase" }}>{text}</div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Story title pinned at the top for the whole clip, so a muted scroller gets the story at a glance.
export const PinnedTitle: React.FC<{ line1: string; line2?: string }> = ({ line1, line2 }) => {
  const frame = useCurrentFrame();
  const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  return (
    <AbsoluteFill style={{ top: SAFE.top + 10, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <Interactive.Div
        name="Pinned title"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          padding: "18px 30px 20px",
          borderRadius: 26,
          background: "rgba(10,10,10,0.62)",
          backdropFilter: "blur(18px)",
          opacity: interpolate(frame, [0, 5], [0, 1], c),
          scale: interpolate(frame, [0, 8], [1.08, 1], { ...c, easing: ease }),
        }}
      >
        <div style={{ fontFamily: headlineFont, fontSize: 66, lineHeight: 1, color: "white", textTransform: "uppercase", textAlign: "center" }}>{line1}</div>
        {line2 ? <div style={{ fontFamily: bodyFont, fontWeight: 900, fontSize: 34, letterSpacing: 3, color: COLORS.guest, textTransform: "uppercase", textAlign: "center" }}>{line2}</div> : null}
      </Interactive.Div>
    </AbsoluteFill>
  );
};
