import { interpolate } from "remotion";

export type Pose = {
  x: number; // feet centre
  y: number; // ground line
  walk?: number; // walk phase in radians (0 = standing)
  stride?: number; // 0..1 how much the legs swing
  armsUp?: number; // 0..1 cheer
  shrug?: number; // 0..1
  slump?: number; // 0..1 sad posture
  headTilt?: number; // degrees
  facing?: 1 | -1;
  bounce?: number; // px lift
  color?: string;
  accent?: string; // small scarf colour
};

const deg = (d: number) => (d * Math.PI) / 180;

/** Minimal stick figure drawn in SVG, posed procedurally. Height ~270px. */
export const Figure: React.FC<Pose> = ({
  x, y, walk = 0, stride = 1, armsUp = 0, shrug = 0, slump = 0, headTilt = 0, facing = 1,
  bounce = 0, color = "#E8E8EA", accent,
}) => {
  const S = 4; // stroke
  const leg = 105;
  const torso = 100;
  const swing = Math.sin(walk) * 28 * stride;
  const bob = Math.abs(Math.sin(walk)) * 6 * stride;
  const hipY = -leg + bob * 0.3 - bounce;
  const lean = 6 * stride * (walk ? 1 : 0) + slump * 10;
  const shoulder = { x: Math.sin(deg(lean)) * torso, y: hipY - Math.cos(deg(lean)) * torso };
  const head = { x: shoulder.x + Math.sin(deg(lean + headTilt)) * 34, y: shoulder.y - 34 - slump * -6 };

  const limb = (ox: number, oy: number, angle: number, len: number, bend = 0) => {
    const kx = ox + Math.sin(deg(angle)) * len * 0.5;
    const ky = oy + Math.cos(deg(angle)) * len * 0.5;
    const fx = kx + Math.sin(deg(angle + bend)) * len * 0.5;
    const fy = ky + Math.cos(deg(angle + bend)) * len * 0.5;
    return `M${ox},${oy} L${kx},${ky} L${fx},${fy}`;
  };

  // legs
  const stance = 7 * (1 - Math.min(1, Math.abs(swing) / 10)); // slight A-stance when standing
  const legL = limb(0, hipY, swing - stance, leg - bob * 0.3, swing < 0 ? -swing * 0.6 : 0);
  const legR = limb(0, hipY, -swing + stance, leg - bob * 0.3, -swing < 0 ? swing * 0.6 : 0);
  // arms: walking swing, shrug (elbows out, hands up), cheer (straight up)
  const armBase = 12 - slump * 8;
  // shrug: upper arms out to the sides, forearms up, palms open
  const aL = interpolate(armsUp, [0, 1], [interpolate(shrug, [0, 1], [-swing * 0.9 - armBase, -62]), -160]);
  const aR = interpolate(armsUp, [0, 1], [interpolate(shrug, [0, 1], [swing * 0.9 + armBase, 62]), 160]);
  const bendL = interpolate(shrug, [0, 1], [-8, -88]);
  const bendR = interpolate(shrug, [0, 1], [8, 88]);
  const armL = limb(shoulder.x, shoulder.y + 8, aL, 92, armsUp ? 0 : bendL);
  const armR = limb(shoulder.x, shoulder.y + 8, aR, 92, armsUp ? 0 : bendR);

  return (
    <svg
      width={400}
      height={420}
      viewBox="-200 -360 400 420"
      style={{ position: "absolute", left: x - 200, top: y - 360, overflow: "visible", transform: `scaleX(${facing})` }}
    >
      <ellipse cx={0} cy={2} rx={46} ry={8} fill="rgba(0,0,0,0.55)" />
      <g stroke={color} strokeWidth={S} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={legL} />
        <path d={legR} />
        <path d={`M0,${hipY} L${shoulder.x},${shoulder.y}`} />
        <path d={armL} />
        <path d={armR} />
      </g>

      <circle cx={head.x} cy={head.y} r={24} fill={color} stroke={accent ?? "none"} strokeWidth={accent ? 5 : 0} style={accent ? { filter: `drop-shadow(0 0 10px ${accent})` } : undefined} />
    </svg>
  );
};
