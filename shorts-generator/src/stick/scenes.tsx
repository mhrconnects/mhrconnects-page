import { interpolate, random } from "remotion";
import { footTravel, gait, keyframes, lerp, mix, STAND, type Body, type Pose, type Pt } from "./skeleton";
import {
  Birds, City, Clouds, Embers, Fog, FH, FW, Grass, GodRays, Lightning, mixHex, Rain, Range, Sky, Stars, Sun, Terrain,
  type Palette,
} from "./world";

export const W = FW;
export const H = FH;
export const G = 1540; // ground level (full-frame y)

export type SceneName = "walk" | "run" | "climb" | "push" | "lift" | "fall" | "rise" | "summit";
export const SCENES: SceneName[] = ["walk", "run", "climb", "push", "lift", "fall", "rise", "summit"];

export type Placed = { b: Body; x: number; y: number };
export const at = (p: Placed, pt: Pt): Pt => ({ x: p.x + pt.x, y: p.y + pt.y });

export type Camera = { zoom: number; dx?: number; dy?: number; rot?: number };

export type Frame = {
  pose: Pose;
  rot?: number;
  x: number;
  ground: (x: number) => number;
  /** Full-screen environment behind everything. */
  world: React.ReactNode;
  /** Terrain and props behind the figure. */
  back?: React.ReactNode;
  /** Effects in front of the figure. */
  front?: React.ReactNode;
  /** Props relative to the placed body, e.g. something held. */
  attach?: (body: Placed) => React.ReactNode;
  trail?: boolean;
  facing?: boolean;
  camera?: Camera;
  /** Where the key light is, for the rim light on the figure. */
  light: Pt;
};

type Ctx = { f: number; d: number; p: Palette; id: (name: string) => string };
type PR = { pose: Pose; rot: number };
const mixPR = (a: PR, b: PR, t: number): PR => ({ pose: mix(a.pose, b.pose, t), rot: lerp(a.rot, b.rot, t) });
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const flat = () => G;

const speedLines = (f: number, color: string) =>
  new Array(14).fill(0).map((_, i) => {
    const y = 950 + random(`sl${i}`) * 520;
    const len = 120 + random(`sll${i}`) * 260;
    const x = FW - ((f * 55 + random(`slx${i}`) * FW) % (FW + 500));
    return <line key={i} x1={x} x2={x + len} y1={y} y2={y} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.3} />;
  });

const dust = (f: number, x: number, y: number, color: string, id: (n: string) => string) =>
  new Array(10).fill(0).map((_, i) => {
    const life = ((f + i * 4) % 34) / 34;
    return (
      <circle key={i} cx={x - 30 - life * 190 - random(`dx${i}`) * 30} cy={y - life * 50 - random(`dy${i}`) * 25}
        r={5 + life * 16} fill={color} opacity={(1 - life) * 0.35} filter={`url(#${id("blur2")})`} />
    );
  });

/* ---------- WALK: golden-hour hills ---------- */
const walk = ({ f, d, p }: Ctx): Frame => {
  const poseAt = (k: number) => gait(k * 0.2);
  const u = footTravel(poseAt, f);
  const ground = (x: number) => G + Math.sin((x + u) / 260) * 14;
  return {
    pose: poseAt(f),
    x: 540,
    ground,
    trail: true,
    light: { x: 760, y: 1180 },
    camera: { zoom: interpolate(f, [0, d], [1.0, 1.07]) },
    world: (
      <>
        <Sky p={p} />
        <GodRays x={760} y={1180} f={f} p={p} opacity={0.5} />
        <Sun x={760} y={1180} r={95} p={p} />
        <Clouds y={700} count={5} color={mixHex(p.horizon, "#ffffff", 0.25)} opacity={0.35} offset={u * 0.08} />
        <Birds f={f} color={p.near} />
        <Range seed="w1" base={1330} amp={260} color={p.far} offset={u * 0.12} blur={2} />
        <Fog y={1300} h={160} color={p.horizon} opacity={0.45} />
        <Range seed="w2" base={1420} amp={200} color={p.mid} offset={u * 0.3} scale={380} rim={p.rim} />
        <Range seed="w3" base={1480} amp={120} color={p.near} offset={u * 0.6} scale={300} />
      </>
    ),
    back: (
      <>
        <Terrain ground={ground} p={p} />
        <Grass ground={ground} offset={u} color={p.ground} f={f} />
      </>
    ),
  };
};

