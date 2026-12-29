import React from "react";
import { Composition } from "remotion";
import { BaponVideo } from "./scenes/BaponVideo";
import { OhmLawVideo } from "./scenes/ohm/OhmLawVideo";
import { FPS, TIMING, TOTAL_FRAMES } from "./data/timing";
import { OHM_FPS, OHM_TIMING, OHM_TOTAL_FRAMES } from "./data/ohm_timing";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BaponVideo"
        component={BaponVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={TIMING.width}
        height={TIMING.height}
      />
      {/* Warm Test #2 — ওহমের সূত্র (V = IR) */}
      <Composition
        id="OhmLawVideo"
        component={OhmLawVideo}
        durationInFrames={OHM_TOTAL_FRAMES}
        fps={OHM_FPS}
        width={OHM_TIMING.width}
        height={OHM_TIMING.height}
      />
    </>
  );
};
