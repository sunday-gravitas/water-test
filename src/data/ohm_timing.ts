import ohmTimingJson from "./ohm_timing.json";
import ohmPlan from "./ohm_scene_plan.json";
import type { Timing } from "./timing";

/** Warm Test #2 scene metadata (transcript + baseline cue map). */
export const OHM_PLAN = ohmPlan;
/** Calibrated timings produced by `npm run ohm:analyze`. */
export const OHM_TIMING = ohmTimingJson as unknown as Timing;

export const OHM_FPS = OHM_TIMING.fps;
export const OHM_TOTAL_FRAMES = OHM_TIMING.totalFrames;
export const OHM_CUES = OHM_TIMING.cues;
export const OHM_SCENES = OHM_TIMING.scenes;
