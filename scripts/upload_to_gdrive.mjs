#!/usr/bin/env node
/**
 * upload_to_gdrive.mjs — Google Drive auto-upload (pure Node fetch, Drive API v3).
 *
 *  1. Exchanges GDRIVE_REFRESH_TOKEN for a fresh OAuth2 access token.
 *  2. Finds a non-trashed folder named GDRIVE_FOLDER_NAME (default "shohoj animation"),
 *     creating it in Drive root if missing.
 *  3. Uploads a render (default out/bapon_diffusion_1080p.mp4) into that folder via
 *     resumable upload, updating the existing file if one with the same name is there.
 *  4. Prints the folder URL and the video's webViewLink.
 *
 * Usage: node scripts/upload_to_gdrive.mjs [--file out/ohm_law_1080p.mp4] [--name ohm_law_1080p.mp4] [--dry-run]
 * Credentials come ONLY from the environment (a git-ignored .env is read as a convenience).
 */
import fs from "node:fs";
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { UPLOAD_API, api, authed, createFolder, fail, findFileIn, findFolder, loadDotEnv, parseArgs, refreshToken, requireCredentials } from "./lib/gdrive.mjs";

const LABEL = "upload_to_gdrive";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
loadDotEnv(ROOT);

const args = parseArgs(process.argv.slice(2));
const FILE = path.resolve(ROOT, args.file ?? "out/bapon_diffusion_1080p.mp4");
const FILE_NAME = args.name ?? path.basename(FILE);
const FOLDER_NAME = process.env.GDRIVE_FOLDER_NAME || "shohoj animation";

if (!fs.existsSync(FILE)) {
  if (!args["dry-run"]) fail(LABEL, `${path.relative(ROOT, FILE)} not found — run the render first`);
}

/** Resumable upload: initiate → PUT bytes to the returned session URL. */
async function uploadFile(token, existing, folderId) {
  const size = fs.statSync(FILE).size;
  const metadata = existing ? { name: FILE_NAME } : { name: FILE_NAME, parents: [folderId] };
  const initiateUrl = existing ? `${UPLOAD_API}/files/${encodeURIComponent(existing.id)}?uploadType=resumable&fields=id,name,webViewLink,size` : `${UPLOAD_API}/files?uploadType=resumable&fields=id,name,webViewLink,size`;
  const init = await fetch(initiateUrl, {
    method: existing ? "PATCH" : "POST",
    headers: authed(token, { "Content-Type": "application/json", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(size) }),
    body: JSON.stringify(metadata),
  });
  if (!init.ok) throw new Error(`upload init → HTTP ${init.status}: ${(await init.text()).slice(0, 300)}`);
  const location = init.headers.get("location");
  if (!location) throw new Error("upload init returned no session location");

  const put = await fetch(location, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(size) },
    body: Readable.toWeb(createReadStream(FILE)),
    duplex: "half",
  });
  const text = await put.text();
  if (!put.ok) throw new Error(`upload → HTTP ${put.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

async function main() {
  const dryRun = Boolean(args["dry-run"]);
  console.log(`[${LABEL}] refreshing access token…`);
  const token = await refreshToken(requireCredentials(LABEL));

  let folder = await findFolder(token, FOLDER_NAME);
  if (!folder) {
    if (dryRun) {
      console.log(`[${LABEL}] (dry run) folder "${FOLDER_NAME}" not found — it would be created in Drive root`);
      console.log(`[${LABEL}] DRY RUN OK: credentials valid`);
      return;
    }
    console.log(`[${LABEL}] folder "${FOLDER_NAME}" not found — creating in Drive root…`);
    folder = await createFolder(token, FOLDER_NAME);
    console.log(`[${LABEL}] created folder id=${folder.id}`);
  } else {
    console.log(`[${LABEL}] found folder id=${folder.id}`);
  }
  const folderUrl = `https://drive.google.com/drive/folders/${folder.id}`;

  const existing = await findFileIn(token, folder.id, FILE_NAME);
  if (dryRun) {
    console.log(`[${LABEL}] (dry run) ${existing ? `a file named ${FILE_NAME} already exists (id=${existing.id}) and would be overwritten` : `no file named ${FILE_NAME} in the folder yet`}`);
    console.log(`[${LABEL}] DRY RUN OK: ${folderUrl}`);
    return;
  }

  const size = fs.statSync(FILE).size;
  console.log(`[${LABEL}] ${existing ? `updating existing file id=${existing.id}` : "uploading new file"} ${path.relative(ROOT, FILE)} → "${FOLDER_NAME}/${FILE_NAME}" (${(size / 1048576).toFixed(2)} MB)…`);
  const uploaded = await uploadFile(token, existing, folder.id);
  const videoUrl = uploaded.webViewLink ?? `https://drive.google.com/file/d/${uploaded.id}/view`;

  console.log("");
  console.log("=========================================================");
  console.log(` Google Drive folder : ${folderUrl}`);
  console.log(` Uploaded video      : ${videoUrl}`);
  console.log(` File                : ${uploaded.name} (${(Number(uploaded.size ?? size) / 1048576).toFixed(2)} MB)`);
  console.log("=========================================================");
  // machine-readable lines for CI
  console.log(`GDRIVE_FOLDER_URL=${folderUrl}`);
  console.log(`GDRIVE_VIDEO_URL=${videoUrl}`);
}

main().catch((err) => fail(LABEL, err?.message ?? String(err)));
