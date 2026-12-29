#!/usr/bin/env node
/**
 * verify_keyframes.mjs — automated visual QA gate (run BEFORE the full MP4 render).
 *
 * Bundles the Remotion project once, renders 7 keyframe PNGs into out/keyframes/ at the
 * calibrated cue times and verifies that each file exists, is non-empty and is 1920×1080.
 * `--qa` additionally renders extra intermediate moments into out/qa/ for closer inspection.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "out", "keyframes");
const QA_DIR = path.join(ROOT, "out", "qa");
const TIMING = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/timing.json"), "utf8"));
const COMPOSITION_ID = "BaponVideo";
const TIMEOUT_MS = 120000; // Google Fonts are fetched inside Chromium; allow for a slow CDN
const EXPECTED = { width: TIMING.width, height: TIMING.height };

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

const pngSize = (file) => {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
};

const frameFor = (seconds) => Math.min(TIMING.totalFrames - 1, Math.max(0, Math.round(seconds * TIMING.fps)));

async function main() {
  const withQa = process.argv.includes("--qa");
  const jobs = withQa ? [...KEYFRAMES.map(([n, s]) => [n, s, OUT_DIR]), ...EXTRA_QA.map(([n, s]) => [n, s, QA_DIR])] : KEYFRAMES.map(([n, s]) => [n, s, OUT_DIR]);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (withQa) fs.mkdirSync(QA_DIR, { recursive: true });

  console.log("[verify_keyframes] bundling project…");
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
  const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps: {}, timeoutInMilliseconds: TIMEOUT_MS });
  if (composition.width !== EXPECTED.width || composition.height !== EXPECTED.height) {
    throw new Error(`composition is ${composition.width}x${composition.height}, expected ${EXPECTED.width}x${EXPECTED.height}`);
  }
  console.log(`[verify_keyframes] ${COMPOSITION_ID}: ${composition.width}x${composition.height} @ ${composition.fps}fps, ${composition.durationInFrames} frames`);

  const browser = await openBrowser("chrome");
  const results = [];
  try {
    for (const [name, seconds, dir] of jobs) {
      const output = path.join(dir, `${name}.png`);
      const frame = frameFor(seconds);
      const started = Date.now();
      await renderStill({ composition, serveUrl, output, frame, inputProps: {}, imageFormat: "png", puppeteerInstance: browser, timeoutInMilliseconds: TIMEOUT_MS });
      const size = pngSize(output);
      const ok = size && size.bytes > 0 && size.width === EXPECTED.width && size.height === EXPECTED.height;
      results.push({ name, output, frame, seconds, size, ok: Boolean(ok) });
      console.log(`[verify_keyframes] ${ok ? "OK " : "BAD"} ${path.relative(ROOT, output)}  frame ${frame} (t=${seconds.toFixed(2)}s)  ${size ? `${size.width}x${size.height}, ${(size.bytes / 1024).toFixed(0)} KB` : "unreadable"}  ${Date.now() - started}ms`);
    }
  } finally {
    await browser.close({ silent: true });
  }

  const bad = results.filter((r) => !r.ok);
  if (bad.length) {
    console.error(`[verify_keyframes] FAILED: ${bad.length} keyframe(s) missing/empty/wrong size`);
    process.exit(1);
  }
  console.log(`[verify_keyframes] PASSED: ${results.length} keyframe(s) verified at ${EXPECTED.width}x${EXPECTED.height}`);
}

main().catch((err) => {
  console.error("[verify_keyframes] ERROR:", err?.stack ?? err);
  process.exit(1);
});