/* ---------- RUN: city at night ---------- */
const run = ({ f, d, p, id }: Ctx): Frame => {
  const poseAt = (k: number) => gait(k * 0.42, 1);
  const u = footTravel(poseAt, f);
  const shake = Math.sin(f * 1.7) * 2;
  return {
    pose: poseAt(f),
    x: 500,
    ground: flat,
    trail: true,
    light: { x: 540, y: 900 },
    camera: { zoom: interpolate(f, [0, d], [1.04, 1.1]), dx: shake, dy: Math.cos(f * 2.1) * 2 },
    world: (
      <>
        <Sky p={p} night={0.55} />
        <Stars f={f} opacity={0.5} />
        <Sun x={540} y={900} r={70} p={p} glow={0.6} />
        <City base={1420} color={mixHex(p.far, "#000000", 0.35)} offset={u * 0.15} seed="c1" tall={1.6} windows={mixHex(p.accent, "#ffffff", 0.3)} />
        <Fog y={1380} h={200} color={p.horizon} opacity={0.35} />
        <City base={1480} color={p.near} offset={u * 0.4} seed="c2" tall={1.0} windows={p.accent} />
        {speedLines(f, "#ffffff")}
      </>
    ),
    back: (
      <>
        <Terrain ground={flat} p={p} />
        {new Array(8).fill(0).map((_, i) => {
          const x = (((i * 180 - u) % 1440) + 1440) % 1440 - 180;
          return <rect key={i} x={x} y={G + 70} width={100} height={10} rx={5} fill={p.rim} opacity={0.35} />;
        })}
      </>
    ),
    front: dust(f, 500, G, p.rim, id),
  };
};

/* ---------- CLIMB: monumental steps into the clouds ---------- */
const STEP_W = 130;
const STEP_H = 70;
const climbPose = (k: number) => {
  const g = gait(k * 0.24, 0.25, 6);
  return { ...g, lk: g.lk * 1.4, rk: g.rk * 1.4 };
};
const climb = ({ f, d, p }: Ctx): Frame => {
  const u = footTravel(climbPose, f);
  const fx = 420;
  const camY = G - 60 + (u * STEP_H) / STEP_W;
  const stepTop = (xw: number) => -Math.floor(xw / STEP_W) * STEP_H;
  const ground = (x: number) => stepTop(x - fx + u) + camY;
  const blocks: React.ReactNode[] = [];
  const first = Math.floor((u - fx) / STEP_W) - 1;
  for (let k = first; k < first + 12; k++) {
    const x = k * STEP_W - u + fx;
    const y = -k * STEP_H + camY;
    blocks.push(
      <g key={k}>
        <rect x={x} y={y} width={STEP_W + 1} height={FH} fill={p.ground} />
        <line x1={x} y1={y} x2={x + STEP_W} y2={y} stroke={p.rim} strokeWidth={3} opacity={0.7} />
      </g>,
    );
  }
  return {
    pose: climbPose(f),
    x: fx,
    ground,
    trail: true,
    light: { x: 900, y: 700 },
    camera: { zoom: interpolate(f, [0, d], [1.08, 1.0]), rot: -2 },
    world: (
      <>
        <Sky p={p} horizonY={1500} />
        <GodRays x={900} y={700} f={f} p={p} opacity={0.6} />
        <Sun x={900} y={700} r={80} p={p} />
        <Clouds y={900} count={6} color={mixHex(p.horizon, "#ffffff", 0.35)} opacity={0.45} offset={u * 0.1} size={1.3} seed="k1" />
        <Range seed="c1" base={1500} amp={380} color={p.far} offset={u * 0.1} blur={2} />
        <Clouds y={1350} count={7} color={mixHex(p.horizon, "#ffffff", 0.2)} opacity={0.55} offset={u * 0.25} size={1.6} seed="k2" />
      </>
    ),
    back: <>{blocks}</>,
  };
};

