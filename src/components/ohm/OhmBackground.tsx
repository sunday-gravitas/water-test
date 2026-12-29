import React from "react";
import { BackgroundSunburst } from "../BackgroundSunburst";
import { COLORS } from "../../utils/fonts";

const STEP = 48;
const DOTS: React.ReactNode[] = [];
for (let y = STEP / 2; y < 1080; y += STEP) {
  for (let x = STEP / 2; x < 1920; x += STEP) {
    DOTS.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} />);
  }
}

/** Warm cream canvas + rotating sunburst (0.14) + faint blueprint grid dots. */
export const OhmBackground: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => (
  <>
    <BackgroundSunburst frame={frame} fps={fps} opacity={0.14} />
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <g fill={COLORS.slate} fillOpacity={0.04}>
        {DOTS}
      </g>
    </svg>
  </>
);
