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
import { loadFont } from "@remotion/google-fonts/Montserrat";
import SEGMENTS from "./segments.json";

const { fontFamily } = loadFont("normal", { weights: ["800", "900"] });

const FPS = 30;
const YELLOW = "#FFD60A";
const END_CARD = 60;

type Seg = {
  from: number;
  to: number;
  rate: number;
  zoom: number[];
  cap?: string;
  hook?: boolean;
  title?: boolean;
  freeze?: number;
  hold?: number;
};

const E = (SEGMENTS as unknown as Record<string, Seg[]>).E;

const frames = (s: Seg) =>
  s.freeze !== undefined
    ? Math.round((s.hold ?? 1) * FPS)
    : Math.round(((s.to - s.from) / s.rate) * FPS);

const clipName = (s: Seg) =>
  `clip_${s.from}_${s.to}_${s.rate}`.replace(/\./g, "p") + ".mp4";
const stillName = (t: number) => `still_${t}`.replace(/\./g, "p") + ".png";

export const HARDKNOCKS_TOTAL = E.reduce((a, s) => a + frames(s), 0) + END_CARD;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Heavy outline so captions read on any background
const outline = "0 0 2px #000, 0 0 4px #000, 4px 4px 0 #000, -4px 4px 0 #000, 4px -4px 0 #000, -4px -4px 0 #000, 0 8px 20px rgba(0,0,0,0.6)";

// Word-by-word caption; *word* = yellow highlight
const Caption: React.FC<{ text: string; size: number; top?: boolean }> = ({ text, size, top }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <AbsoluteFill
      style={{
        justifyContent: top ? "flex-start" : "flex-end",
        alignItems: "center",
        padding: top ? "330px 60px 0" : "0 60px 520px",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px", maxWidth: 960 }}>
        {words.map((w, i) => {
          const hl = w.startsWith("*") && w.endsWith("*");
          const start = i * 2;
          const p = interpolate(frame, [start - 1, start + 4], [0.01, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });
          return (
            <span
              key={i}
              style={{
                fontFamily,
                fontWeight: 900,
                fontSize: size,
                lineHeight: 1.12,
                color: hl ? YELLOW : "#fff",
                textShadow: outline,
                opacity: p > 0 ? 1 : 0,
                transform: `scale(${0.5 + 0.5 * p})`,
                display: "inline-block",
              }}
            >
              {hl ? w.slice(1, -1) : w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Brand: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const out = interpolate(frame, [len - 5, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 330, opacity: out }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 120, color: YELLOW, textShadow: outline, transform: `scale(${p})`, whiteSpace: "nowrap" }}>
        ROYAL BAGEL
      </div>
    </AbsoluteFill>
  );
};

const Piece: React.FC<{ seg: Seg }> = ({ seg }) => {
  const frame = useCurrentFrame();
  const dur = frames(seg);
  const isFreeze = seg.freeze !== undefined;
  const scale = interpolate(frame, [0, 5, dur], [seg.zoom[0] + 0.08, seg.zoom[0], seg.zoom[1]], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  const media = isFreeze ? (
    <Img src={staticFile(stillName(seg.freeze!))} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  ) : (
    <OffthreadVideo src={staticFile(clipName(seg))} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  );
  const flash = isFreeze ? interpolate(frame, [0, 6], [0.85, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, filter: "brightness(1.06) contrast(1.08) saturate(1.25)" }}>{media}</AbsoluteFill>
      {seg.title ? <Brand len={dur} /> : null}
      {seg.cap ? <Caption text={seg.cap} size={seg.hook ? 118 : 92} top={seg.hook} /> : null}
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [2, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ background: "#000", justifyContent: "center", alignItems: "center" }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 150, color: YELLOW, transform: `scale(${p})`, letterSpacing: -2 }}>ROYAL BAGEL</div>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 56, color: "#fff", marginTop: 24, opacity: p }}>MAKE SOME BAGELS WITH US</div>
    </AbsoluteFill>
  );
};

export const HardKnocks: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Series>
      {E.map((s, i) => (
        <Series.Sequence key={i} durationInFrames={frames(s)}>
          <Piece seg={s} />
        </Series.Sequence>
      ))}
      <Series.Sequence durationInFrames={END_CARD}>
        <EndCard />
      </Series.Sequence>
    </Series>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.3) 100%)" }} />
  </AbsoluteFill>
);
