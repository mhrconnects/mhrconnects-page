import { random } from "remotion";
import { gait, keyframes, lerp, mix, STAND, type Body, type Pose, type Pt } from "./skeleton";

export const W = 1080;
export const H = 760;
export const G = 640; // ground level in stage coordinates

export type SceneName = "walk" | "run" | "climb" | "push" | "lift" | "fall" | "rise" | "summit";
export const SCENES: SceneName[] = ["walk", "run", "climb", "push", "lift", "fall", "rise", "summit"];

export type Frame = {
  pose: Pose;
  rot?: number;
  x: number;
  /** Ground height (stage y) under a given stage x. */
  ground: (x: number) => number;
  back?: React.ReactNode;
  front?: React.ReactNode;
  /** Draw short motion trails behind the figure. */
  trail?: boolean;
  /** Front-facing (both sides equally bright, arms mirrored). */
  facing?: boolean;
  /** Props drawn relative to the placed body, e.g. something held in the hands. */
  attach?: (body: Placed) => React.ReactNode;
};

export type Placed = { b: Body; x: number; y: number };
export const at = (p: Placed, pt: Pt): Pt => ({ x: p.x + pt.x, y: p.y + pt.y });

type Ctx = { f: number; d: number; accent: string };
type PR = { pose: Pose; rot: number };
const mixPR = (a: PR, b: PR, t: number): PR => ({ pose: mix(a.pose, b.pose, t), rot: lerp(a.rot, b.rot, t) });

const flat = () => G;
const line = (y = G, opacity = 0.9) => (
  <line x1={60} x2={W - 60} y1={y} y2={y + 0.01} stroke="url(#groundFade)" strokeWidth={5} strokeLinecap="round" opacity={opacity} />
);

/** Ground dashes scrolling left: sells forward motion while the camera follows. */
const dashes = (offset: number, accent: string, y = G) =>
  new Array(9).fill(0).map((_, i) => {
    const x = (((i * 150 - offset) % 1350) + 1350) % 1350 - 135;
    return <line key={i} x1={x} x2={x + 60} y1={y + 26} y2={y + 26} stroke={accent} strokeWidth={4} strokeLinecap="round" opacity={0.35} />;
  });

const hills = (offset: number, accent: string) => (
  <path
    d={`M ${-200 - (offset % 600)} ${G} ${new Array(6).fill(0).map((_, i) => `q 150 -${120 + (i % 2) * 70} 300 0 q 0 0 0 0`).join(" ")}`}
    fill="none" stroke={accent} strokeWidth={3} opacity={0.18}
  />
);

const speedLines = (f: number) =>
  new Array(10).fill(0).map((_, i) => {
    const y = 180 + random(`sl${i}`) * 420;
    const len = 80 + random(`sll${i}`) * 160;
    const x = W - (((f * 38 + random(`slx${i}`) * W) % (W + 400)));
    return <line key={i} x1={x} x2={x + len} y1={y} y2={y} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.25} />;
  });

const dust = (f: number, x: number, y: number, accent: string) =>
  new Array(8).fill(0).map((_, i) => {
    const life = ((f + i * 4) % 32) / 32;
    return (
      <circle key={i} cx={x - 30 - life * 160 - random(`dx${i}`) * 30} cy={y - life * 40 - random(`dy${i}`) * 20}
        r={4 + life * 12} fill={accent} opacity={(1 - life) * 0.3} />
    );
  });

const rays = (cx: number, cy: number, strength: number, accent: string, f: number) => (
  <g opacity={strength}>
    <circle cx={cx} cy={cy} r={260} fill="url(#burst)" style={{ color: accent }} />
    {new Array(16).fill(0).map((_, i) => {
      const a = (i / 16) * Math.PI * 2 + f / 90;
      return (
        <line key={i} x1={cx + Math.cos(a) * 140} y1={cy + Math.sin(a) * 140} x2={cx + Math.cos(a) * 420} y2={cy + Math.sin(a) * 420}
          stroke={accent} strokeWidth={i % 2 ? 3 : 7} strokeLinecap="round" opacity={0.35} />
      );
    })}
  </g>
);

