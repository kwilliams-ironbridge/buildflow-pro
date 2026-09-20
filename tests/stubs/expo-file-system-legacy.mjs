// A real filesystem-backed stand-in for expo-file-system/legacy.
//
// Deliberately backed by actual files in a temp directory rather than an
// in-memory map: the bug class these tests exist to catch is "the write
// silently did not happen", and an in-memory fake would hide exactly that.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-test-"));

export const documentDirectory = "file://" + root + "/";

function toPath(uri) {
  return uri.replace("file://", "");
}

export async function getInfoAsync(uri) {
  const p = toPath(uri);
  if (!fs.existsSync(p)) return { exists: false, isDirectory: false, uri };
  const st = fs.statSync(p);
  return { exists: true, isDirectory: st.isDirectory(), size: st.size, uri };
}

export async function readAsStringAsync(uri) {
  return fs.readFileSync(toPath(uri), "utf8");
}

export async function writeAsStringAsync(uri, contents) {
  const p = toPath(uri);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, contents, "utf8");
}

export async function makeDirectoryAsync(uri, opts = {}) {
  fs.mkdirSync(toPath(uri), { recursive: !!opts.intermediates });
}

export async function deleteAsync(uri, opts = {}) {
  const p = toPath(uri);
  if (!fs.existsSync(p)) {
    if (opts.idempotent) return;
    throw new Error("not found: " + uri);
  }
  fs.rmSync(p, { recursive: true, force: true });
}

export const EncodingType = { UTF8: "utf8", Base64: "base64" };

/** Lets a test wipe everything and simulate a fresh install. */
export function __reset() {
  for (const entry of fs.readdirSync(root)) {
    fs.rmSync(path.join(root, entry), { recursive: true, force: true });
  }
}

export default {
  documentDirectory, getInfoAsync, readAsStringAsync, writeAsStringAsync,
  makeDirectoryAsync, deleteAsync, EncodingType,
};
