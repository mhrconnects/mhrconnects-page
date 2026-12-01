import React from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { loadFont as loadSerif } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";
import { loadFont as loadDisplay } from "@remotion/google-fonts/Anton";
import { loadFont as loadCormorant } from "@remotion/google-fonts/CormorantGaramond";
import SEGMENTS from "./segments.json";

const { fontFamily: serif } = loadSerif("normal", { weights: ["700", "900"] });
const { fontFamily: sans } = loadSans("normal", { weights: ["400", "500", "800"] });
const { fontFamily: display } = loadDisplay("normal", { weights: ["400"] });
const { fontFamily: cormorant } = loadCormorant("normal", { weights: ["500"] });
const { fontFamily: cormorantItalic } = loadCormorant("italic", { weights: ["500"] });

export const FPS = 30;
const GOLD = "#E8B84B";
const CREAM = "#FFF3DC";

type Seg = {
  from: number;
  to: number;
  rate: number;
  zoom: number[];
  label?: string;
};

export type VariantId = "A" | "B" | "C";

type VariantConfig = {
  transition: number; // crossfade frames, 0 = none
  dip: number; // fade-through-black frames per clip edge, 0 = none
  endCard: number;
  titleFrames: number;
  videoFilter: string;
};

const VARIANTS: Record<VariantId, VariantConfig> = {
  A: {
    transition: 8,
    dip: 0,
    endCard: 90,
    titleFrames: 112,
    videoFilter: "contrast(1.12) saturate(1.25) brightness(0.98)",
  },
  B: {
    transition: 0,
    dip: 0,
    endCard: 60,
    titleFrames: 75,
    videoFilter: "contrast(1.18) saturate(1.4) brightness(1.03)",
  },
  C: {
    transition: 0,
    dip: 12,
    endCard: 120,
    titleFrames: 150,
    videoFilter: "contrast(1.25) saturate(0.7) brightness(0.88) sepia(0.18)",
  },
};

const segs = (v: VariantId) => (SEGMENTS as Record<VariantId, Seg[]>)[v];
const segFrames = (s: Seg) => Math.round(((s.to - s.from) / s.rate) * FPS);
const clipName = (s: Seg) =>
  `clip_${s.from}_${s.to}_${s.rate}`.replace(/\./g, "p") + ".mp4";

export const totalFrames = (v: VariantId) => {
  const c = VARIANTS[v];
  const body = segs(v).reduce((a, s) => a + segFrames(s), 0);
  return body + c.endCard - c.transition * segs(v).length;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------- Clip ----------
const Clip: React.FC<{ seg: Seg; variant: VariantId }> = ({ seg, variant }) => {
  const frame = useCurrentFrame();
  const dur = segFrames(seg);
  let scale: number;
  if (variant === "B") {
    // punch-in on the cut, then settle
    scale = interpolate(frame, [0, 6, dur], [1.22, seg.zoom[0], seg.zoom[1]], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });
  } else {
    scale = interpolate(frame, [0, dur], [seg.zoom[0], seg.zoom[1]], {
      ...clamp,
      easing: Easing.inOut(Easing.quad),
    });
  }
  const dip = VARIANTS[variant].dip;
  const opacity =
    dip > 0
      ? interpolate(frame, [0, dip, dur - dip, dur], [0, 1, 1, 0], clamp)
      : 1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, opacity }}>
        <OffthreadVideo
          src={staticFile(clipName(seg))}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
      {seg.label ? <StepLabel text={seg.label} /> : null}
    </AbsoluteFill>
  );
};

