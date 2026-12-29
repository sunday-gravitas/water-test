import React from "react";
import { PillBadge } from "../components/PillBadge";
import { PerfumeBottleSVG } from "../components/PerfumeBottleSVG";
import { COLORS, TITLE_FONT } from "../utils/fonts";
import { LAYOUT } from "../utils/layout";
import { clamp01, easeOut, interp, popIn, secToFrame } from "../utils/anim";
import { hashSeed, mulberry32, range } from "../utils/prng";
import { Timing } from "../data/timing";

export interface SceneProps {
  frame: number;
  fps: number;
  T: Timing;
}

/** Spray emitter = tip of the nozzle in world space (matches PerfumeBottleSVG). */
const NOZZLE = { x: LAYOUT.bottle.cx + 58, y: LAYOUT.bottle.bottomY - 214 };

/** 48 aroma particles; every trajectory is a closed-form function of time. */
const AROMA = Array.from({ length: 48 }, (_, i) => {
  const r = mulberry32(hashSeed(11, i));
  return {
    emit: r() * 1.6,
    spreadY: range(r, -250, 420),
    dist: range(r, 1000, 1850),
    tau: range(r, 2.6, 5.0),
    size: range(r, 4, 9),
    color: r() < 0.5 ? COLORS.lavender : COLORS.coral,
    phase: r() * Math.PI * 2,
    wob: range(r, 0.6, 1.8),
    wobAmp: range(r, 10, 24),
  };
});

const ARC_COUNT = 4;

