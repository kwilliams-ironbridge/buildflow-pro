/**
 * Builds App Store screenshots for iPhone that match the iPad set already live
 * on the BuildFlow-Pro listing: deep navy card, a two line headline with the
 * second line in the brand orange, and the app screen framed below it.
 *
 * The iPhone shots currently on the store are raw, unframed app screens with
 * no headline, sitting next to iPad shots that are fully designed. That gap is
 * what reads as unfinished.
 *
 * Output is 1284 x 2778, which is the 6.5 inch portrait size App Store Connect
 * accepts, flattened to RGB because Apple rejects alpha channels.
 *
 *   node render.mjs shots.json
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const W = 1284;
const H = 2778;

/* Sampled straight off the live iPad screenshots so the two sets match
   rather than merely resemble each other:
     background  #0E1A2B at the top, #1E2D45 at the bottom
     headline    #FFFFFF over #E8661A
     bezel       near black, not the silver a generic mockup gives you
   The iPad device also runs off the bottom edge of the canvas. That is what
   makes it read as a screen you are looking into rather than a picture of a
   phone sitting on a page. */
const BG_TOP = "#0E1A2B";
const BG_BOTTOM = "#1E2D45";
const ORANGE = "#E8661A";
const BEZEL = "#0A0A0C";

const root = path.dirname(new URL(import.meta.url).pathname);
const fontCss = fs.readFileSync(path.join(root, "fonts.css"), "utf8");
const manifest = JSON.parse(fs.readFileSync(process.argv[2] ?? path.join(root, "shots.json"), "utf8"));

const dataUri = (file) =>
  "data:image/png;base64," + fs.readFileSync(file).toString("base64");

function page({ line1, line2, src }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{
  font-family:'Inter',sans-serif;
  background:linear-gradient(180deg, ${BG_TOP} 0%, ${BG_TOP} 38%, ${BG_BOTTOM} 100%);
  position:relative;
}
.head{position:absolute;top:186px;left:70px;right:70px;text-align:center}
.l1{font-weight:700;font-size:94px;line-height:1.08;color:#fff;letter-spacing:-2.5px}
.l2{font-weight:800;font-size:94px;line-height:1.08;color:${ORANGE};letter-spacing:-2.5px}
.frame{
  position:absolute;top:640px;left:84px;width:1116px;
  background:${BEZEL};border-radius:78px;padding:13px;
  box-shadow:0 40px 90px rgba(0,0,0,.5);
}
.frame img{display:block;width:100%;border-radius:65px}
</style></head><body>
<div class="head"><div class="l1">${line1}</div><div class="l2">${line2}</div></div>
<div class="frame"><img src="${dataUri(src)}"></div>
</body></html>`;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  args: ["--no-sandbox", "--force-color-profile=srgb"],
});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const tab = await ctx.newPage();

for (const shot of manifest) {
  const src = path.resolve(root, shot.src);
  if (!fs.existsSync(src)) {
    console.error(`skip ${shot.out}: no source at ${src}`);
    continue;
  }
  await tab.setContent(page({ ...shot, src }), { waitUntil: "load" });
  await tab.evaluate(() => document.fonts.ready);
  const out = path.resolve(root, "out", shot.out);
  await tab.screenshot({ path: out, type: "png" });
  console.log("wrote " + path.relative(root, out));
}

await browser.close();