// ---------- B: kinetic step label ----------
const StepLabel: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const bar = interpolate(frame, [2, 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "flex-start", padding: "0 70px 330px" }}>
      <div style={{ position: "relative" }}>
        <div
          style={{
            position: "absolute",
            left: -20,
            right: -20,
            top: 18,
            bottom: 10,
            background: GOLD,
            transformOrigin: "left",
            transform: `scaleX(${bar})`,
          }}
        />
        <div
          style={{
            position: "relative",
            fontFamily: display,
            fontSize: 150,
            lineHeight: 1.1,
            color: "#140b04",
            transform: `scale(${0.6 + 0.4 * p})`,
            transformOrigin: "left bottom",
            opacity: p,
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Grades ----------
const Grain: React.FC<{ opacity: number }> = ({ opacity }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: "overlay" }}>
      <svg width="100%" height="100%">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={Math.floor(frame / 3) % 24} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

const Grade: React.FC<{ variant: VariantId }> = ({ variant }) => {
  if (variant === "A") {
    return (
      <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,60,70,0.22), rgba(255,170,60,0.22))", mixBlendMode: "soft-light" }} />
        <AbsoluteFill style={{ background: "rgba(255,160,40,0.10)", mixBlendMode: "overlay" }} />
        <Grain opacity={0.1} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, transparent 14%, transparent 86%, rgba(0,0,0,0.45) 100%)" }} />
      </>
    );
  }
  if (variant === "B") {
    return (
      <>
        <AbsoluteFill style={{ background: "rgba(255,150,40,0.08)", mixBlendMode: "overlay" }} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 65%, rgba(0,0,0,0.35) 100%)" }} />
      </>
    );
  }
  // C: moody black & gold, letterboxed
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,12,4,0.5), rgba(200,140,40,0.35))", mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ background: "rgba(232,184,75,0.12)", mixBlendMode: "color" }} />
      <Grain opacity={0.14} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.75) 100%)" }} />
      <AbsoluteFill style={{ justifyContent: "space-between" }}>
        <div style={{ height: 190, background: "#000" }} />
        <div style={{ height: 190, background: "#000" }} />
      </AbsoluteFill>
    </>
  );
};

// ---------- Titles ----------
const TitleA: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [10, 36], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sub = interpolate(frame, [30, 56], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const lineW = interpolate(frame, [24, 60], [0, 420], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [len - 20, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 300, opacity: out, background: "linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.65) 100%)" }}>
      <div style={{ fontFamily: serif, fontWeight: 900, fontSize: 124, letterSpacing: 10, color: GOLD, textShadow: "0 6px 40px rgba(0,0,0,0.7)", opacity: inP, transform: `translateY(${(1 - inP) * 40}px)` }}>
        ROYAL BAGEL
      </div>
      <div style={{ width: lineW, height: 3, background: GOLD, margin: "26px 0" }} />
      <div style={{ fontFamily: sans, fontWeight: 500, fontSize: 46, letterSpacing: 8, textTransform: "uppercase", color: CREAM, textShadow: "0 4px 24px rgba(0,0,0,0.8)", opacity: sub, transform: `translateY(${(1 - sub) * 24}px)` }}>
        Make some bagels with us
      </div>
    </AbsoluteFill>
  );
};

const TitleB: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const l1 = interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const l2 = interpolate(frame, [8, 16], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const out = interpolate(frame, [len - 8, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, background: "rgba(0,0,0,0.35)" }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 54, letterSpacing: 6, color: CREAM, marginBottom: 24, opacity: l2, transform: `translateY(${(1 - l2) * 30}px)` }}>
        MAKE SOME BAGELS WITH US
      </div>
      <div style={{ fontFamily: display, fontSize: 230, lineHeight: 1, color: GOLD, textShadow: "0 8px 0 #140b04", transform: `scale(${l1})` }}>
        ROYAL
      </div>
      <div style={{ fontFamily: display, fontSize: 230, lineHeight: 1, color: GOLD, textShadow: "0 8px 0 #140b04", transform: `scale(${l1})` }}>
        BAGEL
      </div>
    </AbsoluteFill>
  );
};

