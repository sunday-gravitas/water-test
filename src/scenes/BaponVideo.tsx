import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BackgroundSunburst } from "../components/BackgroundSunburst";
import { RoomTableSVG } from "../components/RoomTableSVG";
import { WaterGlassSVG } from "../components/WaterGlassSVG";
import { Scene1Perfume } from "./Scene1Perfume";
import { Scene2InkDrop } from "./Scene2InkDrop";
import { Scene3MicroZoom } from "./Scene3MicroZoom";
import { Scene4Summary } from "./Scene4Summary";
import { Camera, cameraTransform, worldToScreen } from "../utils/camera";
import { LAYOUT, glassWaterTop } from "../utils/layout";
import { COLORS } from "../utils/fonts";
import { easeInOut, easeOut, interp, lerp } from "../utils/anim";
import { CUES, FPS, SCENES, TIMING, TOTAL_FRAMES } from "../data/timing";

const PAN_SECONDS = 2.3;
const LENS_FULL_RADIUS = 2700; // > frame diagonal → fully covers 1920×1080

/** Camera path: room corner → pan to the table → push in → zoom into glass → pull back to summary. */
const getCamera = (t: number): Camera => {
  const s2 = SCENES.scene2.start;
  const s3 = SCENES.scene3.start;
  const s4 = SCENES.scene4.start;
  const panEnd = s2 + PAN_SECONDS;
  let x = interp(t, [s2, panEnd], [960, LAYOUT.scene2CameraX], easeInOut);
  let y = 540;
  let s = interp(t, [panEnd, s3], [1, 1.06], easeInOut);
  const zoomIn = interp(t, [s3, CUES.zoomInEnd], [0, 1], easeInOut);
  s = lerp(s, 1.55, zoomIn);
  y = lerp(y, 590, zoomIn);
  const zoomOut = interp(t, [s4, CUES.zoomOutEnd], [0, 1], easeInOut);
  s = lerp(s, 1, zoomOut);
  x = lerp(x, LAYOUT.scene4CameraX, zoomOut);
  y = lerp(y, 540, zoomOut);
  return { x, y, scale: s };
};

/**
 * ব্যাপন (Diffusion) — one continuous world, camera-driven transitions, every animation
 * a deterministic function of the frame, every cue read from src/data/timing.json.
 */
export const BaponVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s3 = SCENES.scene3.start;
  const s4 = SCENES.scene4.start;

  const cam = getCamera(t);

  // lens iris: opens through the glass (scene 3), closes again (scene 4)
  const open = t < s4 ? interp(t, [s3 + 0.35, CUES.zoomInEnd], [0, 1], easeInOut) : interp(t, [s4, CUES.zoomOutEnd], [1, 0], easeInOut);
  const focusWorld = { x: LAYOUT.glass.cx, y: glassWaterTop() + 70 };
  const lensCenter = worldToScreen(cam, focusWorld.x, focusWorld.y);
  const lens = { cx: lensCenter.x, cy: lensCenter.y, r: LENS_FULL_RADIUS * open, open };

  // ink state of the glass
  const hit = CUES.dropHitsWater;
  const inkProgress = interp(t, [hit + 0.08, hit + 2.3], [0, 1], easeOut);
  // cloud: fast while the glass is on screen, then finishing while hidden behind the lens
  const cloudProgress = 0.8 * interp(t, [CUES.inkSpread, CUES.zoomInEnd + 0.6], [0, 1], easeOut) + 0.2 * interp(t, [CUES.zoomInEnd + 0.6, s4 + 1.2], [0, 1], easeInOut);
  const uniform = interp(t, [s4 + 0.9, CUES.zoomOutEnd], [0, 1], easeInOut);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.canvas, overflow: "hidden" }}>
      <BackgroundSunburst frame={frame} fps={fps} />

      {/* world space */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: cameraTransform(cam), overflow: "visible" }}>
        <RoomTableSVG />
        <Scene1Perfume frame={frame} fps={fps} T={TIMING} />
        <WaterGlassSVG cx={LAYOUT.glass.cx} bottomY={LAYOUT.glass.bottomY} frame={frame} t={t} hitTime={hit} inkProgress={inkProgress} cloudProgress={cloudProgress} uniform={uniform} />
        <Scene2InkDrop frame={frame} fps={fps} T={TIMING} />
      </div>

      {/* screen space overlays */}
      <Scene3MicroZoom frame={frame} fps={fps} T={TIMING} lens={lens} />
      <Scene4Summary frame={frame} fps={fps} T={TIMING} />

      <Audio src={staticFile(TIMING.audioFile)} />
    </AbsoluteFill>
  );
};

export const VIDEO_META = { fps: FPS, totalFrames: TOTAL_FRAMES, durationSec: TIMING.totalDurationSec };
