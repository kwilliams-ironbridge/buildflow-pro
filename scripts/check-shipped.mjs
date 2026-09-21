/**
 * Checks that what you are about to build is what you think you are building.
 *
 * Three real incidents on this project, all of them invisible until a phone
 * showed the wrong thing:
 *
 *   1. Version bumps kept reverting. EAS builds the committed tree, not the
 *      working one, so an uncommitted bump in app.json produced a build with
 *      the old number and a rejected submission.
 *   2. Apple closes a version train the moment it approves it. Reusing a
 *      number that has already gone through burns a build.
 *   3. The starter kit's name survived in bun.lock long after package.json
 *      was fixed, and the lockfile is what EAS installs from.
 */
import fs from "node:fs";
import { execSync } from "node:child_process";

const fail = [];
const note = [];

const sh = (cmd) => execSync(cmd, { encoding: "utf8" }).trim();
const buildNumberOf = (json) => {
  try {
    return String(JSON.parse(json)?.expo?.ios?.buildNumber ?? "");
  } catch {
    return "";
  }
};
const versionOf = (json) => {
  try {
    return String(JSON.parse(json)?.expo?.version ?? "");
  } catch {
    return "";
  }
};

const working = fs.readFileSync("app.json", "utf8");
const workingBuild = buildNumberOf(working);
const workingVersion = versionOf(working);

/* 1. Nothing uncommitted. EAS will not see it. ------------------------- */
let dirty = "";
try {
  dirty = sh("git status --porcelain --untracked-files=no");
} catch {
  note.push("not a git checkout, skipping the commit checks");
}

if (dirty) {
  fail.push(
    "Uncommitted changes. EAS builds the committed tree, so none of this\n" +
      "     would be in the build:\n" +
      dirty
        .split("\n")
        .map((l) => "       " + l)
        .join("\n")
  );
}

/* 2. The bump is committed, and it went up. ---------------------------- */
if (!dirty && !note.length) {
  const headBuild = buildNumberOf(sh("git show HEAD:app.json"));
  if (headBuild !== workingBuild) {
    fail.push(
      `app.json says build ${workingBuild} but HEAD says ${headBuild}. ` +
        "Commit the bump."
    );
  }

  const touching = sh("git rev-list -2 HEAD -- app.json").split("\n").filter(Boolean);
  if (touching.length === 2) {
    const prev = buildNumberOf(sh(`git show ${touching[1]}:app.json`));
    const prevVersion = versionOf(sh(`git show ${touching[1]}:app.json`));
    if (prev && Number(workingBuild) <= Number(prev) && workingVersion === prevVersion) {
      fail.push(
        `Build ${workingBuild} is not higher than the last one committed (${prev}). ` +
          "Apple rejects a repeat."
      );
    }
  }
}

if (!/^\d+$/.test(workingBuild)) {
  fail.push(`buildNumber "${workingBuild}" is not a whole number.`);
}

/* 3. No starter-kit name anywhere the build will read. ----------------- */
let stray = "";
try {
  stray = sh(
    "git grep -n -i -E '\"?name\"?\\s*[:=]\\s*\"?Newly' -- " +
      "package.json bun.lock package-lock.json app.json || true"
  );
} catch {
  stray = "";
}
if (stray) {
  fail.push("The starter kit's name is still in a file the build reads:\n" + stray);
}

/* ---- report ---------------------------------------------------------- */

for (const n of note) console.log("    " + n);

if (fail.length) {
  console.error("Not safe to build:\n");
  for (const f of fail) console.error("  • " + f + "\n");
  process.exit(1);
}

console.log(`ok  ${workingVersion} (${workingBuild}), committed, nothing stale`);
