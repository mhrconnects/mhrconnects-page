// "Explainer" graphics (style from the user's reference videos): full-screen dark scenes that cut
// in over the talking with a kicker line + big word, counters, a gauge, or a crossed-out word.
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";
import type { Beat } from "./types";

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ACCENT: Record<string, string> = { gold: COLORS.guest, red: "#FF4D4D", teal: "#3EE6C1", blue: COLORS.host, white: "white" };

const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1d2a5e 0%, #0b1023 60%, #05070f 100%)" }} />
);

const Slam: React.FC<{ text: string; at: number; size: number; color: string }> = ({ text, at, size, color }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0 22px", fontFamily: headlineFont, fontSize: size, lineHeight: 0.95, color, textTransform: "uppercase" }}>
      {text.split(" ").map((w, i) => (
        <span key={i} style={{ display: "inline-block", opacity: interpolate(f, [at + i * 3, at + i * 3 + 2], [0, 1], c), scale: interpolate(f, [at + i * 3, at + i * 3 + 7], [1.6, 1], { ...c, easing: ease }) }}>{w}</span>
      ))}
    </div>
  );
};

const Kicker: React.FC<{ text?: string }> = ({ text }) => {
  const f = useCurrentFrame();
  return text ? (
    <div style={{ fontFamily: bodyFont, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", opacity: interpolate(f, [0, 6], [0, 1], c), marginBottom: 18 }}>{text}</div>
  ) : null;
};

const Box: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ top: SAFE.top + 90, left: SAFE.left + 20, width: SAFE_WIDTH - 40, justifyContent: "flex-start" }}>{children}</AbsoluteFill>
);

const Card: React.FC<{ b: Beat }> = ({ b }) => (
  <AbsoluteFill><Bg /><Box><Kicker text={b.kicker} /><Slam text={b.text ?? ""} at={2} size={150} color={ACCENT[b.accent ?? "gold"]} /></Box></AbsoluteFill>
);

const Counter: React.FC<{ b: Beat }> = ({ b }) => {
  const f = useCurrentFrame();
  const v = Math.round(interpolate(f, [2, 24], [0, b.value ?? 0], { ...c, easing: ease }));
  return (
    <AbsoluteFill><Bg /><Box>
      <Kicker text={b.kicker} />
      <div style={{ fontFamily: headlineFont, fontSize: 380, lineHeight: 0.9, color: ACCENT[b.accent ?? "gold"] }}>{v}{b.suffix ?? ""}</div>
      <div style={{ fontFamily: headlineFont, fontSize: 110, color: "white", textTransform: "uppercase", opacity: interpolate(f, [16, 24], [0, 1], c) }}>{b.label}</div>
    </Box></AbsoluteFill>
  );
};

const Gauge: React.FC<{ b: Beat }> = ({ b }) => {
  const f = useCurrentFrame();
  const ang = interpolate(f, [4, 30], [-80, 75], { ...c, easing: Easing.bezier(0.34, 1.4, 0.64, 1) });
  return (
    <AbsoluteFill><Bg /><Box>
      <Kicker text={b.kicker} />
      <svg width={800} height={460} viewBox="0 0 800 460">
        <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor="#FF4D4D" /><stop offset="1" stopColor="#3EE6C1" /></linearGradient></defs>
        <path d="M 80 400 A 320 320 0 0 1 720 400" fill="none" stroke="url(#g)" strokeWidth={46} strokeLinecap="round" />
        <g transform={`rotate(${ang} 400 400)`}><rect x={392} y={130} width={16} height={270} rx={8} fill="white" /></g>
        <circle cx={400} cy={400} r={30} fill="white" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", width: 800, fontFamily: headlineFont, fontSize: 70 }}>
        <span style={{ color: "#FF4D4D" }}>{b.left}</span><span style={{ color: "#3EE6C1" }}>{b.right}</span>
      </div>
    </Box></AbsoluteFill>
  );
};

