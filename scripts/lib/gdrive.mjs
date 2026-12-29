/**
 * Shared Google Drive helpers (Drive API v3, pure Node fetch — no SDK).
 * Credentials come ONLY from the environment; a git-ignored .env is read as a convenience.
 */
import fs from "node:fs";
import path from "node:path";

export const API = "https://www.googleapis.com/drive/v3";
export const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

/** Load KEY=VALUE lines from <root>/.env without overriding real environment variables. */
export const loadDotEnv = (root) => {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || m[1].startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
};

export const quote = (s) => `'${String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

export const fail = (label, msg) => {
  console.error(`[${label}] FAILED: ${msg}`);
  process.exit(1);
};

/** Throws unless GDRIVE_CLIENT_ID / GDRIVE_CLIENT_SECRET / GDRIVE_REFRESH_TOKEN are set. */
export const requireCredentials = (label) => {
  const clientId = process.env.GDRIVE_CLIENT_ID;
  const clientSecret = process.env.GDRIVE_CLIENT_SECRET;
  const refreshToken = process.env.GDRIVE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    fail(label, "missing GDRIVE_CLIENT_ID / GDRIVE_CLIENT_SECRET / GDRIVE_REFRESH_TOKEN (set env vars or create .env from .env.example)");
  }
  return { clientId, clientSecret, refreshToken };
};

export async function api(url, init = {}) {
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
}

export const authed = (token, extra = {}) => ({ Authorization: `Bearer ${token}`, ...extra });

export async function refreshToken({ clientId, clientSecret, refreshToken }) {
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" });
  const json = await api("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  if (!json.access_token) throw new Error("token endpoint returned no access_token");
  return json.access_token;
}

export async function listFiles(token, query, fields = "files(id,name,size,md5Checksum,webViewLink)") {
  const json = await api(`${API}/files?q=${encodeURIComponent(query)}&spaces=drive&fields=${encodeURIComponent(fields)}&pageSize=25`, { headers: authed(token) });
  return json.files ?? [];
}

export const findFolder = async (token, name) => (await listFiles(token, `mimeType = 'application/vnd.google-apps.folder' and name = ${quote(name)} and trashed = false`, "files(id,name,webViewLink)"))[0] ?? null;

export async function createFolder(token, name) {
  return api(`${API}/files?fields=id,name,webViewLink`, {
    method: "POST",
    headers: authed(token, { "Content-Type": "application/json" }),
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder" }),
  });
}

/** Find a non-trashed file by name inside a folder id. */
export const findFileIn = async (token, folderId, name) => (await listFiles(token, `name = ${quote(name)} and ${quote(folderId)} in parents and trashed = false`))[0] ?? null;

/** Minimal argv parser: --key value | --key=value | boolean flags. */
export const parseArgs = (argv) => {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) out[a.slice(2, eq)] = a.slice(eq + 1);
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) out[a.slice(2)] = argv[++i];
      else out[a.slice(2)] = true;
    } else out._.push(a);
  }
  return out;
};
