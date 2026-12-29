import React from "react";

const CX = 960;
const CY = 540;
const RAYS = 16;
const RADIUS = 1700;
const HALF_ANGLE = 5; // degrees → 10° rays with ~12.5° gaps

const rayPath = (i: number): string => {
  const a0 = ((i * 360) / RAYS - 90 - HALF_ANGLE) * (Math.PI / 180);
  const a1 = a0 + (HALF_ANGLE * 2 * Math.PI) / 180;
  const x0 = CX + RADIUS * Math.cos(a0);
  const y0 = CY + RADIUS * Math.sin(a0);
  const x1 = CX + RADIUS * Math.cos(a1);
  const y1 = CY + RADIUS * Math.sin(a1);
  return `M ${CX} ${CY} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${RADIUS} ${RADIUS} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
};

const RAY_PATHS = Array.from({ length: RAYS }, (_, i) => rayPath(i));

/** Screen-space, slowly rotating pastel sunburst behind the whole world. */
export const BackgroundSunburst: React.FC<{ frame: number; fps: number; opacity?: number }> = ({ frame, fps, opacity = 0.16 }) => {
  const angle = (frame / fps) * 0.4; // 0.4°/s — imperceptibly slow drift
  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}
    >
      <g transform={`rotate(${angle.toFixed(3)} ${CX} ${CY})`} fill="#FDE68A" fillOpacity={opacity}>
        {RAY_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
};
