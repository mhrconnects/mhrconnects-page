/**
 * Cinematic environment layers for the stick-figure scenes. Everything is in
 * full-frame coordinates (1080 x 1920). `offset` values scroll layers for parallax.
 */
import { noise2D } from "@remotion/noise";
import { createContext, useContext } from "react";
import { random } from "remotion";
import { THEMES, type ShortProps } from "../types";

/** Each scene instance prefixes its SVG ids, so two scenes can cross-fade without clashing. */
export const SvgIdContext = createContext("s0-");
export const useSvgId = () => {
  const prefix = useContext(SvgIdContext);
  return (name: string) => `${prefix}${name}`;
};

export const FW = 1080;
export const FH = 1920;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};

export type Palette = {
  skyTop: string; skyMid: string; horizon: string; sun: string; accent: string;
  far: string; mid: string; near: string; ground: string; rim: string;
};

export const palette = (theme: ShortProps["theme"]): Palette => {
  const t = THEMES[theme];
  return {
    skyTop: mixHex(t.from, "#000000", 0.2),
    skyMid: t.via,
    horizon: t.to,
    sun: mixHex(t.accent, "#ffffff", 0.45),
    accent: t.accent,
    far: mixHex(t.to, t.via, 0.55),
    mid: mixHex(t.via, t.from, 0.45),
    near: mixHex(t.from, "#000000", 0.45),
    ground: "#040406",
    rim: mixHex(t.accent, "#ffffff", 0.2),
  };
};

export const Sky: React.FC<{ p: Palette; horizonY?: number; night?: number }> = ({ p, horizonY = 1350, night = 0 }) => {
  const id = useSvgId();
  const top = mixHex(p.skyTop, "#02030a", night);
  const mid = mixHex(p.skyMid, "#070b1c", night);
  const hor = mixHex(p.horizon, "#16203f", night);
  return (
    <>
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset={(horizonY * 0.55) / FH} stopColor={mid} />
          <stop offset={horizonY / FH} stopColor={hor} />
          <stop offset="1" stopColor={hor} />
        </linearGradient>
      </defs>
      <rect width={FW} height={FH} fill={`url(#${id("sky")})`} />
    </>
  );
};

export const Stars: React.FC<{ f: number; opacity: number }> = ({ f, opacity }) => (
  <g opacity={opacity}>
    {new Array(120).fill(0).map((_, i) => (
      <circle key={i} cx={random(`stx${i}`) * FW} cy={random(`sty${i}`) * 1250} r={0.8 + random(`str${i}`) ** 4 * 3}
        fill="#ffffff" opacity={0.35 + 0.65 * Math.abs(Math.sin(f / 18 + i))} />
    ))}
  </g>
);

export const Sun: React.FC<{ x: number; y: number; r: number; p: Palette; glow?: number }> = ({ x, y, r, p, glow = 1 }) => {
  const id = useSvgId();
  return (
  <g>
    <defs>
      <radialGradient id={id("bloom")}>
        <stop offset="0" stopColor={p.sun} stopOpacity={0.9 * glow} />
        <stop offset="0.25" stopColor={p.accent} stopOpacity={0.45 * glow} />
        <stop offset="1" stopColor={p.accent} stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r * 6} fill={`url(#${id("bloom")})`} />
    <circle cx={x} cy={y} r={r} fill={p.sun} />
    <circle cx={x} cy={y} r={r * 0.82} fill="#ffffff" opacity={0.55} />
  </g>
  );
};