const walk = ({ f, accent }: Ctx): Frame => ({
  pose: gait(f * 0.2),
  x: 540,
  ground: flat,
  trail: true,
  back: <>{hills(f * 1.5, accent)}{line()}{dashes(f * 6, accent)}</>,
});

const run = ({ f, accent }: Ctx): Frame => ({
  pose: gait(f * 0.42, 1),
  x: 540,
  ground: flat,
  trail: true,
  back: <>{hills(f * 4, accent)}{speedLines(f)}{line()}{dashes(f * 20, accent)}</>,
  front: dust(f, 540, G, accent),
});

const STEP_W = 120;
const STEP_H = 62;
const climb = ({ f, accent }: Ctx): Frame => {
  const u = f * 3.2; // world x travelled
  const fx = 440;
  // Camera follows: world (xw, yw) -> stage (xw - u + fx, yw + G + u * slope)
  const camY = G - 40 + (u * STEP_H) / STEP_W;
  const stepTop = (xw: number) => -Math.floor(xw / STEP_W) * STEP_H;
  const pts: string[] = [];
  const first = Math.floor((u - fx) / STEP_W) - 1;
  for (let k = first; k < first + 14; k++) {
    pts.push(`${k * STEP_W - u + fx},${-k * STEP_H + camY}`, `${(k + 1) * STEP_W - u + fx},${-k * STEP_H + camY}`);
  }
  return {
    pose: (() => { const p = gait(f * 0.24, 0.25, 6); return { ...p, lk: p.lk * 1.4, rk: p.rk * 1.4 }; })(),
    x: fx,
    ground: (x) => stepTop(x - fx + u) + camY,
    trail: true,
    back: <polyline points={pts.join(" ")} fill="none" stroke={accent} strokeWidth={6} strokeLinejoin="round" opacity={0.85} />,
  };
};

const SLOPE = Math.tan((14 * Math.PI) / 180);
const push = ({ f, accent }: Ctx): Frame => {
  const u = f * 1.6;
  const fx = 380;
  const ground = (x: number) => G + 40 - (x - fx) * SLOPE;
  const p = gait(f * 0.12, 0, 34);
  const pose: Pose = { ...p, neck: -20, ls: 44, le: 22, rs: 40, re: 26, lh: p.lh * 0.8, rh: p.rh * 0.8 };
  const R = 125;
  const spin = (u / R) * (180 / Math.PI);
  return {
    pose,
    x: fx,
    ground,
    back: (
      <>
        <line x1={0} y1={ground(0)} x2={W} y2={ground(W)} stroke={accent} strokeWidth={5} opacity={0.85} />
        {new Array(8).fill(0).map((_, i) => {
          const x = ((i * 160 - u) % 1280 + 1280) % 1280 - 100;
          return <line key={i} x1={x} y1={ground(x) + 24} x2={x + 50} y2={ground(x + 50) + 24} stroke={accent} strokeWidth={4} strokeLinecap="round" opacity={0.3} />;
        })}
      </>
    ),
    attach: (pl) => {
      const h = at(pl, pl.b.rHand);
      // Boulder rests on the slope and touches the hand
      let bx = h.x + R;
      for (let i = 0; i < 6; i++) {
        const cy = ground(bx) - R;
        bx = h.x + Math.sqrt(Math.max(0, R * R - (cy - h.y) ** 2)) - 6;
      }
      const by = ground(bx) - R;
      return (
        <g transform={`translate(${bx} ${by}) rotate(${spin})`}>
          <circle r={R} fill="#141414" stroke={accent} strokeWidth={6} />
          <path d="M -55 -65 L -15 -15 L -40 40 M 25 -80 L 45 -25 M 15 40 L 65 60" stroke={accent} strokeWidth={5} fill="none" opacity={0.6} strokeLinecap="round" />
        </g>
      );
    },
  };
};