const TitleC: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [15, 60], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const sub = interpolate(frame, [50, 90], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const spacing = interpolate(frame, [15, len], [18, 30], clamp);
  const out = interpolate(frame, [len - 25, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, background: "radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.35) 45%, transparent 75%)" }}>
      <div style={{ fontFamily: cormorant, fontWeight: 500, fontSize: 110, letterSpacing: spacing, color: GOLD, opacity: inP, filter: `blur(${(1 - inP) * 12}px)`, textShadow: "0 0 40px rgba(0,0,0,0.9)" }}>
        ROYAL BAGEL
      </div>
      <div style={{ fontFamily: cormorantItalic, fontStyle: "italic", fontSize: 58, color: CREAM, marginTop: 20, opacity: sub, filter: `blur(${(1 - sub) * 8}px)`, textShadow: "0 0 30px rgba(0,0,0,0.9)" }}>
        Make some bagels with us
      </div>
    </AbsoluteFill>
  );
};

// ---------- End cards ----------
const EndCard: React.FC<{ variant: VariantId; len: number }> = ({ variant, len }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [4, variant === "B" ? 14 : 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fadeOut = interpolate(frame, [len - 14, len], [1, 0], clamp);
  const bg =
    variant === "B"
      ? GOLD
      : variant === "C"
        ? "#000"
        : "radial-gradient(circle at 50% 45%, #2a1608, #0b0603 75%)";
  const mainColor = variant === "B" ? "#140b04" : GOLD;
  const subColor = variant === "B" ? "#140b04" : CREAM;
  const mainFont =
    variant === "B"
      ? { fontFamily: display, fontSize: 200, letterSpacing: 2 }
      : variant === "C"
        ? { fontFamily: cormorant, fontWeight: 500, fontSize: 110, letterSpacing: 26 }
        : { fontFamily: serif, fontWeight: 900, fontSize: 132, letterSpacing: 10 };
  const subFont =
    variant === "C"
      ? { fontFamily: cormorantItalic, fontStyle: "italic" as const, fontSize: 58 }
      : { fontFamily: sans, fontWeight: variant === "B" ? 800 : 500, fontSize: 46, letterSpacing: 8, textTransform: "uppercase" as const };
  return (
    <AbsoluteFill style={{ background: bg, justifyContent: "center", alignItems: "center", opacity: variant === "B" ? 1 : fadeOut }}>
      <div style={{ ...mainFont, color: mainColor, opacity: p, transform: `scale(${0.92 + 0.08 * p})` }}>ROYAL BAGEL</div>
      {variant !== "B" ? <div style={{ width: 420 * p, height: 2, background: GOLD, margin: "30px 0" }} /> : null}
      <div style={{ ...subFont, color: subColor, opacity: p }}>Make some bagels with us</div>
    </AbsoluteFill>
  );
};

// ---------- Main ----------
export const RoyalBagel: React.FC<{ variant: VariantId }> = ({ variant }) => {
  const c = VARIANTS[variant];
  const list = segs(variant);
  const Title = variant === "A" ? TitleA : variant === "B" ? TitleB : TitleC;

  const children: React.ReactNode[] = [];
  list.forEach((s, i) => {
    children.push(
      <TransitionSeries.Sequence key={`s${i}`} durationInFrames={segFrames(s)}>
        <Clip seg={s} variant={variant} />
      </TransitionSeries.Sequence>,
    );
    if (c.transition > 0) {
      children.push(
        <TransitionSeries.Transition
          key={`t${i}`}
          presentation={fade()}
          timing={linearTiming({ durationInFrames: c.transition })}
        />,
      );
    }
  });
  children.push(
    <TransitionSeries.Sequence key="end" durationInFrames={c.endCard}>
      <EndCard variant={variant} len={c.endCard} />
    </TransitionSeries.Sequence>,
  );

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: c.videoFilter }}>
        <TransitionSeries>{children}</TransitionSeries>
      </AbsoluteFill>
      <Grade variant={variant} />
      <Sequence durationInFrames={c.titleFrames} layout="none">
        <Title len={c.titleFrames} />
      </Sequence>
    </AbsoluteFill>
  );
};
