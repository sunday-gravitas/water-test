#!/usr/bin/env node
/**
 * verify_keyframes_ohm.mjs — mandatory visual QA gate for Warm Test #2 (OhmLawVideo).
 * Renders 9 keyframe PNGs into out/keyframes_ohm/ at cue-relative times and verifies each is a
 * non-empty 1920×1080 image. `--qa` adds extra transition moments to out/qa_ohm/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderKeyframes } from "./lib/keyframes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TIMING_PATH = path.join(ROOT, "src/data/ohm_timing.json");
const TIMING = JSON.parse(fs.readFileSync(TIMING_PATH, "utf8"));
const OUT_DIR = path.join(ROOT, "out", "keyframes_ohm");
const QA_DIR = path.join(ROOT, "out", "qa_ohm");

const c = TIMING.cues;
const S = TIMING.scenes;
const KEYFRAMES = [
  ["01_s1_water_high_pressure", c.tankRise + 3.0],
  ["02_s1_water_narrow_valve", c.narrowBadge + 0.8],
  ["03_s2_circuit_intro", S.scene2.start + 2.6],
  ["04_s2_circuit_labels", c.resistanceBadge + 1.0],
  ["05_s3_voltage_2x_bright", c.bulbCallout + 1.5],
  ["06_s4_resistance_hot_red", c.hotBadge + 1.2],
  ["07_s4_dim_bulb_low_ammeter", c.dimBulb + 1.0],
  ["08_s5_vi_graph_and_formula", c.formula + 1.2],
  ["09_s5_final_frame", (TIMING.totalFrames - 1) / TIMING.fps],
];
const EXTRA_QA = [
  ["q01_s1_start", 1.0],
  ["q02_s1_valve_descending", c.valveDescend + 0.9],
  ["q03_s2_morph_mid", S.scene2.start + 0.9],
  ["q04_s2_current_badge", c.currentBadge + 0.8],
  ["q05_s3_battery_snap", c.batterySnap + 0.5],
  ["q06_s3_ammeter_callout", c.ammeterCallout + 0.8],
  ["q07_s4_slider", c.slider + 0.9],
  ["q08_s4_needle_drop", c.needleDrop + 0.7],
  ["q09_s5_split_mid", S.scene5.start + 1.1],
  ["q10_s5_graph_drawing", c.graphDraw + 0.7],
  ["q11_s5_pills", c.pillR + 0.8],
  ["q12_s5_sparkles", c.sparkles + 1.0],
];

const withQa = process.argv.includes("--qa");
const jobs = [...KEYFRAMES.map(([n, s]) => [n, s, OUT_DIR]), ...(withQa ? EXTRA_QA.map(([n, s]) => [n, s, QA_DIR]) : [])];

renderKeyframes({ label: "verify_keyframes_ohm", root: ROOT, compositionId: "OhmLawVideo", timingPath: TIMING_PATH, jobs }).catch((err) => {
  console.error("[verify_keyframes_ohm] ERROR:", err?.stack ?? err);
  process.exit(1);
});
