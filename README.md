# ব্যাপন (Diffusion) — Bengali 2D Science Explainer

A JSON-driven **Remotion (React + TypeScript + SVG)** pipeline that turns a Bengali voiceover into a
studio-grade 2D flat-vector explainer — pilot lesson: *"এক ফোঁটা নীল কালি পুরো গ্লাসে ছড়ায় কেন?"*

Output: `out/bapon_diffusion_1080p.mp4` — 1920×1080, 30 fps, H.264 (CRF 18) / AAC, auto-uploaded to Google Drive.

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

## Codespaces

Open the repo in a GitHub Codespace — `.devcontainer/devcontainer.json` (Node 20) installs ffmpeg, Chromium
runtime libraries and Bengali fonts on create, runs `npm install` and pre-downloads Chrome Headless Shell.

For Drive upload, add these **Codespaces Secrets** (Settings → Codespaces → Secrets): `GDRIVE_CLIENT_ID`,
`GDRIVE_CLIENT_SECRET`, `GDRIVE_REFRESH_TOKEN` (and optionally `GDRIVE_FOLDER_NAME`, default `shohoj animation`).
Locally, copy `.env.example` to `.env` — `.env` is git-ignored and must never be committed.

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

## Swapping in another lesson

1. Replace the voiceover at `public/audio/` and point `audioFile` in `src/data/scene_plan.json` at it.
2. Edit the transcript and cue anchors in `src/data/scene_plan.json`.
3. `npm run pipeline`.
