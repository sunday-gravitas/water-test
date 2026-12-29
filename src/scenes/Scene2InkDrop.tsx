import React from "react";
import { CrossedSpoonIcon, PillBadge } from "../components/PillBadge";
import { DropperSVG, FallingDrop } from "../components/DropperSVG";
import { COLORS } from "../utils/fonts";
import { LAYOUT, glassWaterTop } from "../utils/layout";
import { clamp01, easeIn, easeInOut, interp, lerp, popIn, secToFrame } from "../utils/anim";
import { SceneProps } from "./Scene1Perfume";

/** Dropper hover position (tip y, world space) above the glass rim. */
const HOVER_TIP_Y = 345;
const FALL_SECONDS = 0.45;

export const Scene2InkDrop: React.FC<SceneProps> = ({ frame, fps, T }) => {
  const t = frame / fps;
  const c = T.cues;
  const { cx } = LAYOUT.glass;
  const waterTop = glassWaterTop(LAYOUT.glass.bottomY);
  const hit = c.dropHitsWater;

  const enter = popIn(frame, fps, secToFrame(c.dropperEnter, fps));
  const exit = easeIn(clamp01((t - (hit + 0.55)) / 0.6));
  const tipY = lerp(-380, HOVER_TIP_Y, enter) - 820 * exit;
  const squeeze = interp(t, [hit - 0.95, hit - 0.75, hit - 0.35], [0, 1, 0], easeInOut);
  const dropForm = interp(t, [hit - 0.78, hit - 0.45, hit - 0.44], [0, 1, 0]);
  // the "no stirring" badge leaves with the camera as we dive into the glass
  const badgeFade = 1 - interp(t, [T.scenes.scene3.start, T.scenes.scene3.start + 0.8], [0, 1]);

  // one drop: accelerating (gravity) fall from the tip to the water surface
  const fp = (t - (hit - FALL_SECONDS)) / FALL_SECONDS;
  const falling = fp >= 0 && fp < 1;
  const dropY = lerp(HOVER_TIP_Y + 20, waterTop - 4, fp * fp);
  const stretch = 1 + 0.45 * fp;

  const spoonPop = popIn(frame, fps, secToFrame(c.spoonBadge, fps));

  return (
    <>
      <DropperSVG x={cx} tipY={tipY} squeeze={squeeze} dropForm={dropForm} opacity={1 - exit} />
      {falling ? <FallingDrop x={cx} y={dropY} stretch={stretch} /> : null}
      <PillBadge x={cx + 500} y={520} text="চামচ দিয়ে নাড়া ছাড়াই!" color={COLORS.coral} icon={<CrossedSpoonIcon />} scale={spoonPop} opacity={badgeFade} fontSize={40} />
    </>
  );
};
