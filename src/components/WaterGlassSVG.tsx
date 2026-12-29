import React from "react";
import { COLORS } from "../utils/fonts";
import { LAYOUT, glassWaterTop } from "../utils/layout";
import { clamp01, easeOut, interp } from "../utils/anim";
import { hashSeed, mulberry32, range } from "../utils/prng";

export interface WaterGlassSVGProps {
  cx: number;
  bottomY: number;
  frame: number;
  t: number;
  /** Seconds at which the ink drop hit the surface (drives the ripples). */
  hitTime?: number;
  /** 0..1 — tendrils drawing downward from the entry point. */
  inkProgress: number;
  /** 0..1 — ink cloud expanding through the water volume. */
  cloudProgress: number;
  /** 0..1 — equilibrium: uniform sky-blue water with evenly spread particles. */
  uniform: number;
}

const W = LAYOUT.glass.width;
const H = LAYOUT.glass.height;
const INSET = LAYOUT.glass.wallInset;

/** Path of the inner (water) region: top edge at `top`, rounded bottom corners. */
const waterPath = (cx: number, bottomY: number, top: number): string => {
  const x0 = cx - W / 2 + INSET;
  const x1 = cx + W / 2 - INSET;
  const yb = bottomY - INSET;
  const r = 20;
  return `M ${x0} ${top} L ${x1} ${top} L ${x1} ${yb - r} Q ${x1} ${yb} ${x1 - r} ${yb} L ${x0 + r} ${yb} Q ${x0} ${yb} ${x0} ${yb - r} Z`;
};

/** Outer glass silhouette (straight rim, rounded base). */
const glassPath = (cx: number, bottomY: number): string => {
  const x0 = cx - W / 2;
  const x1 = cx + W / 2;
  const y0 = bottomY - H;
  const r = 30;
  return `M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${bottomY - r} Q ${x1} ${bottomY} ${x1 - r} ${bottomY} L ${x0 + r} ${bottomY} Q ${x0} ${bottomY} ${x0} ${bottomY - r} Z`;
};

// --- deterministic ink geometry (computed once, identical in every render/thread) ------
const TENDRILS = Array.from({ length: 6 }, (_, k) => {
  const r = mulberry32(hashSeed(21, k));
  return {
    dx: range(r, -42, 42),
    sway: range(r, -72, 72),
    len: range(r, 120, 262),
    width: [26, 18, 16, 14, 12, 10][k],
    color: [COLORS.ink, COLORS.ink, COLORS.mid, COLORS.mid, COLORS.sky, COLORS.sky][k],
    opacity: [0.85, 0.7, 0.6, 0.55, 0.5, 0.45][k],
    delay: k * 0.07,
    phase: r() * Math.PI * 2,
  };
});

/** Cloud blobs arranged along the sinking stem: narrow near the surface, wider at depth. */
const BLOBS = Array.from({ length: 12 }, (_, i) => {
  const r = mulberry32(hashSeed(33, i));
  const tier = i % 3; // 0 upper, 1 middle, 2 lower
  const side = (i % 2 === 0 ? -1 : 1) * (0.45 + r() * 0.55);
  return {
    depth: [135, 190, 240][tier] + range(r, -12, 18),
    lateral: side * (34 + tier * 30) + range(r, -14, 14),
    rx: range(r, 46, 80) * (1 + tier * 0.15),
    ry: range(r, 30, 52),
    color: [COLORS.ink, COLORS.mid, COLORS.ink, COLORS.mid, COLORS.sky, COLORS.ink, COLORS.mid, COLORS.sky, COLORS.mid, COLORS.ink, COLORS.mid, COLORS.sky][i],
    opacity: range(r, 0.35, 0.6),
    phase: r() * Math.PI * 2,
    speed: range(r, 0.035, 0.06),
  };
});

const EVEN_DOTS = Array.from({ length: 36 }, (_, i) => {
  const r = mulberry32(hashSeed(44, i));
  const cols = 6;
  const rows = 6;
  const c = i % cols;
  const k = Math.floor(i / cols);
  return {
    fx: (c + 0.5) / cols + range(r, -0.03, 0.03),
    fy: (k + 0.5) / rows + range(r, -0.03, 0.03),
  };
});

