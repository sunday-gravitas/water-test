#!/usr/bin/env node
/**
 * download_from_gdrive.mjs — pull lesson audio from Google Drive into public/audio/.
 *
 *  1. Exchanges GDRIVE_REFRESH_TOKEN for a fresh OAuth2 access token.
 *  2. Locates the file (default `ohm_audio.wav`) inside GDRIVE_AUDIO_FOLDER_ID
 *     (default: the `shohoj animation/audio` subfolder). Fallback: resolve
 *     `shohoj animation` → child folder `audio` → file, in case the folder id changes.
 *  3. Streams it to public/audio/<name> and verifies size > 0 and a valid WAV via ffprobe.
 *
 * Credentials come ONLY from the environment (.env locally / Codespaces Secrets).
 */
import { createWriteStream } from "node:fs";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { API, api, authed, fail, findFileIn, findFolder, listFiles, loadDotEnv, parseArgs, quote, refreshToken, requireCredentials } from "./lib/gdrive.mjs";

const LABEL = "download_from_gdrive";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
loadDotEnv(ROOT);

const args = parseArgs(process.argv.slice(2));
const FILENAME = args.file ?? process.env.GDRIVE_AUDIO_FILENAME ?? "ohm_audio.wav";
const AUDIO_FOLDER_ID = args["folder-id"] ?? process.env.GDRIVE_AUDIO_FOLDER_ID ?? "19OBf399lyUfEvY7lypnP5vlApuT6cxYf";
const ROOT_FOLDER_NAME = process.env.GDRIVE_FOLDER_NAME || "shohoj animation";
const OUT = path.join(ROOT, "public", "audio", FILENAME);

async function locateFile(token) {
  try {
    const file = await findFileIn(token, AUDIO_FOLDER_ID, FILENAME);
    if (file) return { file, via: `folder id ${AUDIO_FOLDER_ID}` };
  } catch (err) {
    console.log(`[download_from_gdrive] folder id ${AUDIO_FOLDER_ID} not accessible with these credentials (${err.message.split(": ").pop()}) → using the name-based fallback`);
  }
  // fallback: root folder → "audio" subfolder → file
  const root = await findFolder(token, ROOT_FOLDER_NAME);
  if (root) {
    const audio = await findFileIn(token, root.id, "audio");
    if (audio) {
      const file = await findFileIn(token, audio.id, FILENAME);
      if (file) return { file, via: `"${ROOT_FOLDER_NAME}/audio" (folder id ${audio.id}, fallback)` };
    }
  }
  const inRoot = await findFileIn(token, root?.id ?? "root", FILENAME);
  if (inRoot) return { file: inRoot, via: `"${ROOT_FOLDER_NAME}" root (fallback)` };
  return null;
}

async function describeFolder(token, folderId) {
  try {
    const files = await listFiles(token, `${quote(folderId)} in parents and trashed = false`, "files(id,name,mimeType,size)");
    return files.map((f) => `    [${f.mimeType?.includes("folder") ? "dir" : "file"}] ${f.name} (${f.id})`).join("\n");
  } catch {
    return "    (folder not accessible with these credentials)";
  }
}

async function main() {
  const creds = requireCredentials(LABEL);
  console.log(`[download_from_gdrive] refreshing access token…`);
  const token = await refreshToken(creds);

  const found = await locateFile(token);
  if (!found) {
    const ids = await describeFolder(token, AUDIO_FOLDER_ID);
    fail(LABEL, `"${FILENAME}" not found in folder ${AUDIO_FOLDER_ID} nor in "${ROOT_FOLDER_NAME}/audio".\nContents of folder ${AUDIO_FOLDER_ID}:\n${ids}`);
  }
  const { file, via } = found;
  console.log(`[download_from_gdrive] found ${file.name} (id=${file.id}, ${Number(file.size ?? 0)} bytes) via ${via}`);
  if (file.id === undefined) fail(LABEL, "file has no id");

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  console.log(`[download_from_gdrive] downloading → ${path.relative(ROOT, OUT)}…`);
  const res = await fetch(`${API}/files/${encodeURIComponent(file.id)}?alt=media`, { headers: authed(token) });
  if (!res.ok || !res.body) fail(LABEL, `download → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  await new Promise((resolve, reject) => {
    const ws = createWriteStream(OUT);
    Readable.fromWeb(res.body).pipe(ws);
    ws.on("finish", resolve);
    ws.on("error", reject);
  });

  const size = fs.statSync(OUT).size;
  if (size <= 0) fail(LABEL, "downloaded file is empty");
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=format_name,duration:stream=codec_name,sample_rate,channels", "-of", "json", OUT], { encoding: "utf8" });
  if (probe.status !== 0) fail(LABEL, `ffprobe could not read the downloaded file: ${probe.stderr}`);
  const meta = JSON.parse(probe.stdout);
  const stream = meta.streams?.[0];
  const isWav = (meta.format?.format_name ?? "").includes("wav");
  if (!isWav && !FILENAME.endsWith(".wav")) console.log(`[download_from_gdrive] note: container is ${meta.format?.format_name}`);
  if (FILENAME.endsWith(".wav") && !isWav) fail(LABEL, `expected a WAV file but got container "${meta.format?.format_name}"`);
  if (file.md5Checksum && stream) {
    const md5 = spawnSync("md5sum", [OUT], { encoding: "utf8" }).stdout.split(" ")[0];
    console.log(`[download_from_gdrive] md5 ${md5 === file.md5Checksum.toLowerCase() ? "matches" : "DIFFERS FROM"} Drive (${file.md5Checksum})`);
  }
  console.log(`[download_from_gdrive] OK: ${path.relative(ROOT, OUT)}  ${(size / 1048576).toFixed(2)} MB  ${stream?.codec_name} ${stream?.sample_rate} Hz ${stream?.channels} ch  duration ${Number.parseFloat(meta.format?.duration ?? "0").toFixed(3)}s`);
  console.log(`GDRIVE_AUDIO_FILE=${path.relative(ROOT, OUT)}`);
  console.log(`GDRIVE_AUDIO_DURATION=${Number.parseFloat(meta.format?.duration ?? "0").toFixed(3)}`);
}

main().catch((err) => fail(LABEL, err?.message ?? String(err)));
