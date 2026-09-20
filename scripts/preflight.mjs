#!/usr/bin/env node
// The gate that runs before every build.
//
// Three checks, in the order that fails fastest:
//   1. TypeScript compiles.
//   2. The data layer actually stores and returns records.
//   3. No dead buttons, stale tabs or dead routes.
//
// A build that would have shipped a broken save now stops here instead, on a
// laptop, in a few seconds, for free.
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
  "--test", ...testFiles,
]);
// Read the TAP summary rather than counting lines, and treat "no tests ran"
// as a failure. A gate that reports success on zero tests is worse than no
// gate at all: it looks green while checking nothing.
const passed = Number((tests.out.match(/^# pass (\d+)/m) || [])[1] ?? 0);
const failedCount = Number((tests.out.match(/^# fail (\d+)/m) || [])[1] ?? 0);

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
    "      node " + process.version + " — the suite needs Node 22.18 or newer,\n" +
    "      which is what reads the .ts data layer without a build step.\n" +
    "      Files found: " + testFiles.join(", ")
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

// ---------------------------------------------------------------------------
if (failed) {
  console.error("\nPREFLIGHT FAILED. Nothing was built and no build credit was spent.\n");
  process.exit(1);
}
console.log("\nPreflight passed. Safe to build.\n");
