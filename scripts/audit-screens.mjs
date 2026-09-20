#!/usr/bin/env node
// Static audit of the app's screens.
//
// Catches the classes of defect that have actually reached real devices on
// this project, none of which a type check can see:
//
//   1. A button wired to nothing, or to a "not implemented" alert.
//   2. A tab screen that loads its data once and never refreshes, so a record
//      created on another screen looks like it was never saved.
//   3. A navigation target that does not exist as a route file.
//
// Exits non-zero on any finding. No dependencies.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const APP = path.join(ROOT, "app");
const COMPONENTS = path.join(ROOT, "components");

const findings = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith("_")) continue;
      walk(p, out);
    } else if (/\.(tsx|ts)$/.test(entry.name) && !/\.bak|\.stale|\.REAL|\.round|\.fixedreal/.test(entry.name)) {
      out.push(p);
    }
  }
  return out;
}

const files = [...walk(APP), ...walk(COMPONENTS)];

function rel(p) {
  return path.relative(ROOT, p);
}

function report(file, line, rule, message) {
  findings.push({ file: rel(file), line, rule, message });
}

// --- 1. Dead buttons -------------------------------------------------------

const DEAD_HANDLER = /on(?:Press|ValueChange|Change)\s*=\s*\{\s*\(\s*\)\s*=>\s*\{\s*\}\s*\}/;
const NOT_IMPLEMENTED = /Alert\.alert\(\s*["'`](?:Not Implemented|Coming Soon)/i;

for (const file of files) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((text, i) => {
    // An intentional no-op is marked in the source with "audit-ok: <why>",
    // on the same line or the one above it. Everything else is a finding.
    const exempt = /audit-ok:/.test(text) || /audit-ok:/.test(lines[i - 1] ?? "");
    if (exempt) return;
    if (DEAD_HANDLER.test(text)) {
      report(file, i + 1, "dead-button", "handler does nothing");
    }
    if (NOT_IMPLEMENTED.test(text)) {
      report(file, i + 1, "not-implemented", "button opens a placeholder alert; ship it or remove the control");
    }
  });
}

// --- 2. Tab screens that never refresh ------------------------------------

const DATA_CALLS = /\b(list|get|load)[A-Z]\w*\s*\(/;

for (const file of files) {
  if (!rel(file).startsWith("app/(tabs)")) continue;
  if (path.basename(file).startsWith("_layout")) continue;
  const src = fs.readFileSync(file, "utf8");
  if (src.includes("useFocusEffect")) continue;

  // Look for a mount-only effect that pulls data.
  const re = /useEffect\(\s*\(\)\s*=>\s*\{([\s\S]*?)\}\s*,\s*\[\s*\]\s*\)/g;
  let m;
  while ((m = re.exec(src))) {
    if (!DATA_CALLS.test(m[1])) continue;
    const line = src.slice(0, m.index).split("\n").length;
    report(
      file,
      line,
      "stale-tab",
      "tab loads data in a mount-only useEffect; it will not refresh when the user comes back. Use useFocusEffect"
    );
  }
}

// --- 3. Navigation to routes that do not exist ----------------------------

const routeFiles = new Set();
for (const file of walk(APP)) {
  let r = rel(file).replace(/^app\//, "").replace(/\.(tsx|ts)$/, "");
  if (path.basename(r).startsWith("_")) continue;
  r = r.replace(/\/index$/, "");
  routeFiles.add("/" + r);
}

const NAV = /router\.(?:push|replace|navigate)\(\s*[`'"]([^`'"$]+)[`'"]/g;

for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  let m;
  while ((m = NAV.exec(src))) {
    const target = m[1].replace(/\/$/, "");
    if (!target.startsWith("/")) continue;
    // Strip group segments like (tabs) and (home) for the comparison.
    const bare = target.replace(/\/\([^)]*\)/g, "") || "/";
    const known = [...routeFiles].some((r) => {
      const rb = r.replace(/\/\([^)]*\)/g, "") || "/";
      if (rb === bare) return true;
      // A dynamic route: /customers/[id] matches /customers/anything
      const pattern = "^" + rb.replace(/\[[^\]]+\]/g, "[^/]+") + "$";
      return new RegExp(pattern).test(bare);
    });
    if (!known) {
      const line = src.slice(0, m.index).split("\n").length;
      report(file, line, "dead-route", `navigates to ${target}, which has no route file`);
    }
  }
}

// --- Report ----------------------------------------------------------------

if (findings.length === 0) {
  console.log("Screen audit: clean. No dead buttons, no stale tabs, no dead routes.");
  process.exit(0);
}

const byRule = {};
for (const f of findings) (byRule[f.rule] ||= []).push(f);

console.error("\nScreen audit found " + findings.length + " problem(s):\n");
for (const [rule, items] of Object.entries(byRule)) {
  console.error("  " + rule.toUpperCase());
  for (const f of items) {
    console.error("    " + f.file + ":" + f.line + "  " + f.message);
  }
  console.error("");
}
process.exit(1);
