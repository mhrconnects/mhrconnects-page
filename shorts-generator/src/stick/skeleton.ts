/**
 * Stick-figure skeleton with forward kinematics.
 * Angles are in degrees. Limb angle 0 = pointing straight down, positive = toward
 * the direction the figure faces (+x). Torso `lean` 0 = upright, positive = lean forward.
 * Knees bend with negative values, elbows with positive ones.
 */
export type Pose = {
  lean: number;
  neck: number;
  ls: number; le: number; // left shoulder / elbow (far side)
  rs: number; re: number; // right shoulder / elbow (near side)
  lh: number; lk: number; // left hip / knee
  rh: number; rk: number; // right hip / knee
};

export type Pt = { x: number; y: number };

export const SIZE = { torso: 112, upper: 58, fore: 56, thigh: 74, shin: 74, head: 30, neck: 12 };

export const STAND: Pose = { lean: 0, neck: 0, ls: -8, le: 8, rs: 8, re: 8, lh: -4, lk: 0, rh: 4, rk: 0 };

const rad = (d: number) => (d * Math.PI) / 180;
const down = (a: number, len: number): Pt => ({ x: Math.sin(rad(a)) * len, y: Math.cos(rad(a)) * len });
const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });

export type Body = {
  hip: Pt; shoulder: Pt; head: Pt;
  lElbow: Pt; lHand: Pt; rElbow: Pt; rHand: Pt;
  lKnee: Pt; lFoot: Pt; rKnee: Pt; rFoot: Pt;
};

/** Joint positions with the hip at (0,0). `rot` spins the whole body around the hip. */
export const solve = (p: Pose, rot = 0, s = 1): Body => {
  const r = (a: number) => a + rot;
  const hip = { x: 0, y: 0 };
  const up = (a: number, len: number) => down(r(a) + 180, len * s);
  const shoulder = add(hip, up(-p.lean, SIZE.torso));
  const head = add(shoulder, up(-p.lean - p.neck, SIZE.neck + SIZE.head));
  const arm = (sh: number, el: number) => {
    const elbow = add(shoulder, down(r(sh + p.lean), SIZE.upper * s));
    return [elbow, add(elbow, down(r(sh + p.lean + el), SIZE.fore * s))];
  };
  const leg = (h: number, k: number) => {
    const knee = add(hip, down(r(h), SIZE.thigh * s));
    return [knee, add(knee, down(r(h + k), SIZE.shin * s))];
  };
  const [lElbow, lHand] = arm(p.ls, p.le);
  const [rElbow, rHand] = arm(p.rs, p.re);
  const [lKnee, lFoot] = leg(p.lh, p.lk);
  const [rKnee, rFoot] = leg(p.rh, p.rk);
  return { hip, shoulder, head, lElbow, lHand, rElbow, rHand, lKnee, lFoot, rKnee, rFoot };
};

/** Lowest point of the body (largest y), so it can be stood on the ground. */
export const lowest = (b: Body, s = 1) =>
  Math.max(b.lFoot.y, b.rFoot.y, b.lKnee.y, b.rKnee.y, b.lHand.y, b.rHand.y, b.head.y + SIZE.head * s, b.hip.y);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: Pose, b: Pose, t: number): Pose => {
  const o = {} as Pose;
  (Object.keys(a) as (keyof Pose)[]).forEach((k) => (o[k] = lerp(a[k], b[k], t)));
  return o;
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Pose keyframes: [[time 0..1, pose], ...] with smooth easing between them. */
export const keyframes = <T>(t: number, keys: [number, T][], blend: (a: T, b: T, t: number) => T): T => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i];
    const [t1, b] = keys[i + 1];
    if (t <= t1) return blend(a, b, ease((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
};

/** Walk / run cycle. phase in radians; amount 0..1 from walk to sprint. */
export const gait = (phase: number, amount = 0, lean = 0): Pose => {
  const swing = lerp(28, 50, amount);
  const s = Math.sin(phase);
  const legKnee = (ph: number) => -6 - lerp(45, 100, amount) * Math.max(0, Math.sin(ph + 1.4));
  return {
    lean: lean + lerp(4, 16, amount),
    neck: -lerp(2, 8, amount),
    ls: -swing * 0.9 * s, le: lerp(20, 95, amount),
    rs: swing * 0.9 * s, re: lerp(20, 95, amount),
    lh: swing * s, lk: legKnee(phase),
    rh: -swing * s, rk: legKnee(phase + Math.PI),
  };
};

/** On-screen size of the figure. */
export const FIG_SCALE = 1.7;

/**
 * How far the ground must scroll so the planted foot stays locked in place
 * (no skating). Sums the backward motion of the lower foot frame by frame.
 */
export const footTravel = (poseAt: (k: number) => Pose, f: number, scale = FIG_SCALE): number => {
  let u = 0;
  let prev = solve(poseAt(0), 0, scale);
  for (let k = 1; k <= Math.floor(f); k++) {
    const cur = solve(poseAt(k), 0, scale);
    const left = cur.lFoot.y >= cur.rFoot.y;
    const dx = left ? prev.lFoot.x - cur.lFoot.x : prev.rFoot.x - cur.rFoot.x;
    u += Math.max(0, dx);
    prev = cur;
  }
  return u;
};
