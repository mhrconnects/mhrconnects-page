import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { DISPLAY, SANS } from "../theme";
import { Figure } from "./Figure";

const GROUND = 1300;
const ACCENT = "#00D4FF";
const C = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.55, 1);

export const STORY_FRAMES = 690;

/** Walk from x0 to x1 between frames f0..f1; returns position + walk phase. */
const walkTo = (f: number, f0: number, f1: number, x0: number, x1: number) => {
  const p = interpolate(f, [f0, f1], [0, 1], { ...C, easing: ease });
  const moving = f > f0 && f < f1;
  return { x: x0 + (x1 - x0) * p, walk: moving ? (f - f0) * 0.32 : 0, stride: moving ? 1 : 0 };
};

const Bubble: React.FC<{ text: string; x: number; y: number; at: number; until: number }> = ({ text, x, y, at, until }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f > until) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 12 } });
  const out = interpolate(f, [until - 8, until], [1, 0], C);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${s * out})`, transformOrigin: "30% 100%" }}>
      <div style={{ background: "#F2F2F2", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 46, lineHeight: 1.15, padding: "22px 30px", borderRadius: 28, maxWidth: 520, textAlign: "center", boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }}>
        {text}
      </div>
      <div style={{ position: "absolute", left: 60, bottom: -18, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: "22px solid #F2F2F2" }} />
    </div>
  );
};

const Machine: React.FC<{ thinkA: [number, number]; thinkB: [number, number]; happyAt: number }> = ({ thinkA, thinkB, happyAt }) => {
  const f = useCurrentFrame();
  const thinking = (f >= thinkA[0] && f < thinkA[1]) || (f >= thinkB[0] && f < thinkB[1]);
  const shake = thinking ? Math.sin(f * 2.2) * 4 : 0;
  const blink = f % 90 > 84 ? 0.15 : 1;
  const happy = f >= happyAt;
  const glow = thinking ? 0.6 + 0.4 * Math.abs(Math.sin(f * 0.5)) : 0.55;
  return (
    <div style={{ position: "absolute", left: 640 + shake, top: GROUND - 560, width: 300, height: 560 }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: "linear-gradient(180deg, #2A2B31, #17181C)", border: "3px solid #3A3B42", boxShadow: `0 0 ${80 * glow}px rgba(0,212,255,${0.25 * glow})` }} />
      {/* screen */}
      <div style={{ position: "absolute", left: 30, top: 34, width: 240, height: 170, borderRadius: 20, background: "#06121A", border: `3px solid rgba(0,212,255,${0.5 + 0.4 * glow})`, boxShadow: `inset 0 0 40px rgba(0,212,255,${0.35 * glow})` }}>
        {thinking ? (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: ACCENT, opacity: 0.3 + 0.7 * Math.abs(Math.sin((f - i * 5) / 5)) }} />
            ))}
          </div>
        ) : (
          <svg width={240} height={170} viewBox="0 0 240 170">
            <g fill={ACCENT} style={{ filter: `drop-shadow(0 0 8px ${ACCENT})` }}>
              <ellipse cx={80} cy={70} rx={14} ry={20 * blink} />
              <ellipse cx={160} cy={70} rx={14} ry={20 * blink} />
            </g>
            <path d={happy ? "M78 112 Q120 148 162 112" : "M86 122 L154 122"} stroke={ACCENT} strokeWidth={8} strokeLinecap="round" fill="none" />
          </svg>
        )}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 220, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, letterSpacing: 10, color: "rgba(255,255,255,0.55)" }}>A I</div>
      {/* slot + tray */}
      <div style={{ position: "absolute", left: 60, top: 300, width: 180, height: 26, borderRadius: 13, background: "#050506" }} />
      <div style={{ position: "absolute", left: 36, top: 470, width: 228, height: 18, borderRadius: 9, background: "#3A3B42" }} />
    </div>
  );
};

/** Food drops from the slot onto the tray. */
const Drop: React.FC<{ at: number; until: number; children: React.ReactNode }> = ({ at, until, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f > until) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 9, stiffness: 160 } });
  const y = interpolate(s, [0, 1], [GROUND - 250, GROUND - 92 - 70]);
  const out = interpolate(f, [until - 10, until], [1, 0], C);
  return <div style={{ position: "absolute", left: 790, top: y, transform: "translateX(-50%)", opacity: out }}>{children}</div>;
};

const Blob = () => {
  const f = useCurrentFrame();
  return (
    <svg width={150} height={90} viewBox="0 0 150 90">
      <path d={`M10 80 Q5 40 40 ${35 + Math.sin(f / 6) * 3} Q75 10 105 35 Q145 40 140 80 Z`} fill="#6E6E73" />
      <circle cx={55} cy={55} r={6} fill="#4A4A4E" />
      <circle cx={95} cy={60} r={8} fill="#4A4A4E" />
      <path d="M70 18 q6 -14 0 -22" stroke="#8a8a90" strokeWidth={4} fill="none" opacity={0.6} />
    </svg>
  );
};

const Pasta = () => {
  const f = useCurrentFrame();
  return (
    <svg width={190} height={120} viewBox="0 0 190 120">
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${60 + i * 30} 30 q${8} ${-18 - ((f + i * 10) % 30)} 0 ${-34 - ((f + i * 10) % 30)}`} stroke="#ffffff" strokeWidth={4} fill="none" opacity={0.25 + 0.25 * Math.sin((f + i * 9) / 7)} />
      ))}
      <ellipse cx={95} cy={92} rx={92} ry={22} fill="#EDEDED" />
      <ellipse cx={95} cy={84} rx={62} ry={30} fill="#F4C542" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${55 + i * 22} 80 q10 -14 20 0`} stroke="#E0A92A" strokeWidth={4} fill="none" />
      ))}
      <circle cx={80} cy={70} r={5} fill="#fff6d6" />
      <circle cx={110} cy={74} r={5} fill="#fff6d6" />
      <circle cx={96} cy={62} r={6} fill="#C0392B" />
    </svg>
  );
};

const Typewriter: React.FC<{ lines: string[]; at: number }> = ({ lines, at }) => {
  const f = useCurrentFrame();
  const total = lines.join("").length;
  const shown = Math.floor(interpolate(f, [at, at + total * 2.2], [0, total], C));
  let left = shown;
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: 6, color: "#F2F2F2", lineHeight: 1.5 }}>
      {lines.map((l, i) => {
        const n = Math.max(0, Math.min(l.length, left));
        left -= l.length;
        return (
          <div key={i} style={{ minHeight: 96, color: i === lines.length - 1 ? ACCENT : "#F2F2F2", textShadow: i === lines.length - 1 ? `0 0 30px ${ACCENT}` : "none" }}>
            {l.slice(0, n)}
            <span style={{ opacity: n < l.length && n > 0 ? 0.6 : 0 }}>▍</span>
          </div>
        );
      })}
    </div>
  );
};

export type VoiceLine = { src: string; from: number };

export const VagueInVagueOut: React.FC<{ music?: boolean; handle?: string; voice?: VoiceLine[] }> = ({ music = true, handle = "", voice = [] }) => {
  const musicVol = voice.length ? 0.22 : 0.55;
  const f = useCurrentFrame();
  // timeline
  const A = walkTo(f, 18, 80, -120, 470);
  const Aleave = walkTo(f, 232, 300, 470, -150);
  const aX = f < 232 ? A.x : Aleave.x;
  const B = walkTo(f, 290, 352, -120, 470);
  const shrug = interpolate(f, [182, 196, 222, 232], [0, 1, 1, 0], C);
  const tilt = interpolate(f, [176, 186], [0, 22], C);
  const cheer = interpolate(f, [462, 472, 520, 532], [0, 1, 1, 0], C);
  const hop = f > 462 && f < 520 ? Math.abs(Math.sin((f - 462) / 5)) * 26 : 0;
  const fadeIn = interpolate(f, [0, 15], [0, 1], C);
  const dim = interpolate(f, [540, 570], [1, 0.35], C);

  return (
    <AbsoluteFill style={{ background: "#09090B", overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: fadeIn * dim }}>
        {/* spotlight */}
        <div style={{ position: "absolute", left: 790 - 420, top: 0, width: 840, height: GROUND + 40, background: "radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.10), transparent 62%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: GROUND, height: 2, background: "rgba(255,255,255,0.18)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: GROUND + 2, bottom: 0, background: "linear-gradient(180deg, #111114, #060607)" }} />
        <Machine thinkA={[120, 160]} thinkB={[400, 440]} happyAt={440} />
        <Drop at={160} until={238}><Blob /></Drop>
        <Drop at={440} until={540}><Pasta /></Drop>
        {f < 300 ? (
          <Figure x={aX} y={GROUND} walk={f < 232 ? A.walk : Aleave.walk} stride={f < 232 ? A.stride : Aleave.stride * 0.7}
            facing={f >= 232 ? -1 : 1} shrug={shrug} headTilt={f >= 232 ? -18 : tilt} slump={f >= 232 ? 1 : 0} />
        ) : null}
        {f >= 290 ? (
          <Figure x={B.x} y={GROUND} walk={B.walk} stride={B.stride} armsUp={cheer} bounce={hop} accent={ACCENT} />
        ) : null}
        <Bubble text="Food." x={500} y={GROUND - 330} at={88} until={150} />
        <Bubble text="Pasta. No onions. Extra cheese." x={500} y={GROUND - 330} at={362} until={430} />
      </AbsoluteFill>

      <Typewriter lines={["VAGUE IN,", "VAGUE OUT.", "BE SPECIFIC."]} at={560} />
      {handle ? (
        <div style={{ position: "absolute", bottom: 420, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontSize: 36, color: "rgba(255,255,255,0.45)", letterSpacing: 3, opacity: interpolate(f, [620, 640], [0, 1], C) }}>{handle}</div>
      ) : null}

      {music ? <Audio src={staticFile("music/ambient.wav")} volume={(fr) => interpolate(fr, [0, 20, STORY_FRAMES - 40, STORY_FRAMES], [0, musicVol, musicVol, 0], C)} /> : null}
      {voice.map((v, i) => (
        <Sequence key={`v${i}`} from={v.from} durationInFrames={150} layout="none"><Audio src={staticFile(v.src)} volume={1} /></Sequence>
      ))}
      <Sequence from={88} durationInFrames={20} layout="none"><Audio src={staticFile("sfx/pop.wav")} volume={0.5} /></Sequence>
      <Sequence from={170} durationInFrames={30} layout="none"><Audio src={staticFile("sfx/impact.wav")} volume={0.35} /></Sequence>
      <Sequence from={362} durationInFrames={20} layout="none"><Audio src={staticFile("sfx/pop.wav")} volume={0.5} /></Sequence>
      <Sequence from={450} durationInFrames={40} layout="none"><Audio src={staticFile("sfx/ding.wav")} volume={0.45} /></Sequence>
      {Array.from({ length: 30 }).map((_, i) => (
        <Sequence key={i} from={560 + Math.floor(i * 2.2)} durationInFrames={4} layout="none">
          {random(`t${i}`) > 0.35 ? <Audio src={staticFile("sfx/tick.wav")} volume={0.18} /> : null}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
