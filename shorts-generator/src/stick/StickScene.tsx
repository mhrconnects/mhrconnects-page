import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { G, H, SCENE_FNS, W, type Frame, type Placed, type SceneName } from "./scenes";
import { SIZE, solve, type Body, type Pt } from "./skeleton";

const SCALE = 1.25;

/** Places a solved body so its lowest point rests on the terrain. */
const place = (fr: Frame): Placed => {
  const b = solve(fr.pose, fr.rot ?? 0, SCALE);
  const pts: Pt[] = [b.lFoot, b.rFoot, b.lKnee, b.rKnee, b.lHand, b.rHand, b.hip, { x: b.head.x, y: b.head.y + SIZE.head * SCALE }];
  const hipY = Math.min(...pts.map((p) => fr.ground(fr.x + p.x) - p.y)) - 7;
  return { b, x: fr.x, y: hipY };
};

const Figure: React.FC<{ b: Body; x: number; y: number; opacity?: number; accent: string; glow?: boolean; facing?: boolean }> = ({ b, x, y, opacity = 1, accent, glow, facing }) => {
  const far = facing ? "#ffffff" : "#cfcfcf";
  const farOpacity = facing ? 1 : 0.6;
  const seg = (pts: Pt[]) => pts.map((p) => `${p.x},${p.y}`).join(" ");
  const common = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 15 };
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity} filter={glow ? "url(#figGlow)" : undefined} style={{ color: accent }}>
      {/* far-side limbs, dimmer for depth */}
      <polyline points={seg([b.shoulder, b.lElbow, b.lHand])} stroke={far} {...common} opacity={farOpacity} />
      <polyline points={seg([b.hip, b.lKnee, b.lFoot])} stroke={far} {...common} opacity={farOpacity} />
      <polyline points={seg([b.hip, b.shoulder])} stroke="#ffffff" {...common} strokeWidth={17} />
      <polyline points={seg([b.hip, b.rKnee, b.rFoot])} stroke="#ffffff" {...common} />
      <polyline points={seg([b.shoulder, b.rElbow, b.rHand])} stroke="#ffffff" {...common} />
      <circle cx={b.head.x} cy={b.head.y} r={SIZE.head * SCALE} fill="#ffffff" />
    </g>
  );
};

export const StickScene: React.FC<{ scene: SceneName; frames: number; accent: string }> = ({ scene, frames, accent }) => {
  const f = useCurrentFrame();
  const fn = SCENE_FNS[scene];
  const fr = fn({ f, d: frames, accent });
  const now = place(fr);
  const ghosts = fr.trail ? [6, 3].map((k) => place(fn({ f: Math.max(0, f - k), d: frames, accent }))) : [];

  const enter = interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  const exit = interpolate(f, [frames - 8, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: enter * exit }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", top: 860, left: 0, overflow: "visible" }}>
        <defs>
          <filter id="figGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="blur" />
            <feFlood floodColor={accent} floodOpacity="0.85" />
            <feComposite in2="blur" operator="in" result="glow" />
            <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <linearGradient id="groundFade" x1="0" x2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0" />
            <stop offset="0.2" stopColor={accent} stopOpacity="1" />
            <stop offset="0.8" stopColor={accent} stopOpacity="1" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </linearGradient>
          <radialGradient id="burst">
            <stop offset="0" stopColor={accent} stopOpacity="0.55" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        {fr.back}
        {/* contact shadow */}
        <ellipse cx={now.x} cy={fr.ground(now.x) + 6} rx={90} ry={12} fill="#000000" opacity={0.45} />
        {ghosts.map((g, i) => (
          <Figure key={i} b={g.b} x={g.x} y={g.y} opacity={0.12 + i * 0.1} accent={accent} facing={fr.facing} />
        ))}
        <Figure b={now.b} x={now.x} y={now.y} accent={accent} glow facing={fr.facing} />
        {fr.attach ? fr.attach(now) : null}
        {fr.front}
      </svg>
    </AbsoluteFill>
  );
};

export { G };
