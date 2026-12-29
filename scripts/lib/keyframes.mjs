/**
 * Shared keyframe-QA renderer: bundles the project once, renders named PNG stills at
 * cue-relative times and verifies each is a non-empty 1920×1080 image.
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

export const TIMEOUT_MS = 120000; // Google Fonts are fetched inside Chromium; allow for a slow CDN

const pngSize = (file) => {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
};

/**
 * @param {{ label: string; root: string; compositionId: string; timingPath: string;
 *           jobs: Array<[name: string, seconds: number, outDir: string]> }} opts
 * @returns {Promise<Array<{ name: string, output: string, frame: number, seconds: number, ok: boolean }>>}
 */
export async function renderKeyframes({ label, root, compositionId, timingPath, jobs }) {
  const timing = JSON.parse(fs.readFileSync(timingPath, "utf8"));
  const expected = { width: timing.width, height: timing.height };
  for (const dir of new Set(jobs.map((j) => j[2]))) fs.mkdirSync(dir, { recursive: true });

  console.log(`[${label}] bundling project…`);
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
  const composition = await selectComposition({ serveUrl, id: compositionId, inputProps: {}, timeoutInMilliseconds: TIMEOUT_MS });
  if (composition.width !== expected.width || composition.height !== expected.height) {
    throw new Error(`composition is ${composition.width}x${composition.height}, expected ${expected.width}x${expected.height}`);
  }
  console.log(`[${label}] ${compositionId}: ${composition.width}x${composition.height} @ ${composition.fps}fps, ${composition.durationInFrames} frames`);

  const browser = await openBrowser("chrome");
  const results = [];
  try {
    for (const [name, seconds, dir] of jobs) {
      const output = path.join(dir, `${name}.png`);
      const frame = Math.min(timing.totalFrames - 1, Math.max(0, Math.round(seconds * timing.fps)));
      const started = Date.now();
      await renderStill({ composition, serveUrl, output, frame, inputProps: {}, imageFormat: "png", puppeteerInstance: browser, timeoutInMilliseconds: TIMEOUT_MS });
      const size = pngSize(output);
      const ok = Boolean(size && size.bytes > 0 && size.width === expected.width && size.height === expected.height);
      results.push({ name, output, frame, seconds, ok });
      console.log(
        `[${label}] ${ok ? "OK " : "BAD"} ${path.relative(root, output)}  frame ${frame} (t=${seconds.toFixed(2)}s)  ${size ? `${size.width}x${size.height}, ${(size.bytes / 1024).toFixed(0)} KB` : "unreadable"}  ${Date.now() - started}ms`,
      );
    }
  } finally {
    await browser.close({ silent: true });
  }

  const bad = results.filter((r) => !r.ok);
  if (bad.length) {
    console.error(`[${label}] FAILED: ${bad.length} keyframe(s) missing/empty/wrong size`);
    process.exit(1);
  }
  console.log(`[${label}] PASSED: ${results.length} keyframe(s) verified at ${expected.width}x${expected.height}`);
  return results;
}