/* ---------- PUSH: boulder up a windswept slope ---------- */
const SLOPE = Math.tan((16 * Math.PI) / 180);
const pushPose = (k: number): Pose => {
  const g = gait(k * 0.12, 0, 34);
  return { ...g, neck: -20, ls: 44, le: 22, rs: 40, re: 26, lh: g.lh * 0.8, rh: g.rh * 0.8 };
};
const push = ({ f, d, p, id }: Ctx): Frame => {
  const u = footTravel(pushPose, f) / Math.cos(Math.atan(SLOPE));
  const fx = 330;
  const ground = (x: number) => G + 60 - (x - fx) * SLOPE;
  const pose = pushPose(f);
  const R = 165;
  const spin = (u / R) * (180 / Math.PI);
  return {
    pose,
    x: fx,
    ground,
    light: { x: 950, y: 820 },
    camera: { zoom: interpolate(f, [0, d], [1.0, 1.08]), rot: 1.5 },
    world: (
      <>
        <Sky p={p} />
        <GodRays x={950} y={820} f={f} p={p} opacity={0.45} />
        <Sun x={950} y={820} r={85} p={p} />
        <Range seed="p1" base={1250} amp={300} color={p.far} offset={u * 0.1} blur={2} />
        <Fog y={1220} h={200} color={p.horizon} opacity={0.5} />
        <Range seed="p2" base={1380} amp={220} color={p.mid} offset={u * 0.25} rim={p.rim} />
        {new Array(16).fill(0).map((_, i) => {
          const x = FW - (((f * 18 + random(`wd${i}`) * FW) % (FW + 300)));
          const y = 900 + random(`wy${i}`) * 600;
          return <line key={i} x1={x} y1={y} x2={x + 90} y2={y - 8} stroke="#ffffff" strokeWidth={2} opacity={0.18} strokeLinecap="round" />;
        })}
      </>
    ),
    back: <Terrain ground={ground} p={p} />,
    attach: (pl) => {
      const h = at(pl, pl.b.rHand);
      let bx = h.x + R;
      for (let i = 0; i < 6; i++) {
        const cy = ground(bx) - R;
        bx = h.x + Math.sqrt(Math.max(0, R * R - (cy - h.y) ** 2)) - 8;
      }
      const by = ground(bx) - R;
      return (
        <g transform={`translate(${bx} ${by})`}>
          <circle r={R} fill={p.ground} filter={`url(#${id("rimGlowLocal")})`} />
          <g transform={`rotate(${spin})`} stroke={mixHex(p.rim, "#000000", 0.4)} strokeWidth={4} fill="none" opacity={0.5} strokeLinecap="round">
            <path d="M -60 -70 L -20 -20 L -45 45 M 30 -90 L 50 -30 M 20 45 L 75 65" />
          </g>
        </g>
      );
    },
  };
};

/* ---------- LIFT: backlit by a giant sun ---------- */
const lift = ({ f, d, p, id }: Ctx): Frame => {
  const c = ((f / d) * 2) % 1;
  const rack: Pose = { lean: 0, neck: 0, ls: -42, le: -138, rs: 42, re: 138, lh: -14, lk: 6, rh: 14, rk: -6 };
  const dip: Pose = { ...rack, lh: -18, lk: 14, rh: 18, rk: -14 };
  const top: Pose = { lean: 0, neck: 0, ls: -168, le: -4, rs: 168, re: 4, lh: -14, lk: 0, rh: 14, rk: 0 };
  const pose = keyframes(c, [[0, rack], [0.12, dip], [0.2, rack], [0.5, top], [0.78, top], [1, rack]], mix);
  const strain = c > 0.2 && c < 0.5 ? 1 : 0;
  const shake = Math.sin(f * 2.3) * 3 * strain;
  pose.ls += shake;
  pose.rs -= shake;
  const sunY = 1150;
  return {
    pose,
    x: 540,
    ground: flat,
    facing: true,
    light: { x: 540, y: sunY },
    camera: { zoom: interpolate(f, [0, d], [1.0, 1.12]), dy: -20 },
    world: (
      <>
        <Sky p={p} horizonY={1420} />
        <GodRays x={540} y={sunY} f={f} p={p} opacity={0.65} />
        <Sun x={540} y={sunY} r={310} p={p} glow={0.9} />
        <Range seed="l1" base={1440} amp={90} color={p.mid} offset={f * 0.5} scale={300} />
        <Embers f={f} color={p.accent} />
      </>
    ),
    back: (
      <>
        <Terrain ground={flat} p={p} />
        <ellipse cx={540} cy={G + 40} rx={360} ry={26} fill={p.sun} opacity={0.12} filter={`url(#${id("blur6")})`} />
      </>
    ),
    attach: (pl) => {
      const a = at(pl, pl.b.lHand);
      const b = at(pl, pl.b.rHand);
      const plate = (x: number, y: number, dir: number) => (
        <g filter={`url(#${id("rimGlowAbs")})`}>
          <rect x={x + dir * 30 - 20} y={y - 95} width={40} height={190} rx={12} fill={p.ground} />
          <rect x={x + dir * 66 - 13} y={y - 66} width={26} height={132} rx={9} fill={p.ground} />
        </g>
      );
      return (
        <g>
          <line x1={a.x - 120} y1={a.y} x2={b.x + 120} y2={b.y} stroke={p.ground} strokeWidth={12} strokeLinecap="round" filter={`url(#${id("rimGlowAbs")})`} />
          {plate(a.x - 52, a.y, -1)}
          {plate(b.x + 52, b.y, 1)}
        </g>
      );
    },
  };
};

