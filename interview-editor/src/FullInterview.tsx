// Long-form 16:9 interview for YouTube: original wide shot, natural pacing, plus graphics that
// keep people watching (cold-open teaser, hook, chapters, captions, quote slams, stickers,
// subscribe prompts and an end screen).
import { createTikTokStyleCaptions, type TikTokPage } from "@remotion/captions";
import { Video } from "@remotion/media";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  Freeze,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import type { Speaker } from "./types";

export type FullWord = { text: string; startMs: number; endMs: number; timestampMs: null; confidence: null; speaker: Speaker; pageBreakAfter: boolean };
export type FullInterview = {
  slug: string;
  source: string;
  host: string;
  guest: { name: string; role: string };
  motto: string;
  hook: [string, string];
  teaserFrames: number;
  mainEnd: number;
  totalFrames: number;
  nameTagMs: number;
  subscribeAt: number[];
  segments: { kind: "teaser" | "main"; from: number; durationInFrames: number; trimBefore: number; frameX?: number; zoom?: [number, number, number] }[];
  guestTags?: { ms: number; name: string; role: string }[];
  words: FullWord[];
  chapters: { startMs: number; label: string }[];
  quotes: { startMs: number; endMs: number; lines: string[]; speaker: Speaker }[];
  stickers: { startMs: number; text: string; sub?: string; side?: "left" | "right" }[];
  sections?: { startMs: number; title: string; sub?: string }[];
  callback?: { startMs: number; said: string; result: string; side: "left" | "right" } | null;
  stickerStyle?: "sticker" | "glass";
  hookPosition?: "top" | "bottom";
  quotePunchIn?: boolean;
  frame?: { y: number; w: number; right: number } | null;
  hostTag?: { ms: number; name: string; role: string; style?: string; side?: "left" | "right" } | null;
  thumbnail: { frameSec: number; cropX: number; cropY: number; cropW: number; lines: [string, string] } | null;
};

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const overshoot = Easing.bezier(0.34, 1.56, 0.64, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RED = "#FF3B30";
const QUOTE_HOLD_MS = 500;
const inOut = (frame: number, dur: number, f = 8) => interpolate(frame, [0, f, dur - f, dur], [0, 1, 1, 0], clamp);

// ---------- pieces ----------

const Pill: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 14,
      width: "fit-content",
      padding: "12px 26px",
      borderRadius: 999,
      backgroundColor: "rgba(0,0,0,0.65)",
      fontFamily: bodyFont,
      fontWeight: 900,
      color: "white",
      ...style,
    }}
  >
    {children}
  </div>
);

const ComingUp: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ padding: 70 }}>
      <Interactive.Div name="Coming up" style={{ opacity: inOut(frame, durationInFrames, 6) }}>
        <Pill style={{ fontSize: 34, letterSpacing: 4 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: RED, opacity: frame % 30 < 18 ? 1 : 0.3 }} />
          COMING UP
        </Pill>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundColor: "white", opacity: interpolate(frame, [0, 6], [0.85, 0], clamp) }} />;
};

