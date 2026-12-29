import React from "react";
import { COLORS } from "../utils/fonts";

export interface DropperSVGProps {
  /** Horizontal centre of the dropper in the parent's coordinate space. */
  x: number;
  /** Current y of the glass tip in the parent's coordinate space. */
  tipY: number;
  /** 0..1 — rubber bulb compression. */
  squeeze: number;
  /** 0..1 — ink drop growing at the tip before release. */
  dropForm: number;
  opacity?: number;
}

/** Sleek vector eyedropper: coral rubber bulb, glass tube with a cobalt ink column. */
export const DropperSVG: React.FC<DropperSVGProps> = ({ x, tipY, squeeze, dropForm, opacity = 1 }) => {
  if (opacity <= 0) return null;
  const bulbRx = 34 * (1 + squeeze * 0.14);
  const bulbRy = 38 * (1 - squeeze * 0.32);
  const dropR = 14 * dropForm;
  return (
    <svg
      width={200}
      height={1500}
      viewBox="0 0 200 1500"
      style={{ position: "absolute", left: x - 100, top: -650, overflow: "visible", opacity, pointerEvents: "none" }}
    >
      {/* local x = 100 ↔ parent x ; local y = tipY + 650 */}
      <g transform={`translate(100 ${(tipY + 650).toFixed(2)})`}>
        {/* ink drop forming at the tip */}
        {dropR > 0.5 ? (
          <path
            d={`M 0 ${-dropR * 1.6} C ${dropR * 0.9} ${-dropR * 0.4} ${dropR} ${dropR * 0.2} ${dropR} ${dropR * 0.5} A ${dropR} ${dropR} 0 1 1 ${-dropR} ${dropR * 0.5} C ${-dropR} ${dropR * 0.2} ${-dropR * 0.9} ${-dropR * 0.4} 0 ${-dropR * 1.6} Z`}
            fill={COLORS.ink}
          />
        ) : null}
        {/* glass tube */}
        <rect x={-18} y={-232} width={36} height={196} rx={8} fill="#FFFFFF" fillOpacity={0.55} stroke="#475569" strokeWidth={3} />
        <path d="M -18 -40 L -5 0 L 5 0 L 18 -40 Z" fill="#FFFFFF" fillOpacity={0.55} stroke="#475569" strokeWidth={3} strokeLinejoin="round" />
        {/* ink column inside the tube */}
        <rect x={-11} y={-150 - squeeze * 20} width={22} height={120 + squeeze * 20} rx={6} fill={COLORS.ink} fillOpacity={0.9} />
        <rect x={-11} y={-36} width={22} height={22} rx={4} fill={COLORS.ink} fillOpacity={0.9} />
        <rect x={-13} y={-222} width={6} height={150} rx={3} fill="#FFFFFF" fillOpacity={0.7} />
        {/* collar */}
        <rect x={-24} y={-240} width={48} height={16} rx={6} fill="#94A3B8" />
        {/* rubber bulb */}
        <ellipse cx={0} cy={-266} rx={bulbRx} ry={bulbRy} fill={COLORS.coral} />
        <ellipse cx={-10} cy={-276} rx={8} ry={12} fill="#FFFFFF" fillOpacity={0.45} />
      </g>
    </svg>
  );
};

/** Free-falling teardrop (drawn by Scene2 once it has left the dropper). */
export const FallingDrop: React.FC<{ x: number; y: number; stretch: number }> = ({ x, y, stretch }) => (
  <svg width={80} height={120} viewBox="0 0 80 120" style={{ position: "absolute", left: x - 40, top: y - 60, overflow: "visible", pointerEvents: "none" }}>
    <g transform={`translate(40 60) scale(1 ${stretch.toFixed(3)})`}>
      <path d="M 0 -24 C 9 -8 15 -1 15 7 A 15 15 0 1 1 -15 7 C -15 -1 -9 -8 0 -24 Z" fill={COLORS.ink} />
      <circle cx={-5} cy={4} r={4} fill="#FFFFFF" fillOpacity={0.55} />
    </g>
  </svg>
);
