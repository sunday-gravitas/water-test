import React from "react";
import { COLORS } from "../utils/fonts";
import { LAYOUT } from "../utils/layout";
import { clamp01, easeInOut, interp, lerp, popIn } from "../utils/anim";
import { hashSeed, mulberry32, range } from "../utils/prng";

const M = LAYOUT.micro;

/** Dense "high concentration" cluster: jittered disc with a deterministic minimum spacing. */
const buildCluster = (): { x: number; y: number }[] => {
  const rng = mulberry32(hashSeed(7, 1));
  const pts: { x: number; y: number }[] = [];
  const minD = M.particleRadius * 1.9;
  let guard = 0;
  while (pts.length < M.count && guard < 50000) {
    guard++;
    const a = rng() * Math.PI * 2;
    const rr = Math.sqrt(rng()) * M.cluster.radius;
    const p = { x: M.cluster.x + Math.cos(a) * rr, y: M.cluster.y + Math.sin(a) * rr };
    if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= minD)) pts.push(p);
  }
  return pts;
};
const HOME = buildCluster();

const grid = (box: { x1: number; x2: number; y1: number; y2: number }, seed: number) =>
  Array.from({ length: M.count }, (_, i) => {
    const r = mulberry32(hashSeed(7, seed, i));
    const c = i % M.cols;
    const k = Math.floor(i / M.cols);
    return {
      x: lerp(box.x1, box.x2, c / (M.cols - 1)) + range(r, -22, 22),
      y: lerp(box.y1, box.y2, k / (M.rows - 1)) + range(r, -22, 22),
    };
  });

/** "Low concentration" targets: the same 45 particles spread over the empty right side. */
const SPARSE = grid(M.sparse, 2);
/** Equilibrium: evenly spread across the whole field. */
const EVEN = grid(M.even, 6);

const PARAMS = Array.from({ length: M.count }, (_, i) => {
  const r = mulberry32(hashSeed(7, 3, i));
  return {
    delayB: r() * 1.8,
    delayE: r() * 0.9,
    f1: range(r, 1.6, 2.6),
    f2: range(r, 0.9, 1.4),
    p1: r() * Math.PI * 2,
    p2: r() * Math.PI * 2,
    a1: range(r, 3, 6),
    a2: range(r, 8, 15),
  };
});

/** Collision sparks: which particle, and when (fraction of the spreading window). */
const SPARKS = Array.from({ length: 26}, (_, i) => {
  const r = mulberry32(hashSeed(7, 4, i));
  return { i: Math.floor(r() * M.count), u: r() };
});

const DOTS = Array.from({ length: 90 }, (_, i) => {
  const r = mulberry32(hashSeed(7, 5, i));
  return { x: range(r, 20, 1900), y: range(r, 20, 1060), r: range(r, 4, 8), p: r() * Math.PI * 2, s: range(r, 0.4, 0.9) };
});

export interface MicroscopicParticlesProps {
  frame: number;
  fps: number;
  t: number;
  phase3B: number;
  lowDensity: number;
  highDensity: number;
  scene4Start: number;
}

/** Pure function of time: home → (drift) → sparse → (drift) → even, plus Brownian wobble. */
const positionAt = (i: number, t: number, phase3B: number, scene4Start: number) => {
  const h = HOME[i];
  const sp = SPARSE[i];
  const ev = EVEN[i];
  const pm = PARAMS[i];
  const pB = easeInOut(clamp01((t - phase3B - pm.delayB) / 2.4));
  const pE = easeInOut(clamp01((t - (scene4Start - 0.6) - pm.delayE) / 2.4));
  const bx = lerp(lerp(h.x, sp.x, pB), ev.x, pE);
  const by = lerp(lerp(h.y, sp.y, pB), ev.y, pE);
  const amp = 1 + 1.6 * Math.max(pB, pE);
  const wx = (Math.sin(t * pm.f1 + pm.p1) * pm.a1 + Math.sin(t * pm.f1 * 1.7 + pm.p2) * pm.a2 * 0.5) * amp;
  const wy = (Math.cos(t * pm.f1 * 0.9 + pm.p2) * pm.a1 + Math.cos(t * pm.f2 * 1.3 + pm.p1) * pm.a2 * 0.5) * amp;
  return { x: bx + wx, y: by + wy };
};

