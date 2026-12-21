import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { THEMES, type ShortProps } from "../types";
import { FH, FW, SCENE_FNS, type Frame, type Placed, type SceneName } from "./scenes";
import { SIZE, solve, type Body, type Pt } from "./skeleton";
import { Filters, palette } from "./world";

const SCALE = 1.4;

/** Places a solved body so its lowest point rests on the terrain. */
const place = (fr: Frame): Placed => {
  const b = solve(fr.pose, fr.rot ?? 0, SCALE);
  const pts: Pt[] = [b.lFoot, b.rFoot, b.lKnee, b.rKnee, b.lHand, b.rHand, b.hip, { x: b.head.x, y: b.head.y + SIZE.head * SCALE }];
  const hipY = Math.min(...pts.map((p) => fr.ground(fr.x + p.x) - p.y)) - 8;
  return { b, x: fr.x, y: hipY };
};

/** Tapered limb segment: a capsule wider at `a` than at `b`. */
const capsule = (a: Pt, b: Pt, ra: number, rb: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return `M ${a.x + nx * ra} ${a.y + ny * ra} L ${b.x + nx * rb} ${b.y + ny * rb} A ${rb} ${rb} 0 0 0 ${b.x - nx * rb} ${b.y - ny * rb} L ${a.x - nx * ra} ${a.y - ny * ra} A ${ra} ${ra} 0 0 0 ${a.x + nx * ra} ${a.y + ny * ra} Z`;
};

const Silhouette: React.FC<{ b: Body; fill: string; facing?: boolean; rot: number }> = ({ b, fill, facing, rot }) => {
  const s = SCALE;
  const neckTop = { x: b.shoulder.x + (b.head.x - b.shoulder.x) * 0.45, y: b.shoulder.y + (b.head.y - b.shoulder.y) * 0.45 };
  const foot = (knee: Pt, ft: Pt, dir: number) => {
    const ang = facing ? 0 : (Math.atan2(ft.y - knee.y, ft.x - knee.x) * 180) / Math.PI - 90;
    return <ellipse cx={ft.x + (facing ? dir * 6 : 9) * s} cy={ft.y - 2} rx={(facing ? 10 : 17) * s} ry={7 * s} transform={`rotate(${ang + (facing ? 0 : rot * 0)} ${ft.x} ${ft.y})`} />;
  };
  return (
    <g fill={fill}>
      <path d={capsule(b.shoulder, b.lElbow, 8.5 * s, 7 * s)} />
      <path d={capsule(b.lElbow, b.lHand, 7 * s, 5.5 * s)} />
      <circle cx={b.lHand.x} cy={b.lHand.y} r={8 * s} />
      <path d={capsule(b.hip, b.lKnee, 12 * s, 9 * s)} />
      <path d={capsule(b.lKnee, b.lFoot, 9 * s, 6.5 * s)} />
      {foot(b.lKnee, b.lFoot, -1)}
      <path d={capsule(b.hip, b.shoulder, 13 * s, 16 * s)} />
      <path d={capsule(b.shoulder, neckTop, 6 * s, 6 * s)} />
      <circle cx={b.head.x} cy={b.head.y} r={SIZE.head * s} />
      <path d={capsule(b.hip, b.rKnee, 12 * s, 9 * s)} />
      <path d={capsule(b.rKnee, b.rFoot, 9 * s, 6.5 * s)} />
      {foot(b.rKnee, b.rFoot, 1)}
      <path d={capsule(b.shoulder, b.rElbow, 8.5 * s, 7 * s)} />
      <path d={capsule(b.rElbow, b.rHand, 7 * s, 5.5 * s)} />
      <circle cx={b.rHand.x} cy={b.rHand.y} r={8 * s} />
    </g>
  );
};

/** Backlit hero: one silhouette, lit by the "hero" filter (rim edge + halo). */
const Hero: React.FC<{ pl: Placed; rim: string; body: string; facing?: boolean; rot: number; ghost?: number }> = ({ pl, rim, body, facing, rot, ghost }) => (
  <g transform={`translate(${pl.x} ${pl.y})`} opacity={ghost ?? 1} filter={ghost === undefined ? "url(#hero)" : undefined}>
    <Silhouette b={pl.b} fill={ghost === undefined ? body : rim} facing={facing} rot={rot} />
  </g>
);

export const StickScene: React.FC<{ scene: SceneName; frames: number; theme: ShortProps["theme"] }> = ({ scene, frames, theme }) => {
  const f = useCurrentFrame();
  const p = palette(theme);
  const fn = SCENE_FNS[scene];
  const fr = fn({ f, d: frames, p });
  const now = place(fr);
  const ghosts = fr.trail ? [6, 3].map((k) => place(fn({ f: Math.max(0, f - k), d: frames, p }))) : [];

  const Lx = fr.light.x - now.x;
  const Ly = fr.light.y - (now.y - 120);
  const Ll = Math.hypot(Lx, Ly) || 1;
  const lightDir = { dx: (Lx / Ll) * 5, dy: (Ly / Ll) * 5 };

  // Camera rig, centred on the hero
  const cam = fr.camera ?? { zoom: 1 };
  const rot = cam.rot ?? 0;
  const zoom = Math.max(cam.zoom, 1 + Math.abs(rot) * 0.035);
  const focus = { x: now.x, y: now.y - 150 };
  const camT = `translate(${focus.x + (cam.dx ?? 0)} ${focus.y + (cam.dy ?? 0)}) scale(${zoom}) rotate(${rot}) translate(${-focus.x} ${-focus.y})`;

  // In: zoom-blur settle. Out: blur + exposure push into the light-leak cut.
  const inP = interpolate(f, [0, 9], [0, 1], { extrapolateRight: "clamp" });
  const outP = interpolate(f, [frames - 7, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const blur = (1 - inP) * 12 + outP * 10;
  const scale = 1 + (1 - inP) * 0.12 + outP * 0.06;

  return (
    <AbsoluteFill
      style={{
        filter: blur > 0.05 ? `blur(${blur}px) brightness(${1 + outP * 0.5})` : undefined,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
      }}
    >
      <svg width={FW} height={FH} viewBox={`0 0 ${FW} ${FH}`} style={{ position: "absolute", inset: 0 }}>
        <Filters rim={p.rim} light={lightDir} />
        <g transform={camT}>
          {fr.world}
          {fr.back}
          <ellipse cx={now.x} cy={fr.ground(now.x) + 4} rx={110} ry={14} fill="#000000" opacity={0.55} filter="url(#blur4)" />
          {ghosts.map((g, i) => (
            <Hero key={i} pl={g} rim={p.rim} body={p.ground} facing={fr.facing} rot={fr.rot ?? 0} ghost={0.08 + i * 0.08} />
          ))}
          <Hero pl={now} rim={p.rim} body={p.ground} facing={fr.facing} rot={fr.rot ?? 0} />
          {fr.attach ? fr.attach(now) : null}
          {fr.front}
        </g>
      </svg>
      {/* Grade: top shade for caption legibility, vignette, warm bloom */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.25) 30%, rgba(0,0,0,0) 48%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ background: THEMES[theme].accent, mixBlendMode: "soft-light", opacity: 0.12 }} />
    </AbsoluteFill>
  );
};