export const GodRays: React.FC<{ x: number; y: number; f: number; p: Palette; opacity?: number }> = ({ x, y, f, p, opacity = 0.5 }) => {
  const id = useSvgId();
  return (
  <g opacity={opacity} style={{ mixBlendMode: "screen" }} filter={`url(#${id("soft")})`}>
    {new Array(9).fill(0).map((_, i) => {
      const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(f / 70 + i) * 0.04;
      const w = 0.05 + random(`gr${i}`) * 0.07;
      const L = 2200;
      return (
        <path key={i}
          d={`M ${x} ${y} L ${x + Math.cos(a - w) * L} ${y + Math.sin(a - w) * L} L ${x + Math.cos(a + w) * L} ${y + Math.sin(a + w) * L} Z`}
          fill={p.sun} opacity={0.08 + random(`gro${i}`) * 0.12} />
      );
    })}
    {new Array(9).fill(0).map((_, i) => {
      const a = Math.PI / 2 + (i - 4) * 0.3;
      const L = 2200;
      return (
        <path key={`d${i}`} d={`M ${x} ${y} L ${x + Math.cos(a - 0.05) * L} ${y + Math.sin(a - 0.05) * L} L ${x + Math.cos(a + 0.05) * L} ${y + Math.sin(a + 0.05) * L} Z`}
          fill={p.sun} opacity={0.05} />
      );
    })}
  </g>
  );
};

/** A mountain range silhouette from layered noise. */
export const Range: React.FC<{ seed: string; base: number; amp: number; color: string; offset: number; scale?: number; jag?: number; blur?: number; rim?: string }> = ({
  seed, base, amp, color, offset, scale = 520, jag = 0.25, blur = 0, rim,
}) => {
  const id = useSvgId();
  const pts: string[] = [];
  for (let x = -40; x <= FW + 40; x += 20) {
    const wx = x + offset;
    const n = 0.55 + 0.45 * noise2D(seed, wx / scale, 0) + jag * noise2D(`${seed}j`, wx / (scale / 5), 1);
    pts.push(`${x},${base - amp * Math.max(0, n)}`);
  }
  const d = `M -40 ${FH} L ${pts.join(" L ")} L ${FW + 40} ${FH} Z`;
  return (
    <g filter={blur ? `url(#${id(`blur${blur}`)})` : undefined}>
      <path d={d} fill={color} />
      {rim ? <path d={`M ${pts.join(" L ")}`} fill="none" stroke={rim} strokeWidth={2.5} opacity={0.55} /> : null}
    </g>
  );
};

export const Fog: React.FC<{ y: number; h: number; color: string; opacity: number }> = ({ y, h, color, opacity }) => {
  const id = useSvgId();
  return (
  <g>
    <defs>
      <linearGradient id={id(`fog${y}`)} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity={0} />
        <stop offset="0.5" stopColor={color} stopOpacity={opacity} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </linearGradient>
    </defs>
    <rect x={0} y={y - h / 2} width={FW} height={h} fill={`url(#${id(`fog${y}`)})`} />
  </g>
  );
};

export const Clouds: React.FC<{ y: number; count: number; color: string; opacity: number; offset: number; size?: number; seed?: string }> = ({
  y, count, color, opacity, offset, size = 1, seed = "c",
}) => {
  const id = useSvgId();
  return (
  <g opacity={opacity} filter={`url(#${id("blur6")})`}>
    {new Array(count).fill(0).map((_, i) => {
      const span = FW + 900;
      const x = ((((random(`${seed}x${i}`) * span - offset) % span) + span) % span) - 450;
      const cy = y + (random(`${seed}y${i}`) - 0.5) * 160;
      const w = (200 + random(`${seed}w${i}`) * 260) * size;
      return (
        <g key={i}>
          <ellipse cx={x} cy={cy} rx={w} ry={w * 0.22} fill={color} />
          <ellipse cx={x - w * 0.3} cy={cy - w * 0.12} rx={w * 0.45} ry={w * 0.2} fill={color} />
          <ellipse cx={x + w * 0.25} cy={cy - w * 0.15} rx={w * 0.38} ry={w * 0.22} fill={color} />
        </g>
      );
    })}
  </g>
  );
};