const Strike: React.FC<{ b: Beat }> = ({ b }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill><Bg /><Box>
      <Kicker text={b.kicker} />
      <div style={{ position: "relative", alignSelf: "flex-start" }}>
        <Slam text={b.from ?? ""} at={0} size={130} color="rgba(255,255,255,0.85)" />
        <div style={{ position: "absolute", left: -10, top: "48%", height: 16, backgroundColor: "#FF4D4D", width: `${interpolate(f, [10, 18], [0, 105], c)}%` }} />
      </div>
      <div style={{ marginTop: 30 }}><Slam text={b.to ?? ""} at={20} size={150} color={ACCENT[b.accent ?? "teal"]} /></div>
    </Box></AbsoluteFill>
  );
};

// Glass: a frosted-glass card over the live footage (video stays visible behind it).
const enter = (f: number) => ({
  opacity: interpolate(f, [0, 6], [0, 1], c),
  translate: `0 ${interpolate(f, [0, 10], [60, 0], { ...c, easing: ease })}px`,
  scale: interpolate(f, [0, 10], [0.94, 1], { ...c, easing: ease }),
});
const Glass: React.FC<{ b: Beat }> = ({ b }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ top: 0, height: 1030, left: SAFE.left, width: SAFE_WIDTH, justifyContent: "flex-end" }}>
      <div style={{ ...enter(f), padding: "24px 36px", borderRadius: 44, background: "linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.08))", backdropFilter: "blur(26px) saturate(1.6)", border: "2px solid rgba(255,255,255,0.45)", boxShadow: "0 30px 80px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.6)" }}>
        <Kicker text={b.kicker} />
        {b.type === "strike" ? (
          <>
            <div style={{ position: "relative", alignSelf: "flex-start", display: "inline-block" }}>
              <Slam text={b.from ?? ""} at={0} size={76} color="rgba(255,255,255,0.8)" />
              <div style={{ position: "absolute", left: -8, top: "46%", height: 12, borderRadius: 6, backgroundColor: "#FF4D4D", width: `${interpolate(f, [10, 18], [0, 104], c)}%` }} />
            </div>
            <div style={{ marginTop: 16 }}><Slam text={b.to ?? ""} at={20} size={96} color={ACCENT[b.accent ?? "teal"]} /></div>
          </>
        ) : (
          <Slam text={b.text ?? ""} at={3} size={100} color={ACCENT[b.accent ?? "white"]} />
        )}
      </div>
    </AbsoluteFill>
  );
};

// Pop: no box, just big words with a marker highlight swiping in behind them.
const Pop: React.FC<{ b: Beat }> = ({ b }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ top: SAFE.top + 60, left: SAFE.left, width: SAFE_WIDTH, height: "auto", justifyContent: "flex-start", alignItems: "flex-start" }}>
      {b.kicker ? <div style={{ fontFamily: bodyFont, fontWeight: 900, fontSize: 46, color: "white", textTransform: "uppercase", letterSpacing: 2, textShadow: "0 4px 18px rgba(0,0,0,0.8)", opacity: interpolate(f, [0, 5], [0, 1], c), marginBottom: 10 }}>{b.kicker}</div> : null}
      <div style={{ position: "relative", padding: "4px 22px", rotate: "-2deg" }}>
        <div style={{ position: "absolute", inset: 0, backgroundColor: ACCENT[b.accent ?? "gold"], transformOrigin: "left", scale: `${interpolate(f, [2, 9], [0, 1], { ...c, easing: ease })} 1` }} />
        <div style={{ position: "relative" }}><Slam text={b.text ?? ""} at={6} size={150} color="#0b0b0b" /></div>
      </div>
    </AbsoluteFill>
  );
};

export const Beats: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {beats.map((b, i) => {
        const from = Math.round((b.startMs / 1000) * fps);
        const dur = Math.max(Math.round(1.4 * fps), Math.round(((b.endMs - b.startMs) / 1000) * fps));
        const C = b.style === "glass" ? Glass : b.style === "pop" ? Pop : b.type === "counter" ? Counter : b.type === "gauge" ? Gauge : b.type === "strike" ? Strike : Card;
        return (
          <Sequence key={i} name={`Beat ${b.type} ${b.text ?? b.label ?? ""}`} from={from} durationInFrames={dur}>
            <C b={b} />
          </Sequence>
        );
      })}
    </>
  );
};
