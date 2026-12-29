# Bengali 2D Science Explainers — Remotion + SVG

A JSON-driven **Remotion (React + TypeScript + SVG)** pipeline that turns a Bengali voiceover into a
studio-grade 2D flat-vector explainer and uploads it to Google Drive.

| Composition | Lesson | Audio | Output |
| --- | --- | --- | --- |
| `BaponVideo` (Warm Test #1) | ব্যাপন (Diffusion): এক ফোঁটা নীল কালি পুরো গ্লাসে ছড়ায় কেন? | `public/audio/warm_test_1.wav` | `out/bapon_diffusion_1080p.mp4` |
| `OhmLawVideo` (Warm Test #2) | ওহমের সূত্র (V = IR): ভোল্টেজ, কারেন্ট আর রোধের লড়াই! | `public/audio/ohm_audio.wav` (pulled from Drive) | `out/ohm_law_1080p.mp4` |

Both compositions share the fonts, PRNG, animation helpers, pill badges and the Drive/QA scripts.
Every render is 1920×1080, 30 fps, H.264 (CRF 18) / AAC.

## How it works

```
public/audio/warm_test_1.wav   ──ffprobe + silencedetect──▶  src/data/timing.json   (npm run analyze:audio)
src/data/scene_plan.json       (transcript + baseline cue map + anchors)
src/scenes/*.tsx               (4 scenes in one continuous world; camera pans/zooms between them)
src/components/*.tsx           (hand-crafted inline SVG: perfume bottle, water glass, dropper, particles…)
```

* **Timing calibration** — `scripts/analyze_audio.mjs` detects the natural pauses in the voiceover
  (`ffmpeg silencedetect=noise=-32dB:d=0.35`), snaps the 4 scene boundaries to silence midpoints, splits each
  scene into speech segments and resolves every visual cue from its anchor (falling back to the baseline map).
  A 1.2 s visual tail pad is appended.
* **Deterministic motion** — no `Math.random()` in render code. Every particle trajectory, collision and
  sparkle derives from a seeded `mulberry32` PRNG and is a pure function of the frame → flicker-free parallel rendering.
* **Bengali typography** — `@remotion/google-fonts` loads **Baloo Da 2** (titles/badges) and **Hind Siliguri**
  (explanations); the renderer waits for the woff2 files so conjuncts (যুক্তবর্ণ) never fall back.
  `fonts-noto-core` / `fonts-lohit-bengali` are installed as system fallbacks.

## Warm Test #2 — ওহমের সূত্র (coupled physics)

* `src/utils/ohmPhysics.ts` is the single source of truth: `voltage(t)`, `resistance(t)`, `current(t) = V/R`.
  Electron positions are **phase-integrated** (`phase[f] = Σ current(f)·k/fps`), so the 24 dots accelerate /
  decelerate smoothly and never jump when V or R change. The ammeter needle is a spring-damped follower of the
  current (subtle micro-overshoot), the bulb glow follows the current with a filament thermal lag and the
  resistor's thermal state follows the resistance.
* Scenes: water-pipe analogy → crossfade morph to the circuit → voltage ×2 → resistance ×3 (slider, pinch guides,
  red-hot resistor with heat shimmer) → split-screen Ohm's-law summary with a live V–I graph and the `V = I × R` banner.
* Audio comes straight from Google Drive (`shohoj animation/audio/ohm_audio.wav`) via `scripts/download_from_gdrive.mjs`.

## Codespaces

Open the repo in a GitHub Codespace — `.devcontainer/devcontainer.json` (Node 20) installs ffmpeg, Chromium
runtime libraries and Bengali fonts on create, runs `npm install` and pre-downloads Chrome Headless Shell.

For Drive download/upload, add these **Codespaces Secrets** (Settings → Codespaces → Secrets): `GDRIVE_CLIENT_ID`,
`GDRIVE_CLIENT_SECRET`, `GDRIVE_REFRESH_TOKEN` (and optionally `GDRIVE_FOLDER_NAME`, default `shohoj animation`,
`GDRIVE_AUDIO_FOLDER_ID`, `GDRIVE_AUDIO_FILENAME`). Locally, copy `.env.example` to `.env` — `.env` is git-ignored
and must never be committed.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Remotion Studio on port 3000 |
| `npm run analyze:audio` | Calibrate `src/data/timing.json` from the voiceover |
| `npm run verify:frames` | Render the 7 QA keyframes into `out/keyframes/` (`--qa` adds extra frames to `out/qa/`) |
| `npm run render:video` | Render `out/bapon_diffusion_1080p.mp4` (h264, yuv420p, CRF 18, AAC, concurrency 2) |
| `npm run verify:render` | ffprobe gate: 1920×1080 h264 + AAC + expected duration |
| `npm run upload:gdrive` | Refresh OAuth2 token → find/create the Drive folder → upload (resumable, overwrites same-name file) |
| `npm run pipeline` | analyze → verify keyframes → render → verify render → upload |
| `npm run ohm:download-audio` | Pull `ohm_audio.wav` from `shohoj animation/audio` into `public/audio/` |
| `npm run ohm:analyze` | Calibrate `src/data/ohm_timing.json` from the voiceover |
| `npm run ohm:verify` | Render the 9 Ohm QA keyframes into `out/keyframes_ohm/` (`--qa` adds extras) |
| `npm run ohm:render` | Render `out/ohm_law_1080p.mp4` |
| `npm run ohm:verify-render` | ffprobe gate for the Ohm render |
| `npm run ohm:upload` | Upload `ohm_law_1080p.mp4` to the `shohoj animation` folder |
| `npm run ohm:pipeline` | download audio → analyze → QA → render → verify → upload |

## Swapping in another lesson

1. Put the voiceover in `public/audio/` (or pull it with `node scripts/download_from_gdrive.mjs --file <name>.wav`).
2. Write a scene plan (transcript + baseline cues + segment anchors) like `src/data/scene_plan.json`.
3. `node scripts/analyze_audio.mjs --audio … --plan … --out src/data/<lesson>_timing.json`.
4. Add a composition in `src/Root.tsx` and a QA script that calls `scripts/lib/keyframes.mjs`.
5. Render with the same flags and upload with `node scripts/upload_to_gdrive.mjs --file out/<lesson>.mp4`.
