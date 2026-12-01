import React from "react";
import {
  AbsoluteFill,
  interpolate,
  staticFile,
  useCurrentFrame,
  Easing,
} from "remotion";
import { Video } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { loadFont as loadSerif } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";

const { fontFamily: serif } = loadSerif("normal", { weights: ["700", "900"] });
const { fontFamily: sans } = loadSans("normal", { weights: ["400", "500"] });

export const FPS = 30;
const GOLD = "#E8B84B";
const CREAM = "#FFF3DC";
const TRANSITION = 8;

// Source-time segments (seconds) with speed. Slow/repetitive steps are sped up,
// hero moments (storefront, final sticker) stay near real time.
type Seg = { from: number; to: number; rate: number; zoom: [number, number] };
const SEGMENTS: Seg[] = [
  { from: 0, to: 5, rate: 1, zoom: [1.0, 1.12] }, // storefront
  { from: 5, to: 20, rate: 3, zoom: [1.12, 1.0] }, // counter + toasting
  { from: 20, to: 40, rate: 4, zoom: [1.0, 1.1] }, // first fillings
  { from: 40, to: 60, rate: 4, zoom: [1.1, 1.0] }, // toppings
  { from: 60, to: 80, rate: 4, zoom: [1.0, 1.12] }, // sauce + tomato
  { from: 80, to: 95, rate: 3, zoom: [1.12, 1.0] }, // stacked
  { from: 95, to: 110, rate: 4, zoom: [1.0, 1.1] }, // wrapping
  { from: 110, to: 119.3, rate: 1.5, zoom: [1.1, 1.0] }, // sticker hero
];

const segFrames = (s: Seg) => Math.round(((s.to - s.from) / s.rate) * FPS);
const END_CARD = 90;
const BODY_FRAMES = SEGMENTS.reduce((a, s) => a + segFrames(s), 0);
export const TOTAL_FRAMES =
  BODY_FRAMES + END_CARD - TRANSITION * SEGMENTS.length;

const Clip: React.FC<{ seg: Seg }> = ({ seg }) => {
  const frame = useCurrentFrame();
  const dur = segFrames(seg);
  const scale = interpolate(frame, [0, dur], seg.zoom, {
    easing: Easing.inOut(Easing.quad),
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <Video
          src={staticFile("bagels.mp4")}
          trimBefore={Math.round(seg.from * FPS)}
          playbackRate={seg.rate}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Grade: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {/* teal shadows / warm highlights */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(10,60,70,0.22), rgba(255,170,60,0.22))",
          mixBlendMode: "soft-light",
        }}
      />
      <AbsoluteFill
        style={{ background: "rgba(255,160,40,0.10)", mixBlendMode: "overlay" }}
      />
      {/* film grain */}
      <AbsoluteFill style={{ opacity: 0.16, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id="g">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="2"
              seed={frame % 24}
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#g)" />
        </svg>
      </AbsoluteFill>
      {/* vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)",
        }}
      />
      {/* letterbox-ish top/bottom fade for premium feel */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, transparent 14%, transparent 86%, rgba(0,0,0,0.45) 100%)",
        }}
      />
    </>
  );
};

const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [10, 36], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  const out = interpolate(frame, [92, 112], [1, 0], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  const sub = interpolate(frame, [30, 56], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  const lineW = interpolate(frame, [24, 60], [0, 420], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 300,
        opacity: out,
        background:
          "linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.65) 100%)",
      }}
    >
      <div
        style={{
          fontFamily: serif,
          fontWeight: 900,
          fontSize: 124,
          letterSpacing: 10,
          color: GOLD,
          textShadow: "0 6px 40px rgba(0,0,0,0.7)",
          opacity: inP,
          transform: `translateY(${(1 - inP) * 40}px)`,
        }}
      >
        ROYAL BAGEL
      </div>
      <div style={{ width: lineW, height: 3, background: GOLD, margin: "26px 0" }} />
      <div
        style={{
          fontFamily: sans,
          fontWeight: 500,
          fontSize: 46,
          letterSpacing: 8,
          textTransform: "uppercase",
          color: CREAM,
          textShadow: "0 4px 24px rgba(0,0,0,0.8)",
          opacity: sub,
          transform: `translateY(${(1 - sub) * 24}px)`,
        }}
      >
        Make some bagels with us
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [6, 30], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [END_CARD - 14, END_CARD], [1, 0], {
    extrapolateLeft: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 45%, #2a1608, #0b0603 75%)",
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeOut,
      }}
    >
      <div
        style={{
          fontFamily: serif,
          fontWeight: 900,
          fontSize: 132,
          letterSpacing: 10,
          color: GOLD,
          opacity: p,
          transform: `scale(${0.94 + 0.06 * p})`,
        }}
      >
        ROYAL BAGEL
      </div>
      <div style={{ width: 420 * p, height: 3, background: GOLD, margin: "30px 0" }} />
      <div
        style={{
          fontFamily: sans,
          fontWeight: 500,
          fontSize: 46,
          letterSpacing: 8,
          textTransform: "uppercase",
          color: CREAM,
          opacity: p,
        }}
      >
        Make some bagels with us
      </div>
    </AbsoluteFill>
  );
};

export const RoyalBagel: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: "contrast(1.12) saturate(1.25) brightness(0.98)" }}>
        <TransitionSeries>
          {SEGMENTS.flatMap((s, i) => [
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={segFrames(s)}>
              <Clip seg={s} />
            </TransitionSeries.Sequence>,
            <TransitionSeries.Transition
              key={`t${i}`}
              presentation={fade()}
              timing={linearTiming({ durationInFrames: TRANSITION })}
            />,
          ])}
          <TransitionSeries.Sequence durationInFrames={END_CARD}>
            <EndCard />
          </TransitionSeries.Sequence>
        </TransitionSeries>
      </AbsoluteFill>
      <Grade />
      <Title />
    </AbsoluteFill>
  );
};
