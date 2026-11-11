// newdesign4 74 spot-scan: the archive's sheet (phone only; 820 and 1440 draw none), its sample words gone, the pinned card a member's only,
// «Check in» and «Not now» wired, the words in both languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("74: the archive's sheet, its sample words gone, every slot SpotScan needs filled, the pinned card conditional", () => {
  const g = read("../nd4/screens/spot-scan.gen.tsx");
  assert.match(g, /^\/\/ generated from docs\/newdesign4\/kit\/sosed-design-2026-10-29\/screens\/kypros-phone\.html screen 74/, "spot-scan: not taken from the archive");
  assert.doesNotMatch(g, /Warehouse|46 of 300|Welcome! Be kind|sunrise26|Not now|Check in/, "spot-scan: the archive's words are written in");
  for (const id of ["spot-scan", "spot-scan-name", "spot-scan-meta", "spot-scan-note", "spot-scan-not-now", "spot-check-in", "spot-scan-close"]) assert.ok(g.includes(`data-testid="${id}"`), `spot-scan: no ${id}`);
  assert.match(g, /p\.pinned \?|p\.pinned &&|\(p\.pinned\)/, "spot-scan: the pinned card is drawn for a stranger");
  const f = read("./SpotScan.tsx");
  for (const slot of ["name=", "meta=", "note=", "notNowText=", "checkInText=", "onCheckIn=", "onClose="]) assert.ok(f.includes(slot), `SpotScan.tsx: ${slot} not filled`);
  assert.match(read("../nd4/screens/spot-pin-line.gen.tsx"), /screen 74[\s\S]*⟦|data-testid="spot-pin-line"/, "spot-pin-line: not generated");
});

test("74: every spot_scan text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["open_till", "note", "not_now", "check_in"]) assert.equal(i.split(`"app.spot_scan.${k}":`).length - 1, 2, `i18n.ts: app.spot_scan.${k} is not in both languages`);
});

test("74: «Check in» goes to /join#c=<code>, the app joins once seated, a dead code shows 76", () => {
  const app = read("../shell/App.tsx");
  assert.match(app, /onCheckIn=\{\(code\) => \{ location\.assign\(`\/join#c=\$\{encodeURIComponent\(code\)\}`\)/, "App.tsx: «Check in» goes nowhere");
  assert.match(app, /seated\.client\.joinSpot\(JOIN_CODE\)/, "App.tsx: the code is never joined");
  assert.match(app, /status === 404\) setScreen\(\{ at: "spot-gone" \}\)/, "App.tsx: a dead code does not show 76");
});
