import React from "react";
import { MicroscopicParticles } from "../components/MicroscopicParticles";
import { PillBadge } from "../components/PillBadge";
import { COLORS } from "../utils/fonts";
import { LAYOUT } from "../utils/layout";
import { popIn, secToFrame } from "../utils/anim";
import { SceneProps } from "./Scene1Perfume";

export interface LensState {
  /** Lens centre in screen space (follows the glass under the camera). */
  cx: number;
  cy: number;
  /** Iris radius in px. */
  r: number;
  /** 0..1 — how open the lens is. */
  open: number;
}

const M = LAYOUT.micro;

/**
 * Dramatic zoom through a circular magnifying lens into the water interior:
 * the microscopic world is revealed by an expanding iris (and hidden again on zoom-out).
 */
export const Scene3MicroZoom: React.FC<SceneProps & { lens: LensState }> = ({ frame, fps, T, lens }) => {
  if (lens.r <= 0.5) return null;
  const t = frame / fps;
  const c = T.cues;
  const s4 = T.scenes.scene4.start;
  const { cx, cy, r, open } = lens;
  const microScale = 0.8 + 0.2 * open;
  // While opening, the dense cluster is centred in the lens; on zoom-out we centre the field.
  const focus = t < s4 ? M.cluster : { x: 960, y: 540 };
  const tx = (cx - focus.x) * (1 - open);
  const ty = (cy - focus.y) * (1 - open);

  const highPop = popIn(frame, fps, secToFrame(c.highDensityBadge, fps));
  const lowPop = popIn(frame, fps, secToFrame(c.lowDensityBadge, fps));

  const rimWidth = Math.min(26, r * 0.3);
  const hlR = r * 0.78;
  const hlA0 = (205 * Math.PI) / 180;
  const hlA1 = (250 * Math.PI) / 180;

  return (
    <>
      <div style={{ position: "absolute", inset: 0, clipPath: `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformOrigin: "0 0",
            transform: `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) scale(${microScale.toFixed(4)}) translate(${(-cx).toFixed(2)}px, ${(-cy).toFixed(2)}px) translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`,
          }}
        >
          <MicroscopicParticles frame={frame} fps={fps} t={t} phase3B={c.phase3B} lowDensity={c.lowDensityBadge} highDensity={c.highDensityBadge} scene4Start={s4} />
          <PillBadge x={M.cluster.x} y={96} text="উচ্চ ঘনত্ব" subLabel="বেশি কণা এক জায়গায়" color={COLORS.ink} scale={highPop} />
          <PillBadge x={1350} y={96} text="নিম্ন ঘনত্ব" subLabel="ফাঁকা জায়গা" color={COLORS.emerald} scale={lowPop} />
        </div>
      </div>

      {/* lens rim, specular arc and handle */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
        <g opacity={1 - open * open}>
          <g transform={`rotate(45 ${cx.toFixed(1)} ${cy.toFixed(1)})`}>
            <rect x={cx - 26} y={cy + r - 6} width={52} height={190} rx={26} fill={COLORS.oakDark} />
            <rect x={cx - 14} y={cy + r + 10} width={12} height={120} rx={6} fill="#FFFFFF" fillOpacity={0.25} />
          </g>
        </g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={COLORS.slate} strokeOpacity={0.85} strokeWidth={rimWidth} />
        <circle cx={cx} cy={cy} r={Math.max(0, r - rimWidth * 0.75)} fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={Math.min(6, r * 0.06)} />
        <path
          d={`M ${cx + hlR * Math.cos(hlA0)} ${cy + hlR * Math.sin(hlA0)} A ${hlR} ${hlR} 0 0 1 ${cx + hlR * Math.cos(hlA1)} ${cy + hlR * Math.sin(hlA1)}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={Math.min(16, r * 0.09)}
          strokeLinecap="round"
          strokeOpacity={0.5}
        />
      </svg>
    </>
  );
};
