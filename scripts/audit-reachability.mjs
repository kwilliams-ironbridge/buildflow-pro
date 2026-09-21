/**
 * Dead-end detector.
 *
 * router.replace() throws away the back stack. A screen reached that way has
 * no system back button and no swipe: whatever it renders is the user's only
 * way forward. The paywall shipped in exactly that state. Its close control
 * and its "Maybe Later" were both wrapped in a condition that is false on a
 * first run, so a new user finished onboarding and arrived at a screen with
 * no exit. If the plans failed to load, the entire screen was an error message
 * and a Retry button.
 *
 * Nothing in TypeScript, the data tests, or the screen audit could see that.
 *
 * A screen is not one screen. It is one branch per `return`, and the user only
 * ever sees one of them. So this checks every JSX return separately, using the
 * real TypeScript parser rather than regular expressions, and asks: does this
 * branch render at least one control that leaves, not wrapped in a condition?
 *
 * Opt out of a branch that traps on purpose, or that is genuinely transient,
 * by putting this on the line above its `return`:
 *     // reachability-ok: <why>
 * Putting the same comment anywhere in a file opts the whole file out.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const root = process.cwd();
const appDir = path.join(root, "app");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = fs.existsSync(appDir) ? walk(appDir) : [];

/* ---- which routes does the app replace into? ------------------------ */

const replaceTargets = new Set();
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/(?:router|navigation)\s*\.\s*replace\s*\(\s*["'`]([^"'`$]+)["'`]/g)) {
    replaceTargets.add(m[1]);
  }
  for (const m of text.matchAll(/<Redirect\s+href=\{?\s*["'`]([^"'`$]+)["'`]/g)) {
    replaceTargets.add(m[1]);
  }
}

function routeToFile(route) {
  const clean = route.split("?")[0].replace(/^\/+|\/+$/g, "");
  if (!clean) return null;
  return [
    path.join(appDir, clean + ".tsx"),
    path.join(appDir, clean, "index.tsx"),
    path.join(appDir, clean + ".ios.tsx"),
  ].find((c) => fs.existsSync(c)) || null;
}

/* ---- analysis ------------------------------------------------------- */

const NAV = /\b(?:router|navigation)\s*\.\s*(?:push|replace|back|navigate|dismiss|goBack)\b|\bLinking\s*\.\s*openURL\b/;

function stripParens(node) {
  while (node && ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

const isJsx = (n) =>
  n && (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n));

function analyse(file) {
  const text = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  // Handler bodies by name, so `onPress={handleClose}` can be followed once.
  const handlers = new Map();
  const collectHandlers = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      handlers.set(node.name.text, node.initializer.getText(sf));
    } else if (ts.isFunctionDeclaration(node) && node.name) {
      handlers.set(node.name.text, node.getText(sf));
    }
    ts.forEachChild(node, collectHandlers);
  };
  collectHandlers(sf);

  const leads = (expr) => {
    if (!expr) return false;
    const src = expr.getText(sf);
    if (NAV.test(src)) return true;
    if (ts.isIdentifier(expr)) {
      const body = handlers.get(expr.text);
      return !!body && NAV.test(body);
    }
    return false;
  };

  /** Walk one JSX tree, tracking whether we are inside a conditional. */
  function exitsIn(node, conditional, acc) {
    if (ts.isJsxExpression(node) && node.expression) {
      const e = node.expression;
      if (
        (ts.isBinaryExpression(e) &&
          (e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
            e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)) ||
        ts.isConditionalExpression(e)
      ) {
        conditional = true;
      }
    }

    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = opening.tagName.getText(sf);
      if (tag === "Link" || tag === "Redirect") acc.push({ conditional });
      for (const attr of opening.attributes.properties) {
        if (!ts.isJsxAttribute(attr)) continue;
        const name = attr.name.getText(sf);
        if (name !== "onPress" && name !== "onClick" && name !== "onLongPress") continue;
        const init = attr.initializer;
        const expr = init && ts.isJsxExpression(init) ? init.expression : null;
        if (leads(expr)) acc.push({ conditional });
      }
    }

    // The block body is load-bearing. ts.forEachChild stops walking the
    // moment its callback returns anything truthy, and `acc` is an array.
    ts.forEachChild(node, (c) => {
      exitsIn(c, conditional, acc);
    });
    return acc;
  }

  const isFn = (n) =>
    ts.isFunctionDeclaration(n) ||
    ts.isFunctionExpression(n) ||
    ts.isArrowFunction(n) ||
    ts.isMethodDeclaration(n);

  /**
   * True when the nearest function around this return is the screen component
   * itself, rather than a render callback nested inside it. A `return` inside
   * `packages.map(pkg => ...)` renders one row, not one screen, and holding a
   * row to the standard of a whole screen is how a useful check turns into
   * noise everyone learns to ignore.
   */
  function isScreenBranch(node) {
    let owner = null;
    for (let p = node.parent; p; p = p.parent) {
      if (isFn(p)) { owner = p; break; }
    }
    if (!owner) return false;
    for (let p = owner.parent; p; p = p.parent) {
      if (isFn(p)) return false;
    }
    return true;
  }

  // Every JSX return the screen itself can take, with the line it sits on.
  const branches = [];
  const collectReturns = (node) => {
    if (ts.isReturnStatement(node)) {
      const arg = stripParens(node.expression);
      if (isJsx(arg) && isScreenBranch(node)) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
        branches.push({ node: arg, line: line + 1 });
      }
    }
    ts.forEachChild(node, collectReturns);
  };
  collectReturns(sf);

  const lines = text.split("\n");
  const optedOut = (line) => {
    for (let i = Math.max(0, line - 10); i < line; i++) {
      if (/reachability-ok:/.test(lines[i] ?? "")) return true;
    }
    return false;
  };

  return branches.map((b) => {
    const acc = exitsIn(b.node, false, []);
    return {
      line: b.line,
      total: acc.length,
      unconditional: acc.filter((e) => !e.conditional).length,
      optedOut: optedOut(b.line - 1),
    };
  });
}

