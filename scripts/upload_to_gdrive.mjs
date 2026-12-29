#!/usr/bin/env node
/**
 * upload_to_gdrive.mjs — Google Drive auto-upload (pure Node fetch, Drive API v3).
 *
 *  1. Exchanges GDRIVE_REFRESH_TOKEN for a fresh OAuth2 access token.
 *  2. Finds a non-trashed folder named GDRIVE_FOLDER_NAME (default "shohoj animation"),
 *     creating it in Drive root if missing.
 *  3. Uploads out/bapon_diffusion_1080p.mp4 into that folder via resumable upload,
 *     updating the existing file if one with the same name is already there.
 *  4. Prints the folder URL and the video's webViewLink.
 *
 * Credentials come ONLY from the environment (a git-ignored .env is read as a convenience).
 */
import fs from "node:fs";
import path from "node:path";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FILE = path.join(ROOT, "out", "bapon_diffusion_1080p.mp4");
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

// ---- .env (local convenience; Codespaces Secrets arrive as real env vars) --------------
const envPath = path.join(ROOT, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || m[1].startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

const CLIENT_ID = process.env.GDRIVE_CLIENT_ID;
const CLIENT_SECRET = process.env.GDRIVE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GDRIVE_REFRESH_TOKEN;
const FOLDER_NAME = process.env.GDRIVE_FOLDER_NAME || "shohoj animation";

const fail = (msg) => {
  console.error(`[upload_to_gdrive] FAILED: ${msg}`);
  process.exit(1);
};
if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
  fail("missing GDRIVE_CLIENT_ID / GDRIVE_CLIENT_SECRET / GDRIVE_REFRESH_TOKEN (set env vars or create .env from .env.example)");
}
if (!fs.existsSync(FILE)) {
  if (!process.argv.includes("--dry-run")) fail(`${path.relative(ROOT, FILE)} not found — run "npm run render:video" first`);
}

const quote = (s) => `'${String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

async function api(url, init = {}) {
  const res = await fetch(url, init);
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const msg = body?.error?.message ?? text.slice(0, 300);
    throw new Error(`${init.method ?? "GET"} ${url.split("?")[0]} → HTTP ${res.status}: ${msg}`);
  }
  return body;
};

async function refreshToken() {
  const body = new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, refresh_token: REFRESH_TOKEN, grant_type: "refresh_token" });
  const json = await api("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  if (!json.access_token) throw new Error("token endpoint returned no access_token");
  return json.access_token;
}

const authed = (token, extra = {}) => ({ Authorization: `Bearer ${token}`, ...extra });

async function findFolder(token) {
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = ${quote(FOLDER_NAME)} and trashed = false`;
  const json = await api(`${API}/files?q=${encodeURIComponent(q)}&spaces=drive&fields=files(id,name,webViewLink)&pageSize=10`, { headers: authed(token) });
  return json.files?.[0] ?? null;
}

async function createFolder(token) {
  const json = await api(`${API}/files?fields=id,name,webViewLink`, {
    method: "POST",
    headers: authed(token, { "Content-Type": "application/json" }),
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  return json;
}

async function findFileIn(token, folderId, name) {
  const q = `name = ${quote(name)} and ${quote(folderId)} in parents and trashed = false`;
  const json = await api(`${API}/files?q=${encodeURIComponent(q)}&spaces=drive&fields=files(id,name,webViewLink,size)&pageSize=10`, { headers: authed(token) });
  return json.files?.[0] ?? null;
}

/** Resumable upload: initiate → PUT bytes to the returned session URL. */
async function uploadFile(token, existing, folderId) {
  const name = path.basename(FILE);
  const size = fs.statSync(FILE).size;
  const metadata = existing ? { name } : { name, parents: [folderId] };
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
  const dryRun = process.argv.includes("--dry-run");
  console.log(`[upload_to_gdrive] refreshing access token…`);
  const token = await refreshToken();

  let folder = await findFolder(token);
  if (!folder) {
    if (dryRun) {
      console.log(`[upload_to_gdrive] (dry run) folder "${FOLDER_NAME}" not found — it would be created in Drive root`);
      console.log("[upload_to_gdrive] DRY RUN OK: credentials valid");
      return;
    }
    console.log(`[upload_to_gdrive] folder "${FOLDER_NAME}" not found — creating in Drive root…`);
    folder = await createFolder(token);
    console.log(`[upload_to_gdrive] created folder id=${folder.id}`);
  } else {
    console.log(`[upload_to_gdrive] found folder id=${folder.id}`);
  }
  const folderUrl = `https://drive.google.com/drive/folders/${folder.id}`;

  const existing = await findFileIn(token, folder.id, path.basename(FILE));
  if (dryRun) {
    console.log(`[upload_to_gdrive] (dry run) ${existing ? `a file named ${path.basename(FILE)} already exists (id=${existing.id}) and would be overwritten` : `no file named ${path.basename(FILE)} in the folder yet`}`);
    console.log(`[upload_to_gdrive] DRY RUN OK: ${folderUrl}`);
    return;
  }
  const size = fs.statSync(FILE).size;
  console.log(`[upload_to_gdrive] ${existing ? `updating existing file id=${existing.id}` : "uploading new file"} (${(size / 1048576).toFixed(2)} MB)…`);
  const uploaded = await uploadFile(token, existing, folder.id);

  console.log("");
  console.log("=========================================================");
  console.log(` Google Drive folder : ${folderUrl}`);
  console.log(` Uploaded video      : ${uploaded.webViewLink ?? `https://drive.google.com/file/d/${uploaded.id}/view`}`);
  console.log(` File                : ${uploaded.name} (${Number(uploaded.size ?? size) / 1048576} MB)`);
  console.log("=========================================================");
  // machine-readable line for CI
  console.log(`GDRIVE_FOLDER_URL=${folderUrl}`);
  console.log(`GDRIVE_VIDEO_URL=${uploaded.webViewLink ?? `https://drive.google.com/file/d/${uploaded.id}/view`}`);
}

main().catch((err) => fail(err?.message ?? String(err)));
