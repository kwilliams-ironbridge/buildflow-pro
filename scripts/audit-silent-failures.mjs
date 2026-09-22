/**
 * Buttons that refuse without saying so.
 *
 * Two shipped in build 39, both in the same first-run flow, both invisible to
 * every check that existed:
 *
 *   "New customer" closed the sheet and pushed in the same tick. The push
 *   landed while the pageSheet was still animating away and was dropped. The
 *   sheet slid down and nothing happened.
 *
 *   "Save Customer" ran validation, found a missing field, and returned. The
 *   red text rendered beside a field scrolled off the top of the screen behind
 *   the keyboard. Nothing moved.
 *
 * Neither is a dead button in the sense audit-screens.mjs looks for. The
 * handler is wired, it runs, it does real work, and then it gives up quietly.
 * From the thumb's point of view that is identical to a broken app, and it is
 * what a brand new user hits first.
 *
 * So: every action handler is checked for a bail-out path, and every bail-out
 * has to be either visible to the user or an honest re-entry guard.
 *
 * Opt out of one return with a comment on the line above it:
 *     // silent-ok: <why>
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ts = createRequire(import.meta.url)("typescript");
const root = process.cwd();

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (/\.(tsx|jsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

/** A handler worth holding to this standard: something a control invokes. */
const ACTION = /^handle[A-Z]/;

/** Anything the user can actually perceive happening. */
const VISIBLE =
  /reportMissing|Alert\s*\.\s*alert|router\s*\.\s*(push|replace|back|navigate|dismiss)|Keyboard\s*\.\s*dismiss|scrollTo|scrollToIndex|setShow[A-Z]|setBanner|setToast|setMessage|setNotice|Linking\s*\.\s*openURL|Haptics\s*\./;

/**
 * A guard that is supposed to be quiet: a second tap while the first is still
 * in flight, or an effect racing its own cleanup. Doing nothing is correct.
 */
const QUIET_GUARD =
  /\b(saving|loading|busy|submitting|isAnimating|inFlight|pending|cancelled|canceled|alive|mounted|disabled|isSubmitting|refreshing)\b/i;

const problems = [];
let checked = 0;

for (const file of walk(path.join(root, "app")).concat(
  fs.existsSync(path.join(root, "components")) ? walk(path.join(root, "components")) : []
)) {
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split("\n");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const rel = path.relative(root, file);

  /**
   * `const handleSave = useCallback(async () => {...}, [deps])` hides the real
   * function one level down, inside a call. Taking the initializer at face
   * value means the walk below stops at the first nested function it sees,
   * which is the handler itself, and the whole body goes unchecked. That is
   * exactly how this audit missed the Save Customer bug it was written for.
   */
  const unwrap = (node) => {
    if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) return node;
    if (ts.isCallExpression(node)) {
      for (const arg of node.arguments) {
        if (ts.isFunctionExpression(arg) || ts.isArrowFunction(arg)) return arg;
      }
    }
    return node;
  };

  const handlers = [];
  const collect = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      ACTION.test(node.name.text) &&
      node.initializer
    ) {
      handlers.push({ name: node.name.text, node: unwrap(node.initializer) });
    } else if (ts.isFunctionDeclaration(node) && node.name && ACTION.test(node.name.text)) {
      handlers.push({ name: node.name.text, node });
    }
    ts.forEachChild(node, collect);
  };
  collect(sf);

  for (const h of handlers) {
    checked++;
    const bails = [];
    const findReturns = (node) => {
      // Don't descend into a nested function: its returns are its own.
      if (node !== h.node && (ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isFunctionDeclaration(node))) {
        return;
      }
      if (ts.isReturnStatement(node) && !node.expression) bails.push(node);
      ts.forEachChild(node, findReturns);
    };
    findReturns(h.node);

    for (const bail of bails) {
      const line = sf.getLineAndCharacterOfPosition(bail.getStart(sf)).line;

      // The enclosing `if` decides whether this bail-out is allowed to be quiet.
      let guard = null;
      for (let p = bail.parent; p; p = p.parent) {
        if (ts.isIfStatement(p)) { guard = p; break; }
        if (p === h.node) break;
      }
      if (!guard) continue; // an unconditional early return is a different shape

      // The opt-out can sit above the `return` or above the `if` that owns it,
      // and a reason worth writing usually runs to more than one line.
      const guardLine = sf.getLineAndCharacterOfPosition(guard.getStart(sf)).line;
      const near = (n) => lines.slice(Math.max(0, n - 6), n).join("\n");
      if (/silent-ok:/.test(near(line)) || /silent-ok:/.test(near(guardLine))) continue;
      if (QUIET_GUARD.test(guard.expression.getText(sf))) continue;

      // Everything the handler does before giving up, on this path.
      const before = text.slice(h.node.getStart(sf), bail.getEnd());
      if (VISIBLE.test(before.slice(guard.getStart(sf) - h.node.getStart(sf)))) continue;

      problems.push(
        `${rel}:${line + 1}  ${h.name}()\n` +
          `    Gives up when \`${guard.expression.getText(sf).replace(/\s+/g, " ").slice(0, 70)}\`\n` +
          `    without anything the user can see. The button reads as broken.`
      );
    }
  }
}

if (problems.length) {
  console.error("Handlers that fail silently:\n");
  for (const p of problems) console.error("  " + p + "\n");
  console.error(
    "A control that refuses has to say so where the thumb already is: an\n" +
      "Alert, a scroll to the problem, a banner. If the silence is correct,\n" +
      "put  // silent-ok: <why>  on the line above the return.\n"
  );
  process.exit(1);
}

console.log(`ok  ${checked} action handler(s) checked, none fail silently`);
