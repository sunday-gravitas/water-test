import React from "react";
import { COLORS } from "../utils/fonts";
import { LAYOUT } from "../utils/layout";

const WORLD_W = 4800;

/**
 * Static world furniture drawn in world space: floor + skirting, a wall corner,
 * a framed picture, a potted plant (keep the long camera pan feeling like one room)
 * and the warm oak table that carries the water glass.
 */
export const RoomTableSVG: React.FC = () => {
  const { table, plant, frame, floorY } = LAYOUT;
  const legW = table.legWidth;
  const legL = table.x1 + table.legInset;
  const legR = table.x2 - table.legInset - legW;
  return (
    <svg
      width={WORLD_W}
      height={1080}
      viewBox={`0 0 ${WORLD_W} 1080`}
      style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}
    >
      <defs>
        <linearGradient id="picture-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BAE6FD" />
          <stop offset="1" stopColor="#E0F2FE" />
        </linearGradient>
        <linearGradient id="floor-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE7CF" />
          <stop offset="1" stopColor="#F6DDB8" />
        </linearGradient>
      </defs>

      {/* right wall (slightly warmer) + corner edge */}
      <rect x={1500} y={-600} width={WORLD_W - 1500} height={floorY + 600} fill="#FFF1DC" opacity={0.6} />
      <line x1={1500} y1={-600} x2={1500} y2={floorY} stroke="#EAD4B4" strokeWidth={4} />

      {/* floor + skirting */}
      <rect x={-600} y={floorY} width={WORLD_W + 1200} height={900} fill="url(#floor-grad)" />
      <rect x={-600} y={floorY} width={WORLD_W + 1200} height={12} fill="#EBD0A8" />

      {/* framed picture on the wall */}
      <g>
        <polygon
          points={`${frame.cx - frame.w / 2 + 18},${frame.y + frame.h} ${frame.cx + frame.w / 2 + 6},${frame.y + frame.h} ${frame.cx + frame.w / 2 + 40},${frame.y + frame.h + 34} ${frame.cx - frame.w / 2 + 52},${frame.y + frame.h + 34}`}
          fill={COLORS.shadow}
        />
        <rect x={frame.cx - frame.w / 2} y={frame.y} width={frame.w} height={frame.h} rx={14} fill={COLORS.oakDark} />
        <rect x={frame.cx - frame.w / 2 + 12} y={frame.y + 12} width={frame.w - 24} height={frame.h - 24} rx={6} fill="url(#picture-sky)" />
        <circle cx={frame.cx + 22} cy={frame.y + 58} r={16} fill="#FDE68A" />
        <path d={`M${frame.cx - 63} ${frame.y + 166} Q ${frame.cx - 20} ${frame.y + 96} ${frame.cx + 20} ${frame.y + 150} T ${frame.cx + 63} ${frame.y + 140} L ${frame.cx + 63} ${frame.y + 178} L ${frame.cx - 63} ${frame.y + 178} Z`} fill="#93C5FD" />
      </g>

      {/* potted plant */}
      <g>
        <ellipse cx={plant.cx + 26} cy={plant.bottomY - 4} rx={70} ry={10} fill={COLORS.shadow} />
        <g stroke="#65A30D" strokeWidth={7} strokeLinecap="round" fill="none">
          <path d={`M${plant.cx} ${plant.bottomY - 90} Q ${plant.cx - 10} ${plant.bottomY - 150} ${plant.cx - 48} ${plant.bottomY - 200}`} />
          <path d={`M${plant.cx} ${plant.bottomY - 90} Q ${plant.cx + 12} ${plant.bottomY - 160} ${plant.cx + 50} ${plant.bottomY - 190}`} />
          <path d={`M${plant.cx} ${plant.bottomY - 90} Q ${plant.cx} ${plant.bottomY - 170} ${plant.cx + 4} ${plant.bottomY - 240}`} />
        </g>
        <ellipse cx={plant.cx - 50} cy={plant.bottomY - 208} rx={22} ry={34} transform={`rotate(-40 ${plant.cx - 50} ${plant.bottomY - 208})`} fill="#84CC16" />
        <ellipse cx={plant.cx + 54} cy={plant.bottomY - 198} rx={22} ry={34} transform={`rotate(40 ${plant.cx + 54} ${plant.bottomY - 198})`} fill="#65A30D" />
        <ellipse cx={plant.cx + 4} cy={plant.bottomY - 252} rx={20} ry={36} fill="#84CC16" />
        <path d={`M${plant.cx - 46} ${plant.bottomY - 92} L ${plant.cx + 46} ${plant.bottomY - 92} L ${plant.cx + 58} ${plant.bottomY} L ${plant.cx - 58} ${plant.bottomY} Z`} fill={COLORS.oak} />
        <rect x={plant.cx - 54} y={plant.bottomY - 102} width={108} height={18} rx={6} fill={COLORS.oakDark} />
      </g>

      {/* wooden table */}
      <g>
        <polygon
          points={`${legL + 90},${table.legBottom} ${legR + legW - 20},${table.legBottom} ${legR + legW + 80},${table.legBottom + 34} ${legL + 180},${table.legBottom + 34}`}
          fill={COLORS.shadow}
        />
        <rect x={legL} y={table.bottomY - 4} width={legW} height={table.legBottom - table.bottomY + 4} rx={6} fill={COLORS.oakDark} />
        <rect x={legR} y={table.bottomY - 4} width={legW} height={table.legBottom - table.bottomY + 4} rx={6} fill={COLORS.oakDark} />
        <rect x={table.x1} y={table.topY + 34} width={table.x2 - table.x1} height={table.bottomY - table.topY - 34} rx={6} fill={COLORS.oakDark} />
        <rect x={table.x1} y={table.topY} width={table.x2 - table.x1} height={40} rx={10} fill={COLORS.oak} />
        <g stroke={COLORS.oakDark} strokeWidth={2} strokeOpacity={0.45} strokeLinecap="round">
          <line x1={table.x1 + 160} y1={table.topY + 14} x2={table.x1 + 420} y2={table.topY + 14} />
          <line x1={table.x1 + 900} y1={table.topY + 26} x2={table.x1 + 1180} y2={table.topY + 26} />
          <line x1={table.x2 - 700} y1={table.topY + 16} x2={table.x2 - 380} y2={table.topY + 16} />
        </g>
        {/* soft flat shadow of the glass on the table top */}
        <ellipse cx={LAYOUT.glass.cx + 14} cy={table.topY + 5} rx={160} ry={11} fill={COLORS.shadow} />
      </g>
    </svg>
  );
};
