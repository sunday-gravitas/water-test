#!/usr/bin/env node
/**
 * verify_render.mjs — ffprobe gate for out/bapon_diffusion_1080p.mp4.
 * Confirms a 1920x1080 h264 video stream, an AAC audio stream and the expected duration.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
// CLI: --file <mp4>  --timing <timing json>  (defaults = Warm Test #1)
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
};
const FILE = path.resolve(ROOT, arg("file", "out/bapon_diffusion_1080p.mp4"));
const TIMING = JSON.parse(fs.readFileSync(path.resolve(ROOT, arg("timing", "src/data/timing.json")), "utf8"));

if (!fs.existsSync(FILE)) {
  console.error(`[verify_render] FAILED: ${path.relative(ROOT, FILE)} does not exist`);
  process.exit(1);
}
const probe = spawnSync("ffprobe", ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", FILE], { encoding: "utf8" });
if (probe.status !== 0) {
  console.error("[verify_render] FAILED: ffprobe error", probe.stderr);
  process.exit(1);
}
const meta = JSON.parse(probe.stdout);
const video = meta.streams.find((s) => s.codec_type === "video");
const audio = meta.streams.find((s) => s.codec_type === "audio");
const duration = Number.parseFloat(meta.format?.duration ?? "0");
const problems = [];
if (!video) problems.push("no video stream");
else {
  if (video.codec_name !== "h264") problems.push(`video codec is ${video.codec_name}, expected h264`);
  if (video.width !== TIMING.width || video.height !== TIMING.height) problems.push(`video is ${video.width}x${video.height}, expected ${TIMING.width}x${TIMING.height}`);
  if (String(video.r_frame_rate) !== `${TIMING.fps}/1`) problems.push(`frame rate is ${video.r_frame_rate}, expected ${TIMING.fps}/1`);
  if (video.pix_fmt !== "yuv420p") problems.push(`pixel format is ${video.pix_fmt}, expected yuv420p`);
}
if (!audio) problems.push("no audio stream");
else if (audio.codec_name !== "aac") problems.push(`audio codec is ${audio.codec_name}, expected aac`);
if (Math.abs(duration - TIMING.totalDurationSec) > 0.25) problems.push(`duration is ${duration.toFixed(3)}s, expected ≈${TIMING.totalDurationSec.toFixed(3)}s`);

console.log("[verify_render] ffprobe summary:");
console.log(`    file      ${path.relative(ROOT, FILE)}  ${(Number(meta.format.size) / 1048576).toFixed(2)} MB`);
if (video) console.log(`    video     ${video.codec_name} ${video.width}x${video.height} ${video.pix_fmt} @ ${video.r_frame_rate} (${video.nb_frames ?? "?"} frames)`);
if (audio) console.log(`    audio     ${audio.codec_name} ${audio.sample_rate} Hz ${audio.channels} ch`);
console.log(`    duration  ${duration.toFixed(3)}s (expected ≈${TIMING.totalDurationSec.toFixed(3)}s = voiceover ${TIMING.durationSec}s + ${TIMING.tailPadSec}s tail)`);

if (problems.length) {
  console.error(`[verify_render] FAILED: ${problems.join("; ")}`);
  process.exit(1);
}
console.log("[verify_render] PASSED");