export const Scene1Perfume: React.FC<SceneProps> = ({ frame, fps, T }) => {
  const t = frame / fps;
  const c = T.cues;
  const spray = c.spray;
  const press = popIn(frame, fps, secToFrame(spray - 0.12, fps));
  const mist = interp(t, [spray - 0.05, spray + 0.15, spray + 1.4, spray + 1.9], [0, 1, 1, 0]);
  const aromaFade = interp(t, [T.scenes.scene2.start, T.scenes.scene2.start + 1.4], [1, 0]);
  const badgePop = popIn(frame, fps, secToFrame(c.perfumeBadge, fps));
  const questionPop = popIn(frame, fps, secToFrame(c.questionBubble, fps));
  const bob = Math.sin(t * 2.1) * 6;

  const { shelf, bottle } = LAYOUT;

  return (
    <>
      {/* floating wall shelf with a flat diagonal shadow */}
      <svg width={900} height={500} viewBox="0 0 900 500" style={{ position: "absolute", left: 0, top: 330, overflow: "visible", pointerEvents: "none" }}>
        {/* local origin = world (0, 330) */}
        <polygon points={`${shelf.x1 + 36},${shelf.y + shelf.thickness - 330 + 2} ${shelf.x2 + 36},${shelf.y + shelf.thickness - 330 + 2} ${shelf.x2 + 86},${shelf.y + shelf.thickness - 330 + 46} ${shelf.x1 + 86},${shelf.y + shelf.thickness - 330 + 46}`} fill={COLORS.shadow} />
        <rect x={shelf.x1} y={shelf.y - 330 + 10} width={shelf.x2 - shelf.x1} height={shelf.thickness - 10} rx={6} fill={COLORS.oakDark} />
        <rect x={shelf.x1} y={shelf.y - 330} width={shelf.x2 - shelf.x1} height={shelf.thickness - 8} rx={8} fill={COLORS.oak} />
        <path d={`M${shelf.x1 + 70} ${shelf.y + shelf.thickness - 330} L ${shelf.x1 + 70} ${shelf.y + shelf.thickness - 330 + 36} L ${shelf.x1 + 106} ${shelf.y + shelf.thickness - 330} Z`} fill={COLORS.oakDark} />
        <path d={`M${shelf.x2 - 70} ${shelf.y + shelf.thickness - 330} L ${shelf.x2 - 70} ${shelf.y + shelf.thickness - 330 + 36} L ${shelf.x2 - 106} ${shelf.y + shelf.thickness - 330} Z`} fill={COLORS.oakDark} />
      </svg>

      <PerfumeBottleSVG x={bottle.cx} y={bottle.bottomY} press={press} />

      {/* scent mist cone + concentric waves */}
      <svg width={700} height={600} viewBox="0 0 700 600" style={{ position: "absolute", left: NOZZLE.x - 40, top: NOZZLE.y - 300, overflow: "visible", pointerEvents: "none" }}>
        <defs>
          <linearGradient id="mist-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C084FC" stopOpacity={0.5} />
            <stop offset="1" stopColor="#F472B6" stopOpacity={0} />
          </linearGradient>
        </defs>
        {/* local origin = world (NOZZLE.x - 40, NOZZLE.y - 300) → nozzle at (40, 300) */}
        {mist > 0 ? (
          <polygon points="40,300 380,180 380,360" fill="url(#mist-grad)" opacity={mist * (0.75 + 0.25 * Math.sin(frame * 1.3))} />
        ) : null}
        {Array.from({ length: ARC_COUNT }, (_, k) => {
          const p = (t - (spray + k * 0.32)) / 1.1;
          if (p <= 0 || p >= 1) return null;
          const R = 36 + 240 * easeOut(p);
          const a0 = (-52 * Math.PI) / 180;
          const a1 = (52 * Math.PI) / 180;
          const x0 = 40 + R * Math.cos(a0);
          const y0 = 300 + R * Math.sin(a0);
          const x1 = 40 + R * Math.cos(a1);
          const y1 = 300 + R * Math.sin(a1);
          return <path key={k} d={`M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`} fill="none" stroke={k % 2 ? COLORS.coral : COLORS.lavender} strokeWidth={7 - 4 * p} strokeLinecap="round" strokeOpacity={(1 - p) * 0.85} />;
        })}
        {/* drifting glowing aroma particles */}
        <g>
          {AROMA.map((p, i) => {
            const tau = t - (spray + p.emit);
            if (tau < 0) return null;
            const prog = 1 - Math.exp(-tau / p.tau);
            const x = 40 + p.dist * prog + Math.sin(tau * p.wob + p.phase) * p.wobAmp;
            const y = 300 + p.spreadY * (1 - Math.exp(-tau / 2.2)) + Math.cos(tau * p.wob * 0.8 + p.phase) * p.wobAmp * 0.8;
            const o = interp(tau, [0, 0.35, 6.5, 9], [0, 0.85, 0.85, 0.45]) * aromaFade;
            if (o <= 0) return null;
            return (
              <g key={i} opacity={o}>
                <circle cx={x} cy={y} r={p.size * 2.3} fill={p.color} fillOpacity={0.18} />
                <circle cx={x} cy={y} r={p.size} fill={p.color} fillOpacity={0.85} />
                <circle cx={x - p.size * 0.35} cy={y - p.size * 0.35} r={p.size * 0.32} fill="#FFFFFF" fillOpacity={0.7} />
              </g>
            );
          })}
        </g>
      </svg>

      {/* badges */}
      <PillBadge x={bottle.cx} y={shelf.y + 100} text="পারফিউমের সুগন্ধ" color={COLORS.lavender} scale={badgePop} />

      {/* floating question bubble (right side) */}
      {questionPop > 0 ? (
        <div style={{ position: "absolute", left: 1480 - 360, top: 236 + bob, width: 720, display: "flex", justifyContent: "center", transform: `scale(${questionPop})`, opacity: clamp01(questionPop * 1.5) }}>
          <div style={{ position: "relative", background: "#FFFFFF", border: `3px solid ${COLORS.coral}`, borderRadius: 36, padding: "16px 34px 18px", fontFamily: TITLE_FONT, fontWeight: 700, fontSize: 40, lineHeight: 1.25, color: COLORS.slate, boxShadow: "0 12px 28px rgba(30, 41, 59, 0.12)", whiteSpace: "nowrap" }}>
            <svg width={40} height={30} viewBox="0 0 40 30" style={{ position: "absolute", left: 56, top: -29, overflow: "visible" }}>
              <path d="M4 29 L20 3 L36 29 Z" fill="#FFFFFF" stroke={COLORS.coral} strokeWidth={3} strokeLinejoin="round" />
              <rect x={7} y={24} width={26} height={7} fill="#FFFFFF" />
            </svg>
            কীভাবে নিজে নিজে ছড়ায়?
          </div>
        </div>
      ) : null}
    </>
  );
};