/* ---------- FALL: storm, impact, clouds part ---------- */
const fall = ({ f, d, p }: Ctx): Frame => {
  const t = f / d;
  const runEnd = 0.3;
  const kneel: Pose = { lean: 12, neck: -10, ls: 40, le: 30, rs: 10, re: 20, lh: 85, lk: -85, rh: 0, rk: -92 };
  const down: Pose = { lean: 0, neck: -30, ls: -10, le: 20, rs: 30, re: 30, lh: -10, lk: -10, rh: 10, rk: -30 };
  const pushup: Pose = { lean: 0, neck: -25, ls: 90, le: 0, rs: 90, re: 0, lh: 0, lk: 0, rh: 4, rk: 0 };
  const proud: Pose = { lean: -2, neck: -8, ls: -15, le: 10, rs: 150, re: 30, lh: -6, lk: 0, rh: 6, rk: 0 };
  const moving = t < runEnd + 0.08;
  const travel = footTravel((k) => gait(k * 0.42, 1), Math.min(f, d * runEnd));
  const pr: PR =
    t < runEnd
      ? { pose: gait(f * 0.42, 1), rot: 0 }
      : keyframes<PR>(t, [
          [runEnd, { pose: gait(d * runEnd * 0.42, 1), rot: 0 }],
          [runEnd + 0.1, { pose: down, rot: -85 }],
          [0.5, { pose: down, rot: -88 }],
          [0.6, { pose: pushup, rot: -70 }],
          [0.7, { pose: kneel, rot: 0 }],
          [0.82, { pose: STAND, rot: 0 }],
          [0.9, { pose: proud, rot: 0 }],
        ], mixPR);
  const impact = runEnd + 0.1;
  const flash = clamp01(1 - Math.abs(t - impact) * 25) + clamp01(1 - Math.abs(t - impact - 0.06) * 30) * 0.6;
  const clear = clamp01((t - 0.68) / 0.22);
  const sinceImpact = (t - impact) * d;
  const shake = sinceImpact >= 0 && sinceImpact < 14 ? Math.exp(-sinceImpact / 4) * 14 : 0;
  const storm: Palette = { ...p, skyTop: "#05060a", skyMid: "#141824", horizon: "#2a3040", far: "#1c2130", mid: "#11141c", near: "#090b10" };
  const sp = clear > 0 ? { ...storm, horizon: mixHex(storm.horizon, p.horizon, clear), skyMid: mixHex(storm.skyMid, p.skyMid, clear) } : storm;
  return {
    pose: pr.pose,
    rot: pr.rot,
    x: 520,
    ground: flat,
    trail: moving,
    light: { x: 540, y: 700 },
    camera: { zoom: interpolate(t, [0, impact, 1], [1.02, 1.12, 1.0]), dx: Math.sin(f * 3.1) * shake, dy: Math.cos(f * 2.7) * shake },
    world: (
      <>
        <Sky p={sp} />
        <GodRays x={540} y={700} f={f} p={p} opacity={clear * 0.7} />
        <Sun x={540} y={700} r={70} p={p} glow={clear} />
        <Clouds y={500} count={9} color="#1d2230" opacity={0.9 * (1 - clear * 0.7)} offset={f * 3 + clear * 600} size={1.6} seed="st1" />
        <Clouds y={800} count={7} color="#262c3c" opacity={0.8 * (1 - clear * 0.7)} offset={-f * 2 - clear * 500} size={1.3} seed="st2" />
        <Range seed="f1" base={1350} amp={260} color={sp.far} offset={travel * 0.12} blur={2} />
        <Range seed="f2" base={1440} amp={150} color={sp.mid} offset={travel * 0.3} />
        <Lightning flash={flash} seed={3} />
      </>
    ),
    back: <Terrain ground={flat} p={{ ...p, rim: mixHex("#8890a8", p.rim, clear) }} />,
    front: (
      <>
        <Rain f={f} intensity={1 - clear} />
        {t > impact && t < impact + 0.2
          ? new Array(14).fill(0).map((_, i) => {
              const life = clamp01((t - impact) / 0.2);
              const a = Math.PI + random(`sp${i}`) * Math.PI;
              const dist = 60 + random(`spd${i}`) * 160;
              return <circle key={i} cx={640 + Math.cos(a) * dist * life} cy={G + Math.sin(a) * dist * life * 0.8 + life * life * 120}
                r={3 + random(`spr${i}`) * 4} fill="#cfd8ff" opacity={1 - life} />;
            })
          : null}
      </>
    ),
  };
};