export const Birds: React.FC<{ f: number; color: string; count?: number }> = ({ f, color, count = 6 }) => (
  <g>
    {new Array(count).fill(0).map((_, i) => {
      const x = ((random(`bx${i}`) * FW + f * (2 + random(`bs${i}`) * 1.5)) % (FW + 200)) - 100;
      const y = 520 + random(`by${i}`) * 420 + Math.sin(f / 20 + i) * 10;
      const flap = Math.sin(f / 3 + i * 2) * 9;
      const s = 0.7 + random(`bz${i}`) * 0.8;
      return (
        <path key={i} d={`M ${x - 16 * s} ${y - flap * s} Q ${x - 7 * s} ${y - 4 * s} ${x} ${y} Q ${x + 7 * s} ${y - 4 * s} ${x + 16 * s} ${y - flap * s}`}
          stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      );
    })}
  </g>
);

export const City: React.FC<{ base: number; color: string; offset: number; seed: string; tall?: number; windows?: string }> = ({
  base, color, offset, seed, tall = 1, windows,
}) => {
  const W0 = 130;
  const first = Math.floor(offset / W0) - 1;
  const items: React.ReactNode[] = [];
  for (let k = first; k < first + Math.ceil(FW / W0) + 3; k++) {
    const x = k * W0 - offset;
    const w = W0 * (0.7 + random(`${seed}w${k}`) * 0.3);
    const h = (120 + random(`${seed}h${k}`) * 380) * tall;
    items.push(<rect key={k} x={x} y={base - h} width={w} height={h + 400} fill={color} />);
    if (random(`${seed}a${k}`) > 0.7) items.push(<rect key={`a${k}`} x={x + w / 2 - 3} y={base - h - 60} width={6} height={60} fill={color} />);
    if (windows) {
      for (let r = 0; r < Math.floor(h / 34); r++) {
        for (let c = 0; c < Math.floor(w / 26); c++) {
          if (random(`${seed}${k}-${r}-${c}`) > 0.78) {
            items.push(<rect key={`${k}-${r}-${c}`} x={x + 8 + c * 26} y={base - h + 14 + r * 34} width={10} height={14} fill={windows} opacity={0.75} />);
          }
        }
      }
    }
  }
  return <g>{items}</g>;
};

export const Rain: React.FC<{ f: number; intensity: number }> = ({ f, intensity }) => (
  <g opacity={intensity} stroke="#cfd8ff" strokeLinecap="round">
    {new Array(140).fill(0).map((_, i) => {
      const speed = 70 + random(`rs${i}`) * 40;
      const x = ((random(`rx${i}`) * (FW + 400) - f * speed * 0.3) % (FW + 400) + FW + 400) % (FW + 400) - 200;
      const y = ((random(`ry${i}`) * FH + f * speed) % FH);
      return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 46} strokeWidth={1.5 + random(`rw${i}`) * 1.5} opacity={0.25 + random(`ro${i}`) * 0.4} />;
    })}
  </g>
);

export const Lightning: React.FC<{ flash: number; seed: number }> = ({ flash, seed }) => {
  const id = useSvgId();
  if (flash <= 0) return null;
  let x = 300 + random(`lx${seed}`) * 480;
  let y = 0;
  const pts = [`${x},${y}`];
  while (y < 1250) {
    y += 70 + random(`ly${seed}${y}`) * 60;
    x += (random(`lxx${seed}${y}`) - 0.5) * 140;
    pts.push(`${x},${y}`);
  }
  return (
    <g>
      <rect width={FW} height={FH} fill="#dfe6ff" opacity={flash * 0.45} />
      <polyline points={pts.join(" ")} fill="none" stroke="#ffffff" strokeWidth={6} opacity={flash} filter={`url(#${id("blur2")})`} />
      <polyline points={pts.join(" ")} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={flash} />
    </g>
  );
};

export const Embers: React.FC<{ f: number; color: string; count?: number }> = ({ f, color, count = 50 }) => (
  <g style={{ mixBlendMode: "screen" }}>
    {new Array(count).fill(0).map((_, i) => {
      const speed = 1 + random(`es${i}`) * 3;
      const x = random(`ex${i}`) * FW + Math.sin(f / 15 + i) * 30;
      const y = FH - ((random(`ey${i}`) * FH + f * speed * 2) % FH);
      const r = 1.5 + random(`er${i}`) ** 3 * 6;
      return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 9 + i))} />;
    })}
  </g>
);

