import { Audio, Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GOLD, LogoHit } from "./Intro";
import { bodyFont, headlineFont } from "./fonts";
import { MONTAGES } from "./montages.generated";

// Premium montage: graded clips (with their real audio), word-synced captions, impact cuts,
// film grain, letterbox (16:9), stamp words, logo hit. Built by scripts/build-montages.py.
export type MWord = { t: string; s: number; e: number; c?: "gold" | "red" };
export type MGroup = { s: number; words: MWord[] };
export type MClip = { src: string; frames: number; groups: MGroup[]; stamp?: { text: string; color: string; at: number } };
export type MontageSpec = {
  id: string;
  width: number;
  height: number;
  letterbox: boolean;
  logoAt: number;
  frames: number;
  hasScore: boolean;
  clips: MClip[];
};

const RED = "#FF4D4D";
const BAR = Math.round((1080 - 1920 / 2.2) / 2); // 2.2:1 cinema bars on 16:9
const ease = Easing.out(Easing.cubic);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.16, pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 24} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

const Captions: React.FC<{ clip: MClip; vertical: boolean; letterbox: boolean }> = ({ clip, vertical, letterbox }) => {
  const f = useCurrentFrame();
  let gi = -1;
  clip.groups.forEach((g, i) => {
    if (f >= g.s - 1) gi = i;
  });
  if (gi < 0) return null;
  const g = clip.groups[gi];
  const size = vertical ? 74 : 54;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        ...(vertical ? { top: 1180 } : { bottom: letterbox ? 24 : 90 }),
        textAlign: "center",
        padding: vertical ? "0 90px" : "0 200px",
        fontFamily: bodyFont,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.12,
        color: "white",
        letterSpacing: -0.5,
      }}
    >
      {g.words.map((w, i) => {
        const p = interpolate(f, [w.s - 1, w.s + 3], [0, 1], { ...clamp, easing: ease });
        const col = w.c === "gold" ? GOLD : w.c === "red" ? RED : "white";
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: size * 0.26,
              opacity: p,
              transform: `translateY(${(1 - p) * 16}px)`,
              color: col,
              textShadow: w.c ? `0 0 26px ${col}66, 0 4px 18px rgba(0,0,0,0.95)` : "0 4px 18px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.8)",
            }}
          >
            {w.t}
          </span>
        );
      })}
    </div>
  );
};

const Stamp: React.FC<{ text: string; color: string; vertical: boolean }> = ({ text, color, vertical }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 5], [1.5, 1], { ...clamp, easing: ease });
  const o = interpolate(f, [0, 2, 20, 26], [0, 1, 1, 0], clamp);
  const sh = f < 7 ? Math.sin(f * 3.1) * (7 - f) * 2.2 : 0;
  const track = interpolate(f, [0, 26], [4, 14], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: vertical ? 960 : 640 }}>
      <div
        style={{
          fontFamily: headlineFont,
          fontSize: vertical ? (text.length > 10 ? 140 : 170) : 190,
          lineHeight: 1,
          color,
          letterSpacing: track,
          opacity: o,
          transform: `translate(${sh}px, ${sh * 0.5}px) scale(${s})`,
          textShadow: `0 0 60px ${color}55, 0 12px 50px rgba(0,0,0,0.95)`,
          textAlign: "center",
          maxWidth: vertical ? 1000 : 1700,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const ClipView: React.FC<{ m: MontageSpec; clip: MClip }> = ({ m, clip }) => {
  const f = useCurrentFrame();
  const vertical = m.height > m.width;
  // impact-in: short blur + exposure kick + settle zoom
  const kick = interpolate(f, [0, 5], [1, 0], { ...clamp, easing: ease });
  let zoom = 1 + kick * 0.05 + interpolate(f, [0, clip.frames], [0, 0.045]);
  if (clip.stamp) zoom += interpolate(f, [clip.stamp.at, clip.stamp.at + 4], [0, 0.07], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const leakX = interpolate(f, [0, 10], [-30, 130], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, filter: `blur(${kick * 7}px) brightness(${1 + kick * 0.7})` }}>
        <Video src={staticFile(`montage/${m.id}/${clip.src}.mp4`)} style={{ width: m.width, height: m.height }} />
      </AbsoluteFill>
      {/* light leak sweeping across the cut */}
      <AbsoluteFill
        style={{
          mixBlendMode: "screen",
          opacity: kick * 0.55,
          background: `radial-gradient(ellipse 55% 80% at ${leakX}% 40%, rgba(255,170,90,0.9) 0%, rgba(255,120,40,0.35) 35%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.62) 100%)" }} />
      <AbsoluteFill
        style={{
          background: vertical
            ? "linear-gradient(to top, rgba(0,0,0,0) 22%, rgba(0,0,0,0.55) 36%, rgba(0,0,0,0) 48%)"
            : "linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 30%)",
        }}
      />
      {m.letterbox ? <Letterbox h={BAR} /> : null}
      {clip.stamp ? (
        <Sequence from={clip.stamp.at} durationInFrames={26} layout="none">
          <Stamp text={clip.stamp.text} color={clip.stamp.color} vertical={vertical} />
        </Sequence>
      ) : null}
      <Captions clip={clip} vertical={vertical} letterbox={m.letterbox} />
    </AbsoluteFill>
  );
};

const Letterbox: React.FC<{ h: number }> = ({ h }) => (
  <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: h, background: "black" }} />
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: h, background: "black" }} />
  </>
);

export const MontageVideo: React.FC<{ montageId: string; music: boolean }> = ({ montageId, music }) => {
  const m = MONTAGES.find((x) => x.id === montageId)!;
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  let at = 0;
  const seqs = m.clips.map((c, i) => {
    const from = at;
    at += c.frames;
    return (
      <Sequence key={i} from={from} durationInFrames={c.frames} premountFor={30}>
        <ClipView m={m} clip={c} />
      </Sequence>
    );
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {seqs}
      <Sequence durationInFrames={m.logoAt} layout="none">
        <Grain />
      </Sequence>
      <Sequence from={m.logoAt} durationInFrames={m.frames - m.logoAt}>
        {vertical ? (
          <AbsoluteFill style={{ backgroundColor: "#050403" }}>
            <div style={{ position: "absolute", width: 1920, height: 1080, left: (width - 1920) / 2, top: (height - 1080) / 2, transform: "scale(1.15)" }}>
              <LogoHit />
            </div>
          </AbsoluteFill>
        ) : (
          <LogoHit />
        )}
      </Sequence>
      <Audio src={staticFile(`montage/${m.id}/${music && m.hasScore ? "mix" : "sfx"}.wav`)} />
    </AbsoluteFill>
  );
};
