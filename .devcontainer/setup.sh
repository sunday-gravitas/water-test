#!/usr/bin/env bash
# Codespaces post-create setup: ffmpeg, Chromium runtime libs, Bengali fallback fonts, deps, browser.
set -euo pipefail

echo "▶ Installing ffmpeg, Chromium runtime libraries and Bengali fallback fonts…"
sudo apt-get update
sudo apt-get install -y --no-install-recommends \
  ffmpeg \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
  libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 \
  libpango-1.0-0 libcairo2 \
  fonts-noto-core fonts-lohit-bengali
sudo rm -rf /var/lib/apt/lists/*

echo "▶ Installing npm dependencies…"
npm install

echo "▶ Downloading Chrome Headless Shell for Remotion…"
npx remotion browser ensure

echo "✅ Dev container ready."
echo "   npm run dev        → Remotion Studio (port 3000)"
echo "   npm run pipeline   → analyze audio → verify keyframes → render MP4 → verify → upload to Drive"
echo "   (set GDRIVE_CLIENT_ID / GDRIVE_CLIENT_SECRET / GDRIVE_REFRESH_TOKEN as Codespaces Secrets)"
