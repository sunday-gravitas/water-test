import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { OhmBackground } from "../../components/ohm/OhmBackground";
import { OhmScene1Water } from "./OhmScene1Water";
import { OhmCircuitStage } from "./OhmCircuitStage";
import { OhmScene5Summary } from "./OhmScene5Summary";
import { OHM_CUES, OHM_SCENES, OHM_TIMING } from "../../data/ohm_timing";
import { COLORS } from "../../utils/fonts";
import { easeInOut, interp, lerp } from "../../utils/anim";

/**
 * ওহমের সূত্র (V = IR) — Warm Test #2.
 * Water analogy → morph to the circuit → voltage ×2 → resistance ×3 → Ohm's law synthesis.
 * Every motion is driven by the coupled physics tables in utils/ohmPhysics.ts.
 */
export const OhmLawVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const S = OHM_SCENES;
  const c = OHM_CUES;

  // scene 1 → 2: crossfade morph (water system out, circuit in)
  const morph = interp(t, [S.scene2.start, S.scene2.start + 1.9], [0, 1], easeInOut);
  const waterOpacity = 1 - interp(morph, [0, 0.6], [0, 1]);
  const waterScale = 1 + 0.06 * morph;
  const circuitOpacity = interp(morph, [0.35, 1], [0, 1]);

  // circuit layer: gentle zoom in scene 3, then split-screen shrink for the summary
  const zoom = 1 + 0.06 * interp(t, [S.scene3.start, S.scene3.start + 1.5], [0, 1], easeInOut);
  const split = interp(t, [S.scene5.start, c.splitEnd], [0, 1], easeInOut);
  const scale = lerp(zoom, 0.42, split);
  const tx = lerp(0, -480, split);
  const ty = lerp(0, 10, split);
  const badgesOpacity = 1 - interp(t, [S.scene5.start, S.scene5.start + 0.8], [0, 1]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.canvas, overflow: "hidden" }}>
      <OhmBackground frame={frame} fps={fps} />

      <OhmScene1Water frame={frame} fps={fps} t={t} opacity={waterOpacity} scale={waterScale} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: circuitOpacity,
          transformOrigin: "960px 590px",
          transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${scale.toFixed(4)})`,
        }}
      >
        <OhmCircuitStage frame={frame} fps={fps} t={t} badges={badgesOpacity} />
      </div>

      <OhmScene5Summary frame={frame} fps={fps} t={t} />

      <Audio src={staticFile(OHM_TIMING.audioFile)} />
    </AbsoluteFill>
  );
};