const Arrow: React.FC<{ y: number; opacity: number; frame: number }> = ({ y, opacity, frame }) => (
  <g opacity={opacity}>
    <line x1={700} y1={y} x2={1170} y2={y} stroke="#334155" strokeWidth={7} strokeLinecap="round" strokeDasharray="24 16" strokeDashoffset={-frame * 1.4} />
    <polygon points={`1170,${y - 16} 1204,${y} 1170,${y + 16}`} fill="#334155" />
  </g>
);

/**
 * Microscopic view of the water interior (1920×1080 screen space).
 * 45 deterministic cobalt ink particles: clustered (high density) → Brownian drift to the
 * empty side (low density) → evenly spread (equilibrium).
 */
export const MicroscopicParticles: React.FC<MicroscopicParticlesProps> = ({
  frame,
  fps,
  t,
  phase3B,
  lowDensity,
  highDensity,
  scene4Start,
}) => {
  const spreadGlobal = interp(t, [phase3B, phase3B + 2.2], [0, 1], easeInOut);
  const highPop = popIn(frame, fps, Math.round(highDensity * fps));
  const lowPop = popIn(frame, fps, Math.round(lowDensity * fps));
  const pulseH = 1 + 0.03 * Math.sin(t * 4);
  const pulseL = 1 + 0.03 * Math.sin(t * 4 + 1.5);
  const arrows = interp(t, [phase3B + 0.3, phase3B + 0.9, lowDensity + 0.8, lowDensity + 1.5], [0, 0.6, 0.6, 0]);

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <rect width={1920} height={1080} fill={COLORS.aqua} />
      {/* faint water molecules */}
      <g fill="#7DD3FC" fillOpacity={0.38}>
        {DOTS.map((d, i) => (
          <circle key={i} cx={d.x + Math.sin(t * d.s + d.p) * 7} cy={d.y + Math.cos(t * d.s * 1.2 + d.p) * 7} r={d.r} />
        ))}
      </g>

      {/* dashed highlight rings */}
      {highPop > 0 ? (
        <g opacity={highPop * (1 - 0.7 * spreadGlobal)} transform={`translate(${M.cluster.x} ${M.cluster.y}) scale(${pulseH.toFixed(4)})`}>
          <circle r={256} fill="none" stroke={COLORS.coral} strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-frame * 0.6} strokeLinecap="round" />
        </g>
      ) : null}
      {lowPop > 0 ? (
        <g opacity={lowPop} transform={`translate(1310 540) scale(${pulseL.toFixed(4)})`}>
          <circle r={272} fill="none" stroke={COLORS.emerald} strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-frame * 0.6} strokeLinecap="round" />
        </g>
      ) : null}

      {/* ink particles with specular dot */}
      {HOME.map((_, i) => {
        const p = positionAt(i, t, phase3B, scene4Start);
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={M.particleRadius} fill={COLORS.ink} />
            <circle cx={p.x - 7} cy={p.y - 7} r={6} fill="#FFFFFF" fillOpacity={0.55} />
          </g>
        );
      })}

      {/* collision sparks: brief expanding rings at deterministic moments */}
      <g fill="none" stroke={COLORS.coral} strokeWidth={3.5} strokeLinecap="round">
        {SPARKS.map((s, k) => {
          const at = phase3B + 0.5 + s.u * Math.max(0.5, lowDensity - phase3B + 1.0);
          const p = clamp01((t - at) / 0.38);
          if (p <= 0 || p >= 1) return null;
          const pos = positionAt(s.i, at, phase3B, scene4Start);
          return <circle key={`s${k}`} cx={pos.x} cy={pos.y} r={10 + 28 * p} strokeOpacity={(1 - p) * 0.9} />;
        })}
      </g>

      {/* direction arrows sweeping left → right */}
      {arrows > 0 ? (
        <g>
          <Arrow y={400} opacity={arrows} frame={frame} />
          <Arrow y={540} opacity={arrows} frame={frame} />
          <Arrow y={680} opacity={arrows} frame={frame} />
        </g>
      ) : null}
    </svg>
  );
};
