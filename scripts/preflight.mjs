#!/usr/bin/env node
// The gate that runs before every build.
//
// Five checks, in the order that fails fastest:
//   1. TypeScript compiles.
//   2. The data layer stores what it is given, a cold install is truly cold,
//      and "Delete Everything" leaves nothing behind.
//   3. No dead buttons, stale tabs or dead routes.
//   4. No screen a user can reach and not leave, and no control that
//      refuses without saying so.
//   5. The thing about to be built is the thing that was just fixed.
//
// A build that would have shipped a broken save now stops here instead, on a
// laptop, in a few seconds, for free.
//
// Run `node scripts/preflight.mjs --ship` to make check 5 blocking. That is
// what `npm run ship` does. On its own, preflight treats it as a warning, so
// it stays usable in the middle of a change.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

// TypeScript errors that predate this gate. The build must not get WORSE than
// this, but these are not blocking today. Remove entries as they are fixed.
const KNOWN_TS_ERRORS = 9;

function run(label, cmd, args) {
  process.stdout.write("\n──  " + label + "\n");
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: false });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || "") };
}

console.log("BuildFlow preflight  ·  node " + process.version);

let failed = false;

// 1 -------------------------------------------------------------------------
const ts = run("TypeScript", "npx", ["tsc", "--noEmit"]);
const tsCount = (ts.out.match(/error TS/g) || []).length;
if (tsCount > KNOWN_TS_ERRORS) {
  console.error(ts.out);
  console.error(
    "FAIL: " + tsCount + " TypeScript errors, up from the known " + KNOWN_TS_ERRORS + "."
  );
  failed = true;
} else {
  console.log("ok  " + tsCount + " error(s), the known baseline");
}

// 2 -------------------------------------------------------------------------
// Name the files explicitly: passing a directory trips the custom loader.
const testFiles = fs
  .readdirSync("tests")
  .filter((f) => f.endsWith(".test.mjs"))
  .map((f) => "tests/" + f);

const tests = run("Data layer tests", "node", [
  "--no-warnings",
  "--import", "./tests/register-loader.mjs",
  // Pin the reporter. Left to itself, Node prints TAP when piped and the
  // "spec" format when attached to a terminal, and newer versions changed
  // which one is the default. Parsing whatever showed up is how this gate
  // once read a passing run as zero tests and built anyway.
  "--test-reporter=tap",
  "--test", ...testFiles,
]);
// Read the TAP summary rather than counting lines, and treat "no tests ran"
// as a failure. A gate that reports success on zero tests is worse than no
// gate at all: it looks green while checking nothing.
// Accept both the TAP summary ("# pass 7") and the spec reporter's
// ("\u2139 pass 7"), so a reporter change can never be read as zero.
function summary(name) {
  const m = tests.out.match(new RegExp("^[#\\s\\u2139]*" + name + "\\s+(\\d+)\\s*$", "m"));
  return m ? Number(m[1]) : null;
}
const passed = summary("pass") ?? 0;
const failedCount = summary("fail") ?? 0;

if (tests.code !== 0 || failedCount > 0) {
  console.error(tests.out);
  console.error("FAIL: the data layer does not store what it is given.");
  failed = true;
} else if (testFiles.length === 0) {
  console.error("FAIL: no test files found in tests/. Expected tests/*.test.mjs");
  failed = true;
} else if (passed === 0) {
  console.error(tests.out);
  console.error(
    "FAIL: zero tests ran, so nothing was actually checked.\n" +
    "      node " + process.version + ", files found: " + testFiles.join(", ") + "\n" +
    "      The suite needs Node 22.18 or newer to read the .ts data layer\n" +
    "      without a build step. If your Node is newer than that, the run\n" +
    "      output above is the thing to read."
  );
  failed = true;
} else {
  console.log("ok  " + passed + " test(s) passed");
}

// 3 -------------------------------------------------------------------------
const audit = run("Screen audit", "node", ["scripts/audit-screens.mjs"]);
if (audit.code !== 0) {
  console.error(audit.out);
  console.error("FAIL: see the findings above.");
  failed = true;
} else {
  console.log("ok  no dead buttons, stale tabs or dead routes");
}

// 4 -------------------------------------------------------------------------
const reach = run("Dead ends", "node", ["scripts/audit-reachability.mjs"]);
if (reach.code !== 0) {
  console.error(reach.out);
  console.error("FAIL: a user can reach a screen and not leave it.");
  failed = true;
} else {
  console.log(reach.out.trim() || "ok  every screen has a way out");
}

const silent = run("Silent refusals", "node", ["scripts/audit-silent-failures.mjs"]);
if (silent.code !== 0) {
  console.error(silent.out);
  console.error("FAIL: a button gives up without telling the user why.");
  failed = true;
} else {
  console.log(silent.out.trim() || "ok  no handler fails silently");
}

// 5 -------------------------------------------------------------------------
const shipping = process.argv.includes("--ship");
const shipped = run("Build identity", "node", ["scripts/check-shipped.mjs"]);
if (shipped.code !== 0) {
  console.error(shipped.out);
  if (shipping) {
    console.error("FAIL: the build would not contain what you just changed.");
    failed = true;
  } else {
    console.log("warning only, because this is not a ship run");
  }
} else {
  console.log(shipped.out.trim());
}

// ---------------------------------------------------------------------------
if (failed) {
  console.error("\nPREFLIGHT FAILED. Nothing was built and no build credit was spent.\n");
  process.exit(1);
}
console.log("\nPreflight passed. Safe to build.\n");
