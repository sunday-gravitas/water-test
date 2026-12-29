import plan from "./scene_plan.json";
import timingJson from "./timing.json";

export interface Segment {
  start: number;
  end: number;
}

export interface Timing {
  audioFile: string;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  tailPadSec: number;
  totalDurationSec: number;
  totalFrames: number;
  scenes: Record<string, { name: string; start: number; end: number; baseline: Segment; segments: Segment[] }>;
  cues: Record<string, number>;
  cueSources: Record<string, string>;
  silences: { start: number; end: number; mid: number; duration: number }[];
}

/** Declarative scene metadata (transcript + baseline cue map). */
export const PLAN = plan;
/** Calibrated timings produced by `npm run analyze:audio`. */
export const TIMING = timingJson as unknown as Timing;

export const FPS = TIMING.fps;
export const TOTAL_FRAMES = TIMING.totalFrames;
export const CUES = TIMING.cues;
export const SCENES = TIMING.scenes;
