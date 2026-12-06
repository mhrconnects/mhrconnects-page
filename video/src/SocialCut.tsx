import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";
import { loadFont as loadDisplay } from "@remotion/google-fonts/Anton";
import SEGMENTS from "./segments.json";

const { fontFamily: sans } = loadSans("normal", { weights: ["800"] });
const { fontFamily: display } = loadDisplay("normal", { weights: ["400"] });

const FPS = 30;
const GOLD = "#F2C14E";
const INK = "#140b04";
const CREAM = "#FFF6E3";
const END_CARD = 66;

type Seg = {
  from: number;
  to: number;
  rate: number;
  zoom: number[];
  label?: string;
  hook?: boolean;
  freeze?: number;
  hold?: number;
  big?: string;
  title?: boolean;
  teaser?: boolean;
};

const D = (SEGMENTS as unknown as Record<string, Seg[]>).D;

const frames = (s: Seg) =>
  s.freeze !== undefined
    ? Math.round((s.hold ?? 1) * FPS)
    : Math.round(((s.to - s.from) / s.rate) * FPS);

const clipName = (s: Seg) =>
  `clip_${s.from}_${s.to}_${s.rate}`.replace(/\./g, "p") + ".mp4";
const stillName = (t: number) => `still_${t}`.replace(/\./g, "p") + ".png";

export const SOCIAL_TOTAL = D.reduce((a, s) => a + frames(s), 0) + END_CARD;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Gold-bar step label, pops in from the left
const StepLabel: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const bar = interpolate(frame, [2, 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "flex-start", padding: "0 70px 430px" }}>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: -20, right: -20, top: 18, bottom: 10, background: GOLD, transformOrigin: "left", transform: `scaleX(${bar})` }} />
        <div style={{ position: "relative", fontFamily: display, fontSize: 150, lineHeight: 1.1, color: INK, transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: "left bottom", opacity: p }}>
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Flash: React.FC<{ at: "start" | "end"; len: number; dur?: number }> = ({ at, len, dur = 6 }) => {
  const frame = useCurrentFrame();
  const o =
    at === "start"
      ? interpolate(frame, [0, dur], [0.9, 0], clamp)
      : interpolate(frame, [len - dur, len], [0, 1], clamp);
  return <AbsoluteFill style={{ background: "#fff", opacity: o }} />;
};

const Piece: React.FC<{ seg: Seg; index: number }> = ({ seg, index }) => {
  const frame = useCurrentFrame();
  const dur = frames(seg);
  const isFreeze = seg.freeze !== undefined;
  // punch-in on every cut, then drift
  const scale = interpolate(
    frame,
    [0, 5, dur],
    [seg.zoom[0] + (isFreeze ? 0.06 : 0.12), seg.zoom[0], seg.zoom[1]],
    { ...clamp, easing: Easing.out(Easing.cubic) },
  );
  const media = isFreeze ? (
    <Img src={staticFile(stillName(seg.freeze!))} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  ) : (
    <OffthreadVideo src={staticFile(clipName(seg))} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, filter: "brightness(1.08) contrast(1.1) saturate(1.32)" }}>{media}</AbsoluteFill>
      {seg.hook ? <Hook len={dur} /> : null}
      {seg.title ? <Title len={dur} /> : null}
      {seg.label ? <StepLabel text={seg.label} /> : null}
      {seg.big ? <BigReveal text={seg.big} /> : null}
      {seg.teaser ? <Flash at="start" len={dur} dur={4} /> : null}
      {isFreeze ? <Flash at="start" len={dur} /> : null}
    </AbsoluteFill>
  );
};

const Hook: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.5)) });
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 280 }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 64, letterSpacing: 4, color: CREAM, textShadow: "0 4px 18px rgba(0,0,0,0.8)", marginBottom: 14, opacity: p }}>POV:</div>
        <div style={{ background: GOLD, padding: "6px 34px", transform: `scale(${p}) rotate(-2deg)`, textAlign: "center" }}>
          <div style={{ fontFamily: display, fontSize: 112, lineHeight: 1.1, color: INK }}>YOU ORDERED<br />THE ROYAL BAGEL</div>
        </div>
      </AbsoluteFill>
      <Flash at="end" len={len} dur={5} />
    </>
  );
};

const Title: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [2, 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const b = interpolate(frame, [8, 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [len - 6, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, background: "linear-gradient(180deg, transparent 25%, rgba(0,0,0,0.45) 50%, transparent 75%)" }}>
      <div style={{ fontFamily: display, fontSize: 210, lineHeight: 1, color: GOLD, textShadow: `0 8px 0 ${INK}`, transform: `scale(${a})` }}>ROYAL BAGEL</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 52, letterSpacing: 5, color: CREAM, marginTop: 24, opacity: b, transform: `translateY(${(1 - b) * 20}px)`, textShadow: "0 4px 18px rgba(0,0,0,0.7)" }}>
        MAKE SOME BAGELS WITH US
      </div>
    </AbsoluteFill>
  );
};

const BigReveal: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [3, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 280 }}>
      <div style={{ background: GOLD, padding: "4px 30px", transform: `scale(${p}) rotate(-2deg)` }}>
        <div style={{ fontFamily: display, fontSize: 130, lineHeight: 1.15, color: INK }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [2, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ background: GOLD, justifyContent: "center", alignItems: "center" }}>
      <div style={{ fontFamily: display, fontSize: 210, lineHeight: 1, color: INK, transform: `scale(${p})` }}>ROYAL BAGEL</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 52, letterSpacing: 5, color: INK, marginTop: 28, opacity: p }}>
        MAKE SOME BAGELS WITH US
      </div>
    </AbsoluteFill>
  );
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: `${(frame / SOCIAL_TOTAL) * 100}%`, background: GOLD, boxShadow: "0 0 12px rgba(242,193,78,0.8)" }} />
    </AbsoluteFill>
  );
};

export const SocialCut: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill>
        <Series>
          {D.map((s, i) => (
            <Series.Sequence key={i} durationInFrames={frames(s)}>
              <Piece seg={s} index={i} />
            </Series.Sequence>
          ))}
          <Series.Sequence durationInFrames={END_CARD}>
            <EndCard />
          </Series.Sequence>
        </Series>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(255,175,90,0.10)", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,0.28) 100%)" }} />
      <Progress />
    </AbsoluteFill>
  );
};