const lift = ({ f, d, accent }: Ctx): Frame => {
  const reps = 2;
  const c = ((f / d) * reps) % 1;
  // Front view: left limbs mirror the right ones
  const rack: Pose = { lean: 0, neck: 0, ls: -42, le: -138, rs: 42, re: 138, lh: -14, lk: 6, rh: 14, rk: -6 };
  const dip: Pose = { ...rack, lh: -18, lk: 14, rh: 18, rk: -14 };
  const top: Pose = { lean: 0, neck: 0, ls: -168, le: -4, rs: 168, re: 4, lh: -14, lk: 0, rh: 14, rk: 0 };
  const pose = keyframes(c, [[0, rack], [0.12, dip], [0.2, rack], [0.5, top], [0.78, top], [1, rack]], mix);
  const strain = c > 0.2 && c < 0.5 ? 1 : 0;
  const shake = Math.sin(f * 2.3) * 3 * strain;
  pose.ls += shake;
  pose.rs -= shake;
  return {
    pose,
    x: 540,
    ground: flat,
    facing: true,
    back: <>{line()}</>,
    attach: (pl) => {
      const a = at(pl, pl.b.lHand);
      const b = at(pl, pl.b.rHand);
      const plate = (x: number, y: number, dir: number) => (
        <g>
          <rect x={x + dir * 30 - 18} y={y - 85} width={36} height={170} rx={10} fill="#151515" stroke={accent} strokeWidth={6} />
          <rect x={x + dir * 62 - 12} y={y - 60} width={24} height={120} rx={8} fill="#151515" stroke={accent} strokeWidth={5} />
        </g>
      );
      return (
        <g>
          <line x1={a.x - 110} y1={a.y} x2={b.x + 110} y2={b.y} stroke="#e8e8e8" strokeWidth={10} strokeLinecap="round" />
          {plate(a.x - 50, a.y, -1)}
          {plate(b.x + 50, b.y, 1)}
          {strain ? (
            <g stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.7}>
              <line x1={pl.x - 70} y1={pl.y + pl.b.head.y - 30} x2={pl.x - 95} y2={pl.y + pl.b.head.y - 45} />
              <line x1={pl.x + 70} y1={pl.y + pl.b.head.y - 30} x2={pl.x + 95} y2={pl.y + pl.b.head.y - 45} />
            </g>
          ) : null}
        </g>
      );
    },
  };
};

const fall = ({ f, d, accent }: Ctx): Frame => {
  const t = f / d;
  const runEnd = 0.3;
  const kneel: Pose = { lean: 12, neck: -10, ls: 40, le: 30, rs: 10, re: 20, lh: 85, lk: -85, rh: 0, rk: -92 };
  const down: Pose = { lean: 0, neck: -30, ls: -10, le: 20, rs: 30, re: 30, lh: -10, lk: -10, rh: 10, rk: -30 };
  const pushup: Pose = { lean: 0, neck: -25, ls: 90, le: 0, rs: 90, re: 0, lh: 0, lk: 0, rh: 4, rk: 0 };
  const proud: Pose = { lean: -2, neck: -8, ls: -15, le: 10, rs: 150, re: 30, lh: -6, lk: 0, rh: 6, rk: 0 };
  const moving = t < runEnd + 0.08;
  const offset = Math.min(f, d * (runEnd + 0.08)) * 20;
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
  return {
    pose: pr.pose,
    rot: pr.rot,
    x: 520,
    ground: flat,
    trail: moving,
    back: <>{moving ? speedLines(f) : null}{line()}{dashes(offset, accent)}</>,
    front: t > runEnd + 0.08 && t < runEnd + 0.25 ? dust(f, 700, G, accent) : null,
  };
};