/** Large clear glass filled 75% with water; ink state is driven purely by the progress props. */
export const WaterGlassSVG: React.FC<WaterGlassSVGProps> = ({
  cx,
  bottomY,
  frame,
  t,
  hitTime,
  inkProgress,
  cloudProgress,
  uniform,
}) => {
  const top = glassWaterTop(bottomY);
  const y0 = bottomY - H;
  const x0 = cx - W / 2;
  const x1 = cx + W / 2;
  const waterH = bottomY - INSET - top;
  const clipId = `glass-water-${Math.round(cx)}`;

  const ripples: React.ReactNode[] = [];
  if (hitTime !== undefined && t >= hitTime) {
    for (let k = 0; k < 2; k++) {
      const p = clamp01((t - hitTime - k * 0.2) / 1.25);
      if (p <= 0 || p >= 1) continue;
      const rx = 24 + 112 * easeOut(p);
      ripples.push(
        <ellipse key={k} cx={cx} cy={top + 2} rx={rx} ry={rx * 0.17} fill="none" stroke={COLORS.mid} strokeWidth={5 - 3 * p} strokeOpacity={(1 - p) * 0.85} />,
      );
    }
    const flash = clamp01((t - hitTime) / 0.22);
    if (flash < 1) {
      ripples.push(<ellipse key="flash" cx={cx} cy={top + 2} rx={34} ry={7} fill="#FFFFFF" fillOpacity={(1 - flash) * 0.9} />);
    }
  }

  const showInk = (inkProgress > 0 || cloudProgress > 0) && uniform < 1;
  const inkAlpha = 1 - uniform;

  return (
    <svg width={W + 100} height={H + 60} viewBox={`0 0 ${W + 100} ${H + 60}`} style={{ position: "absolute", left: x0 - 50, top: y0 - 40, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <clipPath id={clipId}>
          <path d={waterPath(cx - (x0 - 50), bottomY - (y0 - 40), top - (y0 - 40))} />
        </clipPath>
        <linearGradient id="water-uniform" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFDBFE" />
          <stop offset="1" stopColor={COLORS.sky} />
        </linearGradient>
        <linearGradient id="water-clear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E0F2FE" stopOpacity={0.55} />
          <stop offset="1" stopColor="#BAE6FD" stopOpacity={0.7} />
        </linearGradient>
      </defs>
      {/* local origin = (x0 - 50, y0 - 40) in parent space */}
      <g transform={`translate(${50} ${40})`}>
        {/* glass body */}
        <path d={glassPath(W / 2, H)} fill="#FFFFFF" fillOpacity={0.32} stroke="#94A3B8" strokeOpacity={0.55} strokeWidth={5} />
        {/* water */}
        <path d={waterPath(cx - x0, H, top - y0)} fill="url(#water-clear)" fillOpacity={1 - uniform * 0.9} />
        <path d={waterPath(cx - x0, H, top - y0)} fill="url(#water-uniform)" fillOpacity={uniform * 0.95} />
        {/* ink (clipped to the water) */}
        {showInk ? (
          <g clipPath={`url(#${clipId})`} opacity={inkAlpha}>
            {inkProgress > 0
              ? TENDRILS.map((td, k) => {
                  const p = clamp01((inkProgress - td.delay) / (1 - td.delay));
                  if (p <= 0) return null;
                  const rot = Math.sin(frame * 0.07 + td.phase) * 2.5;
                  const d = `M ${cx - x0} ${top - y0} C ${cx - x0 + td.dx} ${top - y0 + td.len * 0.35}, ${cx - x0 + td.sway} ${top - y0 + td.len * 0.7}, ${cx - x0 + td.sway * 0.6} ${top - y0 + td.len}`;
                  return (
                    <path
                      key={k}
                      d={d}
                      transform={`rotate(${rot.toFixed(2)} ${cx - x0} ${top - y0})`}
                      fill="none"
                      stroke={td.color}
                      strokeWidth={td.width}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - p}
                      strokeOpacity={td.opacity * (1 - cloudProgress * 0.7)}
                    />
                  );
                })
              : null}
            {cloudProgress > 0
              ? BLOBS.map((b, i) => {
                  const q = cloudProgress;
                  const size = 0.15 + 0.85 * q;
                  const wobX = Math.sin(frame * b.speed + b.phase) * 7 * q;
                  const wobY = Math.cos(frame * b.speed * 0.8 + b.phase) * 5 * q;
                  return (
                    <ellipse
                      key={`b${i}`}
                      cx={cx - x0 + b.lateral * (0.35 + 0.65 * q) + wobX}
                      cy={top - y0 + b.depth * (0.5 + 0.5 * q) + wobY}
                      rx={b.rx * size}
                      ry={b.ry * size}
                      fill={b.color}
                      fillOpacity={b.opacity}
                    />
                  );
                })
              : null}
          </g>
        ) : null}
        {/* equilibrium particles: evenly distributed tiny specks */}
        {uniform > 0 ? (
          <g clipPath={`url(#${clipId})`} opacity={uniform * 0.55}>
            {EVEN_DOTS.map((d, i) => (
              <circle key={i} cx={cx - x0 - (W / 2 - INSET) + d.fx * (W - 2 * INSET)} cy={top - y0 + d.fy * waterH} r={3.6} fill={COLORS.ink} />
            ))}
          </g>
        ) : null}
        {/* surface ripples + meniscus highlight */}
        <g clipPath={`url(#${clipId})`}>{ripples}</g>
        <ellipse cx={cx - x0} cy={top - y0} rx={W / 2 - INSET} ry={9} fill="#FFFFFF" fillOpacity={0.45 - uniform * 0.2} />
        {/* rim */}
        <rect x={cx - x0 - W / 2 - 4} y={-6} width={W + 8} height={12} rx={6} fill="#CBD5E1" fillOpacity={0.6} />
        {/* specular highlights */}
        <rect x={cx - x0 - W / 2 + 18} y={28} width={18} height={H - 110} rx={9} fill="#FFFFFF" fillOpacity={0.6} />
        <rect x={cx - x0 - W / 2 + 46} y={40} width={9} height={150} rx={4.5} fill="#FFFFFF" fillOpacity={0.4} />
        <rect x={cx - x0 + W / 2 - 40} y={60} width={12} height={H - 170} rx={6} fill="#FFFFFF" fillOpacity={0.3} />
      </g>
    </svg>
  );
};