const Hook: React.FC<{ hook: [string, string]; bottom?: boolean }> = ({ hook, bottom }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const out = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], clamp);
  const w1 = hook[0].split(" ");
  const l2 = w1.length * 4 + 4;
  const slam = (s: number) => ({
    opacity: interpolate(frame, [s, s + 2], [0, 1], clamp),
    scale: interpolate(frame, [s, s + 6], [1.8, 1], { ...clamp, easing: ease, output: "perceptual-scale" as const }),
  });
  return (
    <AbsoluteFill style={bottom ? { alignItems: "center", justifyContent: "flex-end", paddingBottom: 230 } : { alignItems: "center", top: 110 }}>
      <Interactive.Div
        name="Hook"
        style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: out, rotate: "-2deg", fontFamily: headlineFont, textTransform: "uppercase", lineHeight: 1, whiteSpace: "nowrap" }}
      >
        <div style={{ display: "flex", gap: 26, fontSize: 120 }}>
          {w1.map((w, i) => (
            <span key={i} style={{ display: "inline-block", color: "white", WebkitTextStroke: "12px black", paintOrder: "stroke fill", textShadow: "0 12px 40px rgba(0,0,0,0.7)", ...slam(i * 4) }}>
              {w}
            </span>
          ))}
        </div>
        <div style={{ position: "relative", padding: "10px 30px 4px", fontSize: 128, color: "#111" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: COLORS.guest,
              borderRadius: 16,
              transformOrigin: "0% 50%",
              boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
              scale: `${interpolate(frame, [l2, l2 + 8], [0, 1], { ...clamp, easing: ease })} 1`,
            }}
          />
          <span style={{ position: "relative", display: "inline-block", ...slam(l2 + 3) }}>{hook[1]}</span>
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Badge: React.FC<{ host: string; motto: string }> = ({ host, motto }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ padding: "50px 60px" }}>
      <Interactive.Div name="Badge" style={{ opacity: interpolate(frame, [0, 12], [0, 1], clamp) }}>
        <Pill style={{ fontSize: 28, letterSpacing: 3, padding: "10px 22px" }}>
          <span>{host}</span>
          <span style={{ opacity: 0.5 }}>·</span>
          <span style={{ fontWeight: 700, letterSpacing: 1, color: COLORS.guest }}>{motto}</span>
        </Pill>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Chapter: React.FC<{ label: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ top: 130, left: 60 }}>
      <Interactive.Div
        name={`Chapter ${label}`}
        style={{
          width: "fit-content",
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "14px 30px 10px 22px",
          backgroundColor: "rgba(0,0,0,0.75)",
          borderLeft: `12px solid ${COLORS.guest}`,
          borderRadius: 10,
          fontFamily: headlineFont,
          fontSize: 62,
          lineHeight: 1,
          color: "white",
          textTransform: "uppercase",
          opacity: inOut(frame, durationInFrames),
          translate: interpolate(frame, [0, 0.4 * fps], ["-80px 0px", "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        {label}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const NameTag: React.FC<{ name: string; role: string; color?: string }> = ({ name, role, color = COLORS.guest }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ top: 700, left: 90 }}>
      <Interactive.Div
        name="Name tag"
        style={{ opacity: inOut(frame, durationInFrames), translate: interpolate(frame, [0, 0.4 * fps], ["-50px 0px", "0px 0px"], { ...clamp, easing: ease }) }}
      >
        <Pill style={{ borderLeft: `12px solid ${color}`, borderRadius: 999, padding: "16px 34px" }}>
          <span style={{ fontSize: 60, textTransform: "uppercase" }}>{name}</span>
          <span style={{ fontSize: 42, fontWeight: 700, opacity: 0.8 }}>{role}</span>
        </Pill>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const HostTag: React.FC<{ name: string; role: string; side?: "left" | "right" }> = ({ name, role, side = "right" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const right = side === "right";
  const pop = interpolate(frame, [0, 0.45 * fps], [0, 1], { ...clamp, easing: overshoot });
  const ring = (frame % 30) / 30;
  return (
    <AbsoluteFill style={{ paddingTop: 620, ...(right ? { alignItems: "flex-end", paddingRight: 110 } : { alignItems: "flex-start", paddingLeft: 110 }) }}>
      <Interactive.Div
        name="Host tag"
        style={{
          display: "flex",
          flexDirection: right ? "row-reverse" : "row",
          alignItems: "center",
          gap: 22,
          opacity: inOut(frame, durationInFrames),
          translate: interpolate(frame, [0, 0.4 * fps], [right ? "60px 0px" : "-60px 0px", "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        <div style={{ position: "relative", width: 124, height: 124, scale: String(pop) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 999, border: `5px solid ${COLORS.host}`, opacity: 1 - ring, scale: String(1 + ring * 0.45) }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 999, backgroundColor: COLORS.host, boxShadow: "0 12px 36px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0B0B0B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="12" rx="3" fill="#0B0B0B" />
              <path d="M5 11a7 7 0 0 0 14 0" />
              <path d="M12 18v4" />
              <path d="M8 22h8" />
            </svg>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: right ? "flex-end" : "flex-start",
            padding: "14px 30px 12px",
            backgroundColor: "rgba(8,8,8,0.82)",
            border: `4px solid ${COLORS.host}`,
            borderRadius: 26,
            boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
            lineHeight: 1,
            gap: 8,
          }}
        >
          <span style={{ fontFamily: headlineFont, fontSize: 70, color: "white", letterSpacing: 2, textTransform: "uppercase" }}>{name}</span>
          <span style={{ fontFamily: bodyFont, fontWeight: 900, fontSize: 32, color: COLORS.host, letterSpacing: 8, textTransform: "uppercase" }}>{role}</span>
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Sticker: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", top: 150, right: 90 }}>
      <Interactive.Div
        name={`Sticker ${text}`}
        style={{
          padding: "18px 34px",
          borderRadius: 22,
          backgroundColor: "#FF5A4E",
          border: "6px solid white",
          boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 52,
          color: "white",
          textTransform: "uppercase",
          rotate: `${4 + Math.sin(frame / 6) * 1.2}deg`,
          scale: interpolate(frame, [0, 0.35 * fps, durationInFrames - 6, durationInFrames], [0, 1, 1, 0], {
            ...clamp,
            easing: [overshoot, Easing.linear, Easing.in(Easing.quad)],
          }),
        }}
      >
        {text}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const SubscribeButton: React.FC<{ pressAt?: number; big?: boolean }> = ({ pressAt = 45, big = false }) => {
  const frame = useCurrentFrame();
  const pressed = frame >= pressAt;
  const s = big ? 1.4 : 1;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18 * s,
        padding: `${16 * s}px ${34 * s}px`,
        borderRadius: 999,
        backgroundColor: pressed ? "#3A3A3A" : RED,
        boxShadow: "0 14px 40px rgba(0,0,0,0.5)",
        fontFamily: bodyFont,
        fontWeight: 900,
        fontSize: 44 * s,
        letterSpacing: 2,
        color: "white",
        scale: interpolate(frame, [pressAt - 4, pressAt, pressAt + 6], [1, 0.9, 1], clamp),
      }}
    >
      <svg width={44 * s} height={44 * s} viewBox="0 0 24 24" fill="white" style={{ rotate: pressed ? `${Math.sin((frame - pressAt) / 2) * 14 * Math.max(0, 1 - (frame - pressAt) / 30)}deg` : "0deg" }}>
        <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" />
      </svg>
      {pressed ? "SUBSCRIBED" : "SUBSCRIBE"}
    </div>
  );
};

const SubscribePopup: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", top: 640, right: 90 }}>
      <Interactive.Div
        name="Subscribe popup"
        style={{
          scale: interpolate(frame, [0, 0.35 * fps, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], { ...clamp, easing: [overshoot, Easing.linear, Easing.in(Easing.quad)] }),
        }}
      >
        <SubscribeButton pressAt={Math.round(1.6 * fps)} />
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Quote: React.FC<{ lines: string[]; speaker: Speaker }> = ({ lines, speaker }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  let k = 0;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
      <Interactive.Div
        name="Quote"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          rotate: "-2deg",
          opacity: interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], clamp),
          fontFamily: headlineFont,
          textTransform: "uppercase",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {lines.map((l, li) => {
          const last = li === lines.length - 1;
          const start0 = k * 5;
          return (
            <div key={li} style={{ position: "relative", display: "flex", gap: 24, padding: last ? "8px 30px 2px" : 0, fontSize: last ? 150 : 110 }}>
              {last ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: COLORS[speaker],
                    borderRadius: 16,
                    transformOrigin: "0% 50%",
                    boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
                    scale: `${interpolate(frame, [start0, start0 + 7], [0, 1], { ...clamp, easing: ease })} 1`,
                  }}
                />
              ) : null}
              {l.split(" ").map((w, wi) => {
                const s = (k++) * 5;
                return (
                  <span
                    key={wi}
                    style={{
                      position: "relative",
                      display: "inline-block",
                      color: last ? "#111" : "white",
                      WebkitTextStroke: last ? "0" : "12px black",
                      paintOrder: "stroke fill",
                      textShadow: last ? "none" : "0 10px 30px rgba(0,0,0,0.75)",
                      opacity: interpolate(frame, [s, s + 2], [0, 1], clamp),
                      scale: interpolate(frame, [s, s + 6], [1.8, 1], { ...clamp, easing: ease, output: "perceptual-scale" }),
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          );
        })}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const glassCard: React.CSSProperties = {
  background: "linear-gradient(135deg, rgba(25,25,25,0.62), rgba(25,25,25,0.38))",
  backdropFilter: "blur(26px) saturate(1.5)",
  border: "2px solid rgba(255,255,255,0.45)",
  boxShadow: "0 30px 80px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.6)",
  borderRadius: 36,
};

// Frosted card at chest height, on one side of the frame (keeps faces clear).
const GlassSticker: React.FC<{ text: string; sub?: string; side?: "left" | "right" }> = ({ text, sub, side = "right" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const dir = side === "right" ? 1 : -1;
  return (
    <AbsoluteFill style={{ top: 620, alignItems: side === "right" ? "flex-end" : "flex-start", paddingLeft: 90, paddingRight: 90 }}>
      <Interactive.Div
        name={`Glass ${text}`}
        style={{
          ...glassCard,
          padding: "26px 40px",
          opacity: inOut(frame, durationInFrames, 8),
          translate: interpolate(frame, [0, 0.45 * fps], [`${dir * 60}px 0px`, "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        <div style={{ fontFamily: headlineFont, fontSize: 64, lineHeight: 1, color: "white", textTransform: "uppercase", textShadow: "0 4px 18px rgba(0,0,0,0.45)" }}>{text}</div>
        {sub ? <div style={{ marginTop: 10, fontFamily: bodyFont, fontWeight: 700, fontSize: 32, color: COLORS.guest, letterSpacing: 2, textTransform: "uppercase" }}>{sub}</div> : null}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Big cinematic section card: thin gold rules, title, small subtitle.
const Section: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const o = inOut(frame, durationInFrames, 10);
  const line = interpolate(frame, [0, 0.6 * fps], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", backgroundColor: `rgba(0,0,0,${0.35 * o})` }}>
      <Interactive.Div name={`Section ${title}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: o }}>
        <div style={{ width: 520 * line, height: 4, backgroundColor: COLORS.guest }} />
        <div
          style={{
            fontFamily: headlineFont,
            fontSize: 150,
            lineHeight: 1,
            color: "white",
            textTransform: "uppercase",
            letterSpacing: interpolate(frame, [0, durationInFrames], [10, 18]),
            textShadow: "0 12px 50px rgba(0,0,0,0.7)",
          }}
        >
          {title}
        </div>
        {sub ? <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: 40, color: COLORS.guest, letterSpacing: 6, textTransform: "uppercase" }}>{sub}</div> : null}
        <div style={{ width: 520 * line, height: 4, backgroundColor: COLORS.guest }} />
      </Interactive.Div>
    </AbsoluteFill>
  );
};

// Callback: what he said before the fight, then the result with a tick.
const Callback: React.FC<{ said: string; result: string; side: "left" | "right" }> = ({ said, result, side }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const r = Math.round(1.1 * fps);
  return (
    <AbsoluteFill style={{ top: 540, alignItems: side === "right" ? "flex-end" : "flex-start", paddingLeft: 90, paddingRight: 90 }}>
      <Interactive.Div
        name="Callback"
        style={{
          ...glassCard,
          width: 640,
          padding: "30px 40px",
          opacity: inOut(frame, durationInFrames, 8),
          translate: interpolate(frame, [0, 0.45 * fps], [`${side === "right" ? 60 : -60}px 0px`, "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        <div style={{ fontFamily: bodyFont, fontWeight: 800, fontSize: 28, letterSpacing: 4, color: "rgba(255,255,255,0.75)" }}>BEFORE THE FIGHT HE SAID</div>
        <div style={{ marginTop: 10, fontFamily: headlineFont, fontSize: 58, lineHeight: 1.05, color: "white", textTransform: "uppercase" }}>“{said}”</div>
        <div
          style={{
            marginTop: 22,
            display: "flex",
            alignItems: "center",
            gap: 18,
            opacity: interpolate(frame, [r, r + 6], [0, 1], clamp),
            scale: interpolate(frame, [r, r + 8], [0.7, 1], { ...clamp, easing: overshoot }),
            transformOrigin: "0% 50%",
          }}
        >
          <div style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: COLORS.guest, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <div style={{ fontFamily: headlineFont, fontSize: 54, color: COLORS.guest, textTransform: "uppercase" }}>{result}</div>
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const CaptionPage: React.FC<{ page: TikTokPage; speaker: Speaker }> = ({ page, speaker }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = page.startMs + (frame / fps) * 1000;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 90 }}>
      <div
        style={{
          maxWidth: 1500,
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 62,
          lineHeight: 1.15,
          textTransform: "uppercase",
          color: "white",
          WebkitTextStroke: "12px black",
          paintOrder: "stroke fill",
          textShadow: "0 8px 24px rgba(0,0,0,0.6)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: "0.42em",
          scale: interpolate(frame, [0, 5], [0.9, 1], { ...clamp, easing: ease }),
        }}
      >
        {page.tokens.map((t, i) => {
          const on = t.fromMs <= now && t.toMs > now;
          return (
            <span key={i} style={{ display: "inline-block", color: on ? COLORS[speaker] : "white", scale: on ? 1.04 : 1 }}>
              {t.text.trim()}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Captions: React.FC<{ words: FullWord[]; quotes: FullInterview["quotes"] }> = ({ words: all, quotes }) => {
  const { fps } = useVideoConfig();
  const words = useMemo(
    () => all.filter((w) => !quotes.some((q) => w.startMs >= q.startMs - 50 && w.startMs < q.endMs + QUOTE_HOLD_MS)),
    [all, quotes],
  );
  const { pages } = useMemo(() => createTikTokStyleCaptions({ captions: words, combineTokensWithinMilliseconds: 1400 }), [words]);
  const speakerAt = (ms: number) => (words.find((w) => w.startMs <= ms && w.endMs > ms) ?? words.find((w) => w.startMs >= ms) ?? words[0]).speaker;
  return (
    <>
      {pages.map((p, i) => {
        const from = Math.round((p.startMs / 1000) * fps);
        const next = pages[i + 1];
        const end = Math.round(Math.min(next ? (next.startMs / 1000) * fps : Infinity, from + 1.4 * fps + 12));
        if (end <= from) return null;
        return (
          <Sequence key={i} name={`Caption ${i}`} from={from} durationInFrames={end - from}>
            <CaptionPage page={p} speaker={speakerAt(p.startMs + 1)} />
          </Sequence>
        );
      })}
    </>
  );
};

const EndCard: React.FC<{ data: FullInterview }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const last = data.segments.at(-1)!;
  const src = staticFile(`interviews/${data.source}.mp4`);
  return (
    <AbsoluteFill>
      {/* last frame of the interview, frozen and blurred */}
      <Freeze frame={0}>
        <AbsoluteFill style={{ filter: "blur(24px) brightness(0.35)", scale: 1.08 }}>
          <Video src={src} trimBefore={last.trimBefore + last.durationInFrames - 1} muted style={videoStyle(data.frame, last.frameX)} />
        </AbsoluteFill>
      </Freeze>
      {/* left half: message; right half left free for YouTube end-screen elements */}
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 130, gap: 34 }}>
        <Interactive.Div
          name="End title"
          style={{
            fontFamily: headlineFont,
            fontSize: 140,
            lineHeight: 0.95,
            color: "white",
            textTransform: "uppercase",
            opacity: interpolate(frame, [0, 10], [0, 1], clamp),
            translate: interpolate(frame, [0, 0.5 * fps], ["0px 40px", "0px 0px"], { ...clamp, easing: ease }),
          }}
        >
          Real people.
          <br />
          <span style={{ color: COLORS.guest }}>Real talk.</span>
        </Interactive.Div>
        <Interactive.Div
          name="End subtitle"
          style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: 46, color: "white", opacity: interpolate(frame, [12, 24], [0, 1], clamp) }}
        >
          Subscribe for the next interview
        </Interactive.Div>
        <Interactive.Div
          name="End subscribe"
          style={{ width: "fit-content", scale: interpolate(frame, [20, 32], [0, 1], { ...clamp, easing: overshoot }) }}
        >
          <SubscribeButton big pressAt={Math.round(2.2 * fps)} />
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// frame: punch in on part of the shot (e.g. to leave someone out). Scales the 1920x1080 source so
// the box {x, y, w} (16:9) fills the screen.
const videoStyle = (f: { y: number; w: number } | null | undefined, x?: number, zoom?: [number, number, number]): React.CSSProperties => {
  if (zoom && zoom[0] > 1) {
    const [z, zx, zy] = zoom;
    return { width: 1920 * z, height: 1080 * z, marginLeft: -zx * z, marginTop: -zy * z, maxWidth: "none" };
  }
  if (!f || x == null) return { width: 1920, height: 1080 };
  const s = 1920 / f.w;
  return { width: 1920 * s, height: 1080 * s, marginLeft: -x * s, marginTop: -f.y * s, maxWidth: "none" };
};

// ---------- composition ----------

export const FullInterviewVideo: React.FC<{ data: FullInterview }> = ({ data }) => {
  const { fps } = useVideoConfig();
  const ms = (m: number) => Math.round((m / 1000) * fps);
  const src = staticFile(`interviews/${data.source}.mp4`);
  const hookFrom = data.teaserFrames;
  const hookLen = Math.round(4.5 * fps);
  const frame = useCurrentFrame();
  const nowMs = (frame / fps) * 1000;
  const punched = data.quotePunchIn && data.quotes.some((q) => nowMs >= q.startMs - 50 && nowMs < q.endMs + QUOTE_HOLD_MS);
  const sectionAt = new Set((data.sections ?? []).map((s) => s.startMs));
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <AbsoluteFill style={{ scale: punched ? 1.12 : 1 }}>
        {data.segments.map((s, i) => (
          <Sequence key={i} name={`${s.kind} ${i}`} from={s.from} durationInFrames={s.durationInFrames} premountFor={30}>
            <Video src={src} trimBefore={s.trimBefore} style={videoStyle(data.frame, s.frameX, s.zoom)} />
          </Sequence>
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.55) 100%)" }} />

      {data.teaserFrames ? (
        <>
          <Sequence name="Coming up" durationInFrames={data.teaserFrames}>
            <ComingUp />
          </Sequence>
          <Sequence name="Flash" from={data.teaserFrames} durationInFrames={8}>
            <Flash />
          </Sequence>
        </>
      ) : null}
      <Sequence name="Hook" from={hookFrom} durationInFrames={hookLen}>
        <Hook hook={data.hook} bottom={data.hookPosition === "bottom"} />
      </Sequence>
      <Sequence name="Badge" from={hookFrom + hookLen} durationInFrames={data.mainEnd - hookFrom - hookLen}>
        <Badge host={data.host} motto={data.motto} />
      </Sequence>
      {data.chapters
        .filter((c) => ms(c.startMs) >= hookFrom + hookLen && !sectionAt.has(c.startMs))
        .map((c, i) => (
          <Sequence key={i} name={`Chapter: ${c.label}`} from={ms(c.startMs)} durationInFrames={Math.round(3.5 * fps)}>
            <Chapter label={c.label} />
          </Sequence>
        ))}
      <Sequence name="Name tag" from={Math.max(ms(data.nameTagMs), hookFrom + hookLen)} durationInFrames={Math.round(4 * fps)}>
        <NameTag name={data.guest.name} role={data.guest.role} />
      </Sequence>
      {(data.guestTags ?? []).map((t, i) => (
        <Sequence key={i} name={`Guest tag: ${t.name}`} from={ms(t.ms)} durationInFrames={Math.round(4 * fps)}>
          <NameTag name={t.name} role={t.role} />
        </Sequence>
      ))}
      {data.hostTag ? (
        <Sequence name="Host tag" from={data.hostTag.style === "mic" ? Math.max(ms(data.hostTag.ms), hookFrom + hookLen) : Math.max(ms(data.hostTag.ms), ms(data.nameTagMs) + Math.round(4.5 * fps))} durationInFrames={Math.round(3.5 * fps)}>
          {data.hostTag.style === "mic" ? (
            <HostTag name={data.hostTag.name} role={data.hostTag.role} side={data.hostTag.side} />
          ) : (
            <NameTag name={data.hostTag.name} role={data.hostTag.role} color={COLORS.host} />
          )}
        </Sequence>
      ) : null}
      {data.stickers.map((s, i) => (
        <Sequence key={i} name={`Sticker: ${s.text}`} from={ms(s.startMs)} durationInFrames={Math.round((data.stickerStyle === "glass" ? 3.6 : 2.8) * fps)}>
          {data.stickerStyle === "glass" ? <GlassSticker text={s.text} sub={s.sub} side={s.side} /> : <Sticker text={s.text} />}
        </Sequence>
      ))}
      {(data.sections ?? []).map((s, i) => (
        <Sequence key={i} name={`Section: ${s.title}`} from={ms(s.startMs)} durationInFrames={Math.round(2.6 * fps)}>
          <Section title={s.title} sub={s.sub} />
        </Sequence>
      ))}
      {data.callback ? (
        <Sequence name="Callback" from={ms(data.callback.startMs)} durationInFrames={Math.round(5 * fps)}>
          <Callback said={data.callback.said} result={data.callback.result} side={data.callback.side} />
        </Sequence>
      ) : null}
      {data.subscribeAt
        .filter((f) => f < data.mainEnd - 5 * fps)
        .map((f, i) => (
          <Sequence key={i} name="Subscribe" from={f} durationInFrames={Math.round(4 * fps)}>
            <SubscribePopup />
          </Sequence>
        ))}
      <Sequence name="Captions" durationInFrames={data.mainEnd}>
        <Captions words={data.words} quotes={data.quotes} />
      </Sequence>
      {data.quotes.map((q, i) => (
        <Sequence key={i} name={`Quote: ${q.lines.join(" ")}`} from={ms(q.startMs)} durationInFrames={Math.max(Math.round(1.4 * fps), ms(q.endMs - q.startMs + QUOTE_HOLD_MS))}>
          <Quote lines={q.lines} speaker={q.speaker} />
        </Sequence>
      ))}
      <Sequence name="End card" from={data.mainEnd}>
        <EndCard data={data} />
      </Sequence>
    </AbsoluteFill>
  );
};
