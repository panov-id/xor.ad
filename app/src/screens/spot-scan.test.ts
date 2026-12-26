// newdesign4 74 spot-scan: the redesign's page of a live link (T-090.9), the pinned card a member's only,
// «Check in» and «Not now» wired, the words in both languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("74: the redesign's page: what the node tells a stranger and no more, two answers wired", () => {
  const f = read("./SpotScan.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotScan.tsx: the archive's drawing is back");
  assert.match(f, /<SpotDoor screen="spot-scan"/, "SpotScan.tsx: not the redesign's screen");
  assert.match(f, /<RwScreen name=\{screen\} title=\{title\} data-state=\{state\} aside=\{null\}>/, "SpotScan.tsx: a page with no seat draws the menu or the talks");
  for (const id of ["spot-scan", "spot-scan-name", "spot-scan-meta", "spot-scan-note", "spot-scan-not-now", "spot-check-in", "spot-scan-close"]) assert.match(f, new RegExp(`estid="${id}"`, "i"), `SpotScan.tsx: no ${id}`);
  assert.doesNotMatch(f, /pinned=|inside=|\.pinned/, "SpotScan.tsx: a stranger is shown a member's card");
  assert.match(f, /onClick=\{onClose\} data-testid="spot-scan-not-now"/, "SpotScan.tsx: «Not now» does nothing");
  assert.match(f, /onClick=\{onCheckIn\} data-testid="spot-check-in"/, "SpotScan.tsx: «Check in» does nothing");
  for (const k of ["closed_only", "street_stays"]) assert.ok(f.includes(`say("rw.spots.${k}")`), `SpotScan.tsx: rw.spots.${k} is not said before the entry`);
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
