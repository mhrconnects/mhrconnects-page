import { Audio, Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { GOLD, LogoHit } from "./Intro";
import { bodyFont, headlineFont } from "./fonts";
import { INTRO_STYLES } from "./introStyles.generated";

// Sound-on intro variants: real interview moments (with their audio) then the logo hit.
export type IntroClip = {
  src: string; // public/intro/<style>/<file>.mp4 (has audio)
  frames: number;
  caption: string; // must match the audio exactly
  highlight?: string; // word(s) to colour gold
};
export type IntroStyle = {
  id: string;
  look: "bw" | "warm" | "natural";
  motion: "push" | "punch" | "still";
  captionColor: string;
  stamp?: string; // big word over the last clip
  sfx: string; // public/intro/<file>.wav
  clips: IntroClip[];
};

export const LOGO_FRAMES = 66;
export const styleFrames = (s: IntroStyle) => s.clips.reduce((a, c) => a + c.frames, 0) + LOGO_FRAMES;

const FILTERS = {
  bw: "grayscale(1) contrast(1.35) brightness(0.8)",
  warm: "contrast(1.2) saturate(0.85) sepia(0.18) brightness(0.88)",
  natural: "contrast(1.12) saturate(1.1) brightness(0.95)",
};

const ClipView: React.FC<{ clip: IntroClip; style: IntroStyle }> = ({ clip, style }) => {
  const f = useCurrentFrame();
  let scale = 1;
  if (style.motion === "push") scale = interpolate(f, [0, clip.frames], [1.0, 1.08]);
  if (style.motion === "punch") {
    const mid = Math.floor(clip.frames * 0.55);
    scale = f < mid ? 1.02 : interpolate(f, [mid, mid + 3], [1.02, 1.22], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
  }
  const flash = interpolate(f, [0, 2], [style.look === "bw" ? 0.25 : 0.15, 0], { extrapolateRight: "clamp" });
  const capIn = interpolate(f, [0, 3], [0, 1], { extrapolateRight: "clamp" });

  const words = clip.caption.split(" ");
  const hl = (clip.highlight ?? "").toLowerCase().split(" ").filter(Boolean);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <Video src={staticFile(`intro/${style.id}/${clip.src}.mp4`)} style={{ width: 1920, height: 1080, filter: FILTERS[style.look] }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.7) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 32%)" }} />
      <AbsoluteFill style={{ backgroundColor: "white", opacity: flash }} />
      <div
        style={{
          position: "absolute",
          bottom: 95,
          width: "100%",
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 800,
          fontSize: 62,
          color: style.captionColor,
          opacity: capIn,
          textShadow: "0 4px 18px rgba(0,0,0,0.9)",
          padding: "0 160px",
          lineHeight: 1.15,
        }}
      >
        {words.map((w, i) => (
          <span key={i} style={{ color: hl.includes(w.toLowerCase().replace(/[^a-z0-9*']/g, "")) ? GOLD : undefined }}>
            {w}{" "}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Stamp: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 5], [1.6, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = interpolate(f, [0, 3], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ fontFamily: headlineFont, fontSize: 220, color: GOLD, letterSpacing: 16, transform: `scale(${s}) rotate(-4deg)`, opacity: o, textShadow: "0 10px 40px rgba(0,0,0,0.9)" }}>
        {text}
      </div>
    </AbsoluteFill>
  );
};

export const IntroStyleVideo: React.FC<{ styleId: string }> = ({ styleId }) => {
  const style = INTRO_STYLES.find((s) => s.id === styleId)!;
  let at = 0;
  const seqs = style.clips.map((c, i) => {
    const from = at;
    at += c.frames;
    return (
      <Sequence key={i} from={from} durationInFrames={c.frames} premountFor={30}>
        <ClipView clip={c} style={style} />
      </Sequence>
    );
  });
  const last = style.clips[style.clips.length - 1];
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {seqs}
      {style.stamp ? (
        <Sequence from={at - Math.min(24, last.frames)} durationInFrames={Math.min(24, last.frames)}>
          <Stamp text={style.stamp} />
        </Sequence>
      ) : null}
      <Sequence from={at} durationInFrames={LOGO_FRAMES}>
        <LogoHit />
      </Sequence>
      <Audio src={staticFile(`intro/${style.sfx}`)} volume={0.6} />
    </AbsoluteFill>
  );
};