/** Shared SVG filters. */
export const Filters: React.FC<{ rim: string; light?: { dx: number; dy: number } }> = ({ rim, light = { dx: 0, dy: -4 } }) => {
  const id = useSvgId();
  return (
  <defs>
    {/* Hero light: crisp rim on the edge facing the light, plus a soft coloured halo */}
    <filter id={id("hero")} filterUnits="userSpaceOnUse" x="-650" y="-950" width="1300" height="1350">
      <feComponentTransfer in="SourceAlpha" result="solid">
        <feFuncA type="linear" slope="4" intercept="-0.3" />
      </feComponentTransfer>
      <feOffset in="solid" dx={-light.dx} dy={-light.dy} result="shift" />
      <feComposite in="solid" in2="shift" operator="out" result="edge" />
      <feFlood floodColor={rim} result="rimc" />
      <feComposite in="rimc" in2="edge" operator="in" result="rimEdge" />
      <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="b" />
      <feFlood floodColor={rim} floodOpacity="0.75" />
      <feComposite in2="b" operator="in" result="halo" />
      <feMerge><feMergeNode in="halo" /><feMergeNode in="SourceGraphic" /><feMergeNode in="rimEdge" /></feMerge>
    </filter>
    <filter id={id("blur2")}><feGaussianBlur stdDeviation="2" /></filter>
    <filter id={id("blur4")}><feGaussianBlur stdDeviation="4" /></filter>
    <filter id={id("blur6")} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id={id("soft")}><feGaussianBlur stdDeviation="18" /></filter>
    <filter id={id("rimGlowAbs")} filterUnits="userSpaceOnUse" x="-100" y="-100" width="1280" height="2120">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b" />
      <feFlood floodColor={rim} floodOpacity="0.9" />
      <feComposite in2="b" operator="in" result="g" />
      <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id={id("rimGlowLocal")} filterUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b" />
      <feFlood floodColor={rim} floodOpacity="0.9" />
      <feComposite in2="b" operator="in" result="g" />
      <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>
  );
};

/** Dark foreground terrain from a ground function, with a lit edge. */
export const Terrain: React.FC<{ ground: (x: number) => number; p: Palette; step?: number }> = ({ ground, p, step = 12 }) => {
  const id = useSvgId();
  const pts: string[] = [];
  for (let x = -20; x <= FW + 20; x += step) pts.push(`${x},${ground(x)}`);
  return (
    <g>
      <defs>
        <linearGradient id={id("groundGlow")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.rim} stopOpacity={0.22} />
          <stop offset="0.35" stopColor={p.rim} stopOpacity={0.04} />
          <stop offset="1" stopColor={p.rim} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`M -20 ${FH + 50} L ${pts.join(" L ")} L ${FW + 20} ${FH + 50} Z`} fill={p.ground} />
      <path d={`M -20 ${FH + 50} L ${pts.join(" L ")} L ${FW + 20} ${FH + 50} Z`} fill={`url(#${id("groundGlow")})`} />
      <path d={`M ${pts.join(" L ")}`} fill="none" stroke={p.rim} strokeWidth={3} opacity={0.7} />
    </g>
  );
};

export const Grass: React.FC<{ ground: (x: number) => number; offset: number; color: string; f: number }> = ({ ground, offset, color, f }) => (
  <g stroke={color} strokeWidth={3} strokeLinecap="round" fill="none">
    {new Array(70).fill(0).map((_, i) => {
      const span = FW + 100;
      const x = ((((i * 37.3 + random(`gx${i}`) * 20) * 1.0 - offset) % span) + span) % span - 50;
      const h = 14 + random(`gh${i}`) * 30;
      const sway = Math.sin(f / 10 + i) * 5;
      const y = ground(x);
      return <path key={i} d={`M ${x} ${y + 2} q ${sway / 2} ${-h / 2} ${sway} ${-h}`} />;
    })}
  </g>
);