/* ---------- RISE: night to dawn ---------- */
const rise = ({ f, d, p }: Ctx): Frame => {
  const t = f / d;
  const sit: Pose = { lean: 24, neck: 50, ls: 76, le: -70, rs: 80, re: -74, lh: 128, lk: -110, rh: 122, rk: -104 };
  const squat: Pose = { lean: 35, neck: 0, ls: 50, le: 30, rs: 60, re: 30, lh: 95, lk: -110, rh: 90, rk: -105 };
  const tall: Pose = { lean: -4, neck: -14, ls: -20, le: 100, rs: 20, re: 100, lh: -6, lk: 0, rh: 6, rk: 0 };
  const pose = keyframes(t, [[0, sit], [0.3, sit], [0.5, squat], [0.66, STAND], [0.82, tall]], mix);
  const dawn = clamp01((t - 0.2) / 0.65);
  const sunY = lerp(1560, 1120, dawn);
  return {
    pose,
    x: 540,
    ground: flat,
    light: { x: 540, y: sunY },
    camera: { zoom: interpolate(t, [0, 1], [1.15, 1.0]), dy: interpolate(t, [0, 1], [-60, 0]) },
    world: (
      <>
        <Sky p={p} night={1 - dawn} />
        <Stars f={f} opacity={1 - dawn} />
        <GodRays x={540} y={sunY} f={f} p={p} opacity={dawn * 0.7} />
        <Sun x={540} y={sunY} r={120} p={p} glow={dawn} />
        <Range seed="r1" base={1400} amp={240} color={mixHex("#0a0d18", p.far, dawn)} offset={0} blur={2} />
        <Fog y={1390} h={180} color={mixHex("#1a2240", p.horizon, dawn)} opacity={0.5} />
        <Range seed="r2" base={1470} amp={120} color={mixHex("#05070d", p.mid, dawn)} offset={200} rim={dawn > 0.3 ? p.rim : undefined} />
      </>
    ),
    back: <Terrain ground={flat} p={{ ...p, rim: mixHex("#2a3350", p.rim, dawn) }} />,
  };
};