/* ---- report --------------------------------------------------------- */

const problems = [];
const checked = [];

for (const route of [...replaceTargets].sort()) {
  if (route.includes("(tabs)")) continue; // the tab bar is an exit by definition
  const file = routeToFile(route);
  if (!file) continue;
  const rel = path.relative(root, file);
  const text = fs.readFileSync(file, "utf8");
  if (/reachability-ok:/.test(text.split("\n")[0] ?? "")) {
    checked.push(`${rel}  (file opted out)`);
    continue;
  }

  for (const b of analyse(file)) {
    const label = `${rel}:${b.line}`;
    checked.push(
      `${label}  ${b.unconditional} unconditional / ${b.total} total` +
        (b.optedOut ? "  (opted out)" : "")
    );
    if (b.optedOut || b.unconditional > 0) continue;
    problems.push(
      `${label}\n` +
        `    Reached by router.replace("${route}"), so there is no back stack.\n` +
        `    ${
          b.total === 0
            ? "This branch renders no control that navigates away at all."
            : `All ${b.total} of its exits sit behind a condition, so a user for whom those conditions are false cannot leave.`
        }`
    );
  }
}

if (process.env.REACHABILITY_VERBOSE) for (const l of checked) console.log("   " + l);

if (problems.length) {
  console.error("Dead ends:\n");
  for (const p of problems) console.error("  " + p + "\n");
  console.error(
    "Every branch of a screen entered with router.replace needs one way out\n" +
      "that does not depend on state. Add one, or put\n" +
      "// reachability-ok: <why>   on the line above that return.\n"
  );
  process.exit(1);
}

console.log(`ok  ${checked.length} screen branch(es) checked, every one has a way out`);
