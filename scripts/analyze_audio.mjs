#!/usr/bin/env node
/**
 * analyze_audio.mjs — programmatic audio timing calibration.
 *
 *  1. ffprobe  → exact durationSec of the voiceover.
 *  2. +1.2 s   → clean visual tail pad (totalDurationSec).
 *  3. ffmpeg silencedetect (noise=-32dB, d=0.35) → natural pauses between sentences/paragraphs.
 *  4. Snap the 4 scene boundaries to the nearest silence midpoint (longer pauses win, within a
 *     tolerance of the baseline; otherwise the baseline is kept). Each scene is then split into
 *     sentence "segments" (speech between silences) and cues are resolved from the anchors in
 *     src/data/scene_plan.json:
 *        { "segment": i, "at": f }   → fraction f (0..1) of the i-th speech segment in the scene
 *        { "silenceMid": i }         → midpoint of the i-th silence inside the scene
 *        { "afterCue": "x", "delay": d } → d seconds after cue x
 *        { "beforeEnd": s }          → s seconds before the (padded) end
 *        number                      → proportional scaling inside the re-timed scene (baseline fallback)
 * Output: src/data/timing.json (consumed by the Remotion composition).
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// CLI: --audio <path>  --plan <scene plan json>  --out <timing json>  (defaults = Warm Test #1)
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
};
const AUDIO_REL = arg("audio", "public/audio/warm_test_1.wav");
const AUDIO = path.resolve(ROOT, AUDIO_REL);
const PLAN = path.resolve(ROOT, arg("plan", "src/data/scene_plan.json"));
const OUT = path.resolve(ROOT, arg("out", "src/data/timing.json"));
const MIN_SEGMENT_SEC = 0.3; // shorter "speech segments" are breaths/clicks, not sentences

const TAIL_PAD_SEC = 1.2;
const SILENCE_NOISE = "-32dB";
const SILENCE_MIN_SEC = 0.35;
const SNAP_TOLERANCE_SEC = 3.0;
const DURATION_WEIGHT = 1.5; // longer pauses are more likely paragraph breaks

const r3 = (n) => Math.round(n * 1000) / 1000;

function fail(msg) {
  console.error(`\n[analyze_audio] ERROR: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(AUDIO)) fail(`voiceover not found at ${AUDIO_REL}`);
if (!fs.existsSync(PLAN)) fail("src/data/scene_plan.json is missing");
const plan = JSON.parse(fs.readFileSync(PLAN, "utf8"));
const fps = plan.fps ?? 30;

// 1. exact duration via ffprobe ------------------------------------------------
const durationSec = Number.parseFloat(
  execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", AUDIO], {
    encoding: "utf8",
  }).trim(),
);
if (!Number.isFinite(durationSec) || durationSec <= 0) fail("ffprobe could not read the audio duration");

// 2. tail pad ------------------------------------------------------------------
const totalDurationSec = durationSec + TAIL_PAD_SEC;
const totalFrames = Math.ceil(totalDurationSec * fps);

// 3. silence detection via ffmpeg ---------------------------------------------
const probe = spawnSync(
  "ffmpeg",
  ["-hide_banner", "-nostats", "-i", AUDIO, "-af", `silencedetect=noise=${SILENCE_NOISE}:d=${SILENCE_MIN_SEC}`, "-f", "null", "-"],
  { encoding: "utf8" },
);
const stderr = probe.stderr ?? "";
if (probe.error) fail(`could not run ffmpeg: ${probe.error.message}`);
if (!stderr) fail("ffmpeg silencedetect produced no output");

const silences = [];
let pendingStart = null;
for (const line of stderr.split(/\r?\n/)) {
  const s = /silence_start:\s*(-?[\d.]+)/.exec(line);
  const e = /silence_end:\s*(-?[\d.]+)/.exec(line);
  if (s) pendingStart = Number.parseFloat(s[1]);
  if (e && pendingStart !== null) {
    const start = Math.max(0, pendingStart);
    const end = Math.min(durationSec, Number.parseFloat(e[1]));
    if (end - start >= SILENCE_MIN_SEC - 1e-6) {
      silences.push({ start: r3(start), end: r3(end), mid: r3((start + end) / 2), duration: r3(end - start) });
    }
    pendingStart = null;
  }
}
// A trailing silence that runs to the end of file has no silence_end line.
if (pendingStart !== null) {
  const start = Math.max(0, pendingStart);
  silences.push({ start: r3(start), end: r3(durationSec), mid: r3((start + durationSec) / 2), duration: r3(durationSec - start) });
}
// silencedetect splits one pause when the level flickers around the threshold → merge back
const mergedSilences = [];
for (const s of silences) {
  const last = mergedSilences[mergedSilences.length - 1];
  if (last && s.start - last.end <= 0.05) {
    last.end = s.end;
    last.mid = r3((last.start + last.end) / 2);
    last.duration = r3(last.end - last.start);
  } else mergedSilences.push({ ...s });
}
silences.length = 0;
silences.push(...mergedSilences);

console.log(`[analyze_audio] ${path.relative(ROOT, AUDIO)}: duration=${durationSec.toFixed(3)}s  →  +${TAIL_PAD_SEC}s tail = ${totalDurationSec.toFixed(3)}s (${totalFrames} frames @ ${fps}fps)`);
console.log(`[analyze_audio] detected ${silences.length} silence(s) (noise=${SILENCE_NOISE}, d>=${SILENCE_MIN_SEC}s):`);
for (const s of silences) console.log(`    ${s.start.toFixed(2)}s → ${s.end.toFixed(2)}s  (mid ${s.mid.toFixed(2)}s, ${s.duration.toFixed(2)}s)`);

// 4. snap scene boundaries to silence midpoints --------------------------------
const scenes = plan.scenes;
const boundaries = [];
const used = new Set();
for (let i = 0; i < scenes.length - 1; i++) {
  const baseline = scenes[i].end;
  let best = -1;
  let bestScore = -Infinity;
  silences.forEach((s, idx) => {
    if (used.has(idx)) return;
    const delta = Math.abs(s.mid - baseline);
    if (delta > SNAP_TOLERANCE_SEC) return;
    const score = DURATION_WEIGHT * s.duration - 0.5 * delta;
    if (score > bestScore) {
      bestScore = score;
      best = idx;
    }
  });
  const ok = best >= 0;
  if (ok) used.add(best);
  boundaries.push({
    sceneIndex: i,
    baseline,
    snapped: ok ? silences[best].mid : baseline,
    method: ok ? "silence-midpoint" : "baseline",
    silence: ok ? silences[best] : null,
  });
}

const scenesOut = {};
const cuesOut = {};
const cueSources = {};
scenes.forEach((sc, i) => {
  const start = i === 0 ? 0 : boundaries[i - 1].snapped;
  const end = i === scenes.length - 1 ? totalDurationSec : boundaries[i].snapped;
  const baselineStart = sc.start;
  const baselineEnd = i === scenes.length - 1 ? sc.end : sc.end;
  const proportionalScale = (end - start) / (baselineEnd - baselineStart);

  // Speech segments inside this scene (between silences whose midpoint falls inside the scene).
  const inner = silences.filter((s) => s.mid > start + 1e-6 && s.mid < end - 1e-6);
  const segments = [];
  let cursor = start;
  for (const s of inner) {
    if (s.start > cursor) segments.push({ start: cursor, end: s.start });
    cursor = Math.max(cursor, s.end);
  }
  const speechEnd = Math.min(end, durationSec);
  if (speechEnd > cursor) segments.push({ start: cursor, end: speechEnd });
  // drop breaths / clicks so they never shift the segment indices used by cue anchors
  const usable = segments.filter((sg) => sg.end - sg.start >= MIN_SEGMENT_SEC);

  scenesOut[sc.id] = {
    name: sc.name,
    start: r3(start),
    end: r3(end),
    baseline: { start: baselineStart, end: r3(baselineEnd) },
    segments: usable.map((sg) => ({ start: r3(sg.start), end: r3(sg.end) })),
    silences: inner.map((s) => ({ ...s })),
  };

  const resolve = (key) => {
    if (key in cueSources) return cuesOut[key];
    const spec = (sc.cues ?? {})[key];
    if (spec === undefined) return undefined;
    if (typeof spec === "number") {
      cuesOut[key] = r3(start + (spec - baselineStart) * proportionalScale);
      cueSources[key] = "proportional";
      return cuesOut[key];
    }
    const a = spec.anchor ?? {};
    let value;
    let method;
    if (a.segment !== undefined) {
      const sg = usable[a.segment - 1];
      if (!sg) fail(`cue "${key}": scene ${sc.id} has no segment ${a.segment} (has ${usable.length})`);
      value = sg.start + (sg.end - sg.start) * (a.at ?? 0);
      method = `segment ${a.segment} @ ${(a.at ?? 0)}`;
    } else if (a.silenceMid !== undefined) {
      const s = inner[a.silenceMid - 1];
      if (!s) fail(`cue "${key}": scene ${sc.id} has no silence ${a.silenceMid} (has ${inner.length})`);
      value = s.mid;
      method = `silence ${a.silenceMid} midpoint`;
    } else if (a.afterCue !== undefined) {
      value = resolve(a.afterCue) + (a.delay ?? 0);
      method = `after "${a.afterCue}" +${a.delay ?? 0}s`;
    } else if (a.beforeEnd !== undefined) {
      value = totalDurationSec - a.beforeEnd;
      method = `end − ${a.beforeEnd}s`;
    } else {
      fail(`cue "${key}" in scene ${sc.id} has an unknown anchor`);
    }
    cuesOut[key] = r3(value);
    cueSources[key] = method;
    return cuesOut[key];
  };
  for (const key of Object.keys(sc.cues ?? {})) resolve(key);
});
cuesOut.end = r3(totalDurationSec);

const timing = {
  audioFile: path.relative(ROOT, AUDIO).replace(/\\/g, "/").replace(/^public\//, ""),
  source: path.relative(ROOT, AUDIO).replace(/\\/g, "/"),
  scenePlan: path.relative(ROOT, PLAN).replace(/\\/g, "/"),
  fps,
  width: plan.width,
  height: plan.height,
  durationSec: r3(durationSec),
  tailPadSec: TAIL_PAD_SEC,
  totalDurationSec: r3(totalDurationSec),
  totalFrames,
  silenceDetection: { noise: SILENCE_NOISE, minDurationSec: SILENCE_MIN_SEC, snapToleranceSec: SNAP_TOLERANCE_SEC },
  silences,
  sceneBoundaries: boundaries.map((b) => ({ afterScene: scenes[b.sceneIndex].id, baseline: b.baseline, snapped: r3(b.snapped), method: b.method })),
  scenes: scenesOut,
  cues: cuesOut,
  cueSources: cueSources,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(timing, null, 2) + "\n");
console.log("[analyze_audio] scene boundaries:");
for (const b of timing.sceneBoundaries) console.log(`    ${b.afterScene} ends @ ${b.snapped.toFixed(2)}s  (baseline ${b.baseline.toFixed(2)}s, ${b.method})`);
console.log("[analyze_audio] cues:");
for (const [k, v] of Object.entries(cuesOut)) console.log(`    ${k.padEnd(18)} ${v.toFixed(2)}s   ${cueSources[k] ?? ""}`);
console.log(`[analyze_audio] wrote ${path.relative(ROOT, OUT)}`);
