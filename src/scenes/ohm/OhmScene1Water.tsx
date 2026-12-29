import React from "react";
import { AbsoluteFill } from "remotion";
import { PillBadge } from "../../components/PillBadge";
import { WaterSystemSVG } from "../../components/ohm/WaterSystemSVG";
import { OHM_CUES } from "../../data/ohm_timing";
import { popIn, secToFrame } from "../../utils/anim";

export interface OhmSceneProps {
  frame: number;
  fps: number;
  t: number;
}

/** Scene 1 — water pipe analogy: higher tank = more pressure; narrow pipe = slower flow. */
export const OhmScene1Water: React.FC<OhmSceneProps & { opacity: number; scale: number }> = ({ frame, fps, t, opacity, scale }) => {
  if (opacity <= 0) return null;
  const c = OHM_CUES;
  const pressurePop = popIn(frame, fps, secToFrame(c.pressureBadge, fps));
  const narrowPop = popIn(frame, fps, secToFrame(c.narrowBadge, fps));
  // the pressure badge hands over to the "narrow pipe" badge
  const pressureFade = 1 - Math.min(1, Math.max(0, (t - c.valveDescend) / 0.6));
  void t;
  return (
    <AbsoluteFill style={{ opacity, transform: `scale(${scale})`, transformOrigin: "960px 540px" }}>
      <WaterSystemSVG frame={frame} t={t} />
      <PillBadge x={1520} y={292} text="উঁচু ট্যাংক = বেশি চাপ" color="#0EA5E9" scale={pressurePop} opacity={pressureFade} fontSize={40} />
      <PillBadge x={1200} y={862} text="সরু পাইপ = গতি কম" color="#EF4444" scale={narrowPop} fontSize={40} />
    </AbsoluteFill>
  );
};