const rise = ({ f, d, accent }: Ctx): Frame => {
  const t = f / d;
  const sit: Pose = { lean: 24, neck: 50, ls: 76, le: -70, rs: 80, re: -74, lh: 128, lk: -110, rh: 122, rk: -104 };
  const squat: Pose = { lean: 35, neck: 0, ls: 50, le: 30, rs: 60, re: 30, lh: 95, lk: -110, rh: 90, rk: -105 };
  const tall: Pose = { lean: -4, neck: -14, ls: -20, le: 100, rs: 20, re: 100, lh: -6, lk: 0, rh: 6, rk: 0 };
  const pose = keyframes(t, [[0, sit], [0.3, sit], [0.5, squat], [0.66, STAND], [0.82, tall]], mix);
  const light = Math.max(0, Math.min(1, (t - 0.4) / 0.4));
  return {
    pose,
    x: 540,
    ground: flat,
    back: <>{rays(540, G - 230, light, accent, f)}{line()}</>,
  };
};

const summit = ({ f, d, accent }: Ctx): Frame => {
  const t = f / d;
  const peakX = 540;
  const peakY = G - 120;
  const ground = (x: number) => peakY + Math.abs(x - peakX) * 0.9;
  const hold: Pose = { lean: 4, neck: -10, ls: 150, le: 20, rs: 160, re: 10, lh: -10, lk: 0, rh: 10, rk: 0 };
  const plant: Pose = { lean: 18, neck: 0, ls: 60, le: 20, rs: 70, re: 10, lh: -10, lk: -20, rh: 15, rk: -20 };
  const victory: Pose = { lean: -6, neck: -18, ls: 155, le: 5, rs: 205, re: 5, lh: -12, lk: 0, rh: 12, rk: 0 };
  const pose = keyframes(t, [[0, hold], [0.25, hold], [0.35, plant], [0.5, STAND], [0.62, victory]], mix);
  const planted = t >= 0.35;
  const poleX = peakX + 120;
  const poleBase = ground(poleX);
  const wave = (i: number) => Math.sin(f / 4 + i) * 12;
  const burst = Math.max(0, Math.min(1, (t - 0.55) / 0.2));
  return {
    pose,
    x: peakX - 20,
    ground,
    back: (
      <>
        {rays(peakX, peakY - 150, burst, accent, f)}
        <path d={`M 0 ${ground(0)} L ${peakX} ${peakY} L ${W} ${ground(W)}`} fill="#000000" fillOpacity={0.35} stroke={accent} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M ${peakX - 90} ${peakY + 81} l 40 -10 l 25 20 l 25 -18 l 40 8`} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.5} />
        {planted ? (
          <g>
            <line x1={poleX} y1={poleBase} x2={poleX} y2={poleBase - 260} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />
            <path
              d={`M ${poleX} ${poleBase - 260} C ${poleX + 50} ${poleBase - 260 + wave(0)}, ${poleX + 90} ${poleBase - 250 + wave(1)}, ${poleX + 140} ${poleBase - 255 + wave(2)} L ${poleX + 140} ${poleBase - 175 + wave(2)} C ${poleX + 90} ${poleBase - 170 + wave(1)}, ${poleX + 50} ${poleBase - 180 + wave(0)}, ${poleX} ${poleBase - 180} Z`}
              fill={accent}
            />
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
              <line x1={h.x} y1={h.y + 60} x2={h.x} y2={h.y - 200} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />
              <path d={`M ${h.x} ${h.y - 200} q 70 ${wave(0)} 140 ${wave(1)} l 0 80 q -70 ${wave(2)} -140 0 z`} fill={accent} />
            </g>
          );
        },
    front: burst > 0
      ? new Array(24).fill(0).map((_, i) => {
          const life = Math.min(1, (t - 0.55) * 2.2);
          const a = random(`c${i}`) * Math.PI * 2;
          const dist = 80 + random(`cd${i}`) * 300;
          return (
            <rect key={i} x={peakX + Math.cos(a) * dist * life} y={peakY - 200 + Math.sin(a) * dist * life + life * life * 120}
              width={10} height={18} fill={i % 3 ? accent : "#ffffff"} opacity={1 - life * 0.8}
              transform={`rotate(${f * 12 + i * 30} ${peakX + Math.cos(a) * dist * life} ${peakY - 200 + Math.sin(a) * dist * life + life * life * 120})`} />
          );
        })
      : null,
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
