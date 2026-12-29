#!/usr/bin/env node
/**
 * verify_keyframes.mjs — automated visual QA gate for Warm Test #1 (run BEFORE the full render).
 * Bundles the project once, renders 7 keyframe PNGs into out/keyframes/ at the calibrated cue
 * times and verifies each is a non-empty 1920×1080 image. `--qa` adds extra frames to out/qa/.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderKeyframes } from "./lib/keyframes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TIMING_PATH = path.join(ROOT, "src/data/timing.json");
const TIMING = JSON.parse((await import("node:fs")).readFileSync(TIMING_PATH, "utf8"));
const OUT_DIR = path.join(ROOT, "out", "keyframes");
const QA_DIR = path.join(ROOT, "out", "qa");

const c = TIMING.cues;
const S = TIMING.scenes;
const KEYFRAMES = [
  ["01_scene1_spray", c.spray + 0.9],
  ["02_scene2_drop", c.dropHitsWater - 0.12],
  ["03_scene2_diffusion", c.inkSpread + 1.6],
  ["04_scene3_high_density", c.highDensityBadge + 1.0],
  ["05_scene3_low_density", c.lowDensityBadge + 1.2],
  ["06_scene4_summary", c.takeawayBanner + 1.5],
  ["07_final_frame", (TIMING.totalFrames - 1) / TIMING.fps],
];
const EXTRA_QA = [
  ["q01_scene1_badge", c.spray + 2.7],
  ["q02_scene1_question", c.questionBubble + 1.3],
  ["q03_pan_mid", S.scene2.start + 1.15],
  ["q04_dropper", c.dropHitsWater - 0.7],
  ["q05_spoon_badge", c.spoonBadge + 0.9],
  ["q06_lens_mid", S.scene3.start + 1.5],
  ["q07_spreading", c.phase3B + 1.5],
  ["q08_zoomout_mid", S.scene4.start + 1.3],
  ["q09_header", c.flowDiagram + 0.5],
  ["q10_sparkles", c.sparkles + 0.9],
];

const withQa = process.argv.includes("--qa");
const jobs = [...KEYFRAMES.map(([n, s]) => [n, s, OUT_DIR]), ...(withQa ? EXTRA_QA.map(([n, s]) => [n, s, QA_DIR]) : [])];

renderKeyframes({ label: "verify_keyframes", root: ROOT, compositionId: "BaponVideo", timingPath: TIMING_PATH, jobs }).catch((err) => {
  console.error("[verify_keyframes] ERROR:", err?.stack ?? err);
  process.exit(1);
});
