// Offline open of the designer pack: node offline-open.mjs <unpacked sosed-designer-pack dir>
// Opens every layouts/*.html by file:// in Chromium; any request that is not file:// or data: is a fail, a missing
// file inside the pack is a fail, an INDEX.md link to a missing file is a fail. Run in Docker with --network none
// (offline-open.sh). Exit 0 clean, 1 a fail.
import { chromium } from "playwright";
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";

const dir = realpathSync(process.argv[2]);
const inside = (p) => { try { const r = realpathSync(p); return (r === dir || r.startsWith(dir + sep)) && statSync(r).isFile(); } catch { return false; } };
const home = "file://" + dir + "/";
const want = Number(process.argv[3] || 849); // 283 archive screens x 3 widths
const lay = join(dir, "layouts");
let bad = 0;
const index = readFileSync(join(dir, "INDEX.md"), "utf8");
const links = [...index.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
const broken = links.filter((l) => !inside(resolve(dir, decodeURIComponent(l.split("#")[0].split(" ")[0]))));
if (broken.length) { bad++; console.log("FAIL index links broken", broken.length, broken.slice(0, 3)); }
const pages = readdirSync(lay).filter((f) => f.endsWith(".html"));
if (pages.length !== want) { bad++; console.log("FAIL pages", pages.length, "want", want); }
const unlisted = pages.filter((f) => !links.includes("layouts/" + f));
if (unlisted.length) { bad++; console.log("FAIL layouts not in INDEX.md", unlisted.length, unlisted.slice(0, 3)); }
const browser = await chromium.launch();
const page = await browser.newPage();
const outside = [];
const missing = [];
const errors = [];
let cur = "";   // the page being opened, so every finding names its page
page.on("pageerror", (e) => errors.push(`${cur}: ${e.message}`));
page.on("request", (r) => { const u = r.url(); if (!u.startsWith(home) && !u.startsWith("data:")) outside.push(`${cur}: ${u}`); });
page.on("requestfailed", (r) => { if (r.url().startsWith(home) && !/ERR_ABORTED/.test(r.failure()?.errorText || "")) missing.push(`${cur}: ${r.url()}`); });
for (const f of pages) {
  cur = f;
  await page.goto("file://" + join(lay, f), { waitUntil: "load", timeout: 15000 }).catch((e) => { bad++; console.log("FAIL open", f, e.message); });
}
await browser.close();
if (outside.length) { bad++; console.log("FAIL requests outside the pack", outside.length, [...new Set(outside)].slice(0, 5)); }
if (missing.length) { bad++; console.log("FAIL missing files inside the pack", missing.length, [...new Set(missing)].slice(0, 5)); }
if (errors.length) { bad++; console.log("FAIL page errors", errors.length, errors.slice(0, 3)); }
console.log(`offline-open: pages ${pages.length}, index links ${links.length}, broken ${broken.length}, outside ${outside.length}, missing ${missing.length}, errors ${errors.length}`);
process.exit(bad ? 1 : 0);