/* ---------- SUMMIT: above the clouds ---------- */
const summit = ({ f, d, p, id }: Ctx): Frame => {
  const t = f / d;
  const peakX = 540;
  const peakY = G - 110;
  const ground = (x: number) => peakY + Math.abs(x - peakX) * 0.9 + (Math.abs(x - peakX) > 60 ? Math.sin(x / 23) * 8 : 0);
  const hold: Pose = { lean: 4, neck: -10, ls: 150, le: 20, rs: 160, re: 10, lh: -10, lk: 0, rh: 10, rk: 0 };
  const plant: Pose = { lean: 18, neck: 0, ls: 60, le: 20, rs: 70, re: 10, lh: -10, lk: -20, rh: 15, rk: -20 };
  const victory: Pose = { lean: -6, neck: -18, ls: 155, le: 5, rs: 205, re: 5, lh: -12, lk: 0, rh: 12, rk: 0 };
  const pose = keyframes(t, [[0, hold], [0.25, hold], [0.35, plant], [0.5, STAND], [0.62, victory]], mix);
  const planted = t >= 0.35;
  const poleX = peakX + 120;
  const poleBase = ground(poleX);
  const wave = (i: number) => Math.sin(f / 4 + i) * 12;
  const burst = clamp01((t - 0.55) / 0.2);
  const flag = (x: number, y: number) => (
    <path d={`M ${x} ${y} C ${x + 50} ${y + wave(0)}, ${x + 90} ${y + 10 + wave(1)}, ${x + 150} ${y + 5 + wave(2)} L ${x + 150} ${y + 90 + wave(2)} C ${x + 90} ${y + 95 + wave(1)}, ${x + 50} ${y + 85 + wave(0)}, ${x} ${y + 80} Z`}
      fill={p.accent} />
  );
  return {
    pose,
    x: peakX - 20,
    ground,
    light: { x: 760, y: 1000 },
    camera: { zoom: interpolate(t, [0, 1], [1.3, 1.0]), dy: interpolate(t, [0, 1], [-120, 0]) },
    world: (
      <>
        <Sky p={p} horizonY={1300} />
        <GodRays x={760} y={1000} f={f} p={p} opacity={0.4 + burst * 0.4} />
        <Sun x={760} y={1000} r={110} p={p} glow={0.7 + burst * 0.3} />
        <Range seed="s1" base={1300} amp={300} color={p.far} offset={f * 0.3} blur={2} jag={0.5} />
        <Clouds y={1420} count={9} color={mixHex(p.horizon, "#ffffff", 0.3)} opacity={0.7} offset={f * 1.2} size={1.6} seed="sea1" />
      </>
    ),
    back: (
      <>
        <Terrain ground={ground} p={p} step={6} />
        {planted ? (
          <g>
            <line x1={poleX} y1={poleBase} x2={poleX} y2={poleBase - 270} stroke={p.ground} strokeWidth={8} strokeLinecap="round" filter={`url(#${id("rimGlowAbs")})`} />
            {flag(poleX, poleBase - 270)}
          </g>
        ) : null}
      </>
    ),
    attach: planted
      ? undefined
      : (pl) => {
          const h = at(pl, pl.b.rHand);
          return (
            <g>
              <line x1={h.x} y1={h.y + 60} x2={h.x} y2={h.y - 210} stroke={p.ground} strokeWidth={8} strokeLinecap="round" filter={`url(#${id("rimGlowAbs")})`} />
              {flag(h.x, h.y - 210)}
            </g>
          );
        },
    front: (
      <>
        <Clouds y={1800} count={7} color={mixHex(p.horizon, "#ffffff", 0.3)} opacity={0.6} offset={f * 2.2} size={1.3} seed="sea2" />
        {burst > 0
          ? new Array(30).fill(0).map((_, i) => {
              const life = Math.min(1, (t - 0.55) * 2.2);
              const a = random(`c${i}`) * Math.PI * 2;
              const dist = 80 + random(`cd${i}`) * 380;
              const x = peakX + Math.cos(a) * dist * life;
              const y = peakY - 260 + Math.sin(a) * dist * life + life * life * 160;
              return <rect key={i} x={x} y={y} width={11} height={20} fill={i % 3 ? p.accent : "#ffffff"} opacity={1 - life * 0.8} transform={`rotate(${f * 12 + i * 30} ${x} ${y})`} />;
            })
          : null}
      </>
    ),
  };
};

export const SCENE_FNS: Record<SceneName, (c: Ctx) => Frame> = { walk, run, climb, push, lift, fall, rise, summit };

/** Picks a scene from the words in a line when the script doesn't name one. */
export const pickScene = (text: string, index: number): SceneName => {
  const t = text.toLowerCase();
  const rules: [RegExp, SceneName][] = [
    [/\b(fail|fall|fell|lost|lose|mistake|knocked)/, "fall"],
    [/\b(top|win|won|summit|success|victory|made it|built|best)/, "summit"],
    [/\b(climb|step|stairs|higher|level|progress|better)/, "climb"],
    [/\b(push|hard|heavy|grind|keep going|anyway|discipline)/, "push"],
    [/\b(strong|strength|lift|gym|weight|train|reps?)\b/, "lift"],
    [/\b(run|fast|chase|race|hurry|sprint|go)\b/, "run"],
    [/\b(rise|start|begin|get up|ready|wake|morning|alarm|save)/, "rise"],
  ];
  const hit = rules.find(([re]) => re.test(t));
  return hit ? hit[1] : (["walk", "climb", "run"] as SceneName[])[index % 3];
};

export { FH, FW };
