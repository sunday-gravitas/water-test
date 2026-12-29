import React from "react";
import { Composition } from "remotion";
import { BaponVideo } from "./scenes/BaponVideo";
import { FPS, TIMING, TOTAL_FRAMES } from "./data/timing";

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
    </>
  );
};
