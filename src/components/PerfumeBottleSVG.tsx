import React from "react";
import { COLORS } from "../utils/fonts";

export interface PerfumeBottleSVGProps {
  /** Bottom-centre of the bottle in the parent's coordinate space. */
  x: number;
  y: number;
  /** 0..1 — nozzle depressed (spring). */
  press: number;
}

/** Sleek flat-vector glass perfume bottle with lavender spray cap. */
export const PerfumeBottleSVG: React.FC<PerfumeBottleSVGProps> = ({ x, y, press }) => {
  const capShift = press * 10;
  const nozzleLen = 26 - press * 9;
  return (
    <svg
      width={260}
      height={320}
      viewBox="0 0 260 320"
      style={{ position: "absolute", left: x - 130, top: y - 300, overflow: "visible", pointerEvents: "none" }}
    >
      <defs>
        <linearGradient id="perfume-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F5EBFF" />
          <stop offset="1" stopColor="#D8B4FE" />
        </linearGradient>
        <linearGradient id="perfume-cap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C084FC" />
          <stop offset="1" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      {/* {x,y} of the parent = (130, 300) here */}
      <ellipse cx={142} cy={306} rx={78} ry={9} fill={COLORS.shadow} />
      {/* body */}
      <rect x={70} y={140} width={120} height={160} rx={26} fill="url(#perfume-body)" stroke="#A855F7" strokeWidth={3} />
      {/* liquid */}
      <path d="M78 206 Q 130 196 182 206 L 182 272 Q 182 292 162 292 L 98 292 Q 78 292 78 272 Z" fill={COLORS.coral} fillOpacity={0.5} />
      {/* label */}
      <rect x={92} y={176} width={76} height={62} rx={12} fill="#FFFFFF" fillOpacity={0.94} />
      <path d="M130 188 C 136 198 140 203 140 209 A 10 10 0 0 1 120 209 C 120 203 124 198 130 188 Z" fill={COLORS.lavender} />
      <rect x={110} y={222} width={40} height={5} rx={2.5} fill="#C4B5FD" />
      {/* specular highlight */}
      <rect x={82} y={154} width={13} height={120} rx={6.5} fill="#FFFFFF" fillOpacity={0.6} />
      <rect x={101} y={156} width={6} height={60} rx={3} fill="#FFFFFF" fillOpacity={0.4} />
      {/* neck collar */}
      <rect x={115} y={112} width={30} height={32} rx={5} fill={COLORS.oak} />
      <rect x={115} y={112} width={30} height={7} rx={3.5} fill="#F59E0B" />
      {/* cap + nozzle (moves down when pressed) */}
      <g transform={`translate(0 ${capShift.toFixed(2)})`}>
        <rect x={98} y={62} width={64} height={54} rx={12} fill="url(#perfume-cap)" />
        <rect x={104} y={68} width={12} height={40} rx={6} fill="#FFFFFF" fillOpacity={0.35} />
        <rect x={162} y={78} width={nozzleLen} height={16} rx={5} fill={COLORS.slate} />
        <rect x={162 + nozzleLen - 6} y={81} width={4} height={10} rx={2} fill="#94A3B8" />
      </g>
    </svg>
  );
};
