// The ad screens 261..272 sit behind one flag (owner 02.11.2026): off unless the build says "1", nothing given to a slot with it off,
// and every call site of the app asks the one reader. The generated pieces' own guard (a slot only behind p.ad) is tested in
// scripts/design/nd4-extract.test.py; the set of slots is read from the code here, not listed.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { AD_SLOTS, adSpec, adsOn, NATIVE_AT, withAd, type AdSlotKey } from "./ads-logic.ts";

const SRC = new URL("../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, SRC), "utf8");
const files = (dir: string): string[] => readdirSync(new URL(dir, SRC)).flatMap((f) => {
  const rel = `${dir}${f}`;
  return statSync(new URL(rel, SRC)).isDirectory() ? files(`${rel}/`) : [rel];
});
const sources = files("").filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"));
/** the slots a source asks for: adFor("a"), and both of adFor(wide ? "a" : "b") */
const slotsOf = (src: string) => [...src.matchAll(/adFor\((?:\w+ \? )?"([\w-]+)"(?: : "([\w-]+)")?\)/g)].flatMap((m) => [m[1], m[2]].filter((x) => x !== undefined));

test("ads: off unless the flag is exactly 1", () => {
  assert.equal(adsOn("1"), true);
  for (const v of [undefined, null, "", "0", "true", "yes", " 1", 1, true]) assert.equal(adsOn(v), false, `${String(v)} turned ads on`);
});

test("ads: with the flag off no slot gets a spec, with it on each gets its archive words (N of M)", () => {
  const keys = Object.keys(AD_SLOTS) as AdSlotKey[];
  assert.ok(keys.length >= 23, "the set shrank: 6 slots of 261..277 and 17 of 264..283");
  for (const k of keys) {
    assert.equal(adSpec(k, "Ad slot", false), undefined, `${k} has a spec with the flag off`);
    const on = adSpec(k, "Ad slot", true);
    assert.deepEqual(on, { id: AD_SLOTS[k].place, title: "Ad slot", place: AD_SLOTS[k].place, size: AD_SLOTS[k].size, height: AD_SLOTS[k].height, width: "width" in AD_SLOTS[k] ? AD_SLOTS[k].width : "100%" });
  }
});

test("ads: the sponsored tile is a hole in the rows only with the flag on and enough rows", () => {
  const rows = ["a", "b", "c"];
  assert.deepEqual(withAd(rows, false), rows);
  assert.deepEqual(withAd(rows, true), ["a", "b", null, "c"]);
  assert.equal(withAd(rows, true).indexOf(null), NATIVE_AT);
  assert.deepEqual(withAd(["a"], true), ["a"], "one phrase: no tile among so few");
  assert.deepEqual(withAd([], true), []);
});

test("ads: the flag is read in one file; every slot is used by the app and every use is a slot of the set", () => {
  const readers = sources.filter((f) => read(f).includes("VITE_ADS"));
  assert.deepEqual(readers, ["shell/ads.ts"], "VITE_ADS is read outside shell/ads.ts");
  assert.match(read("shell/ads.ts"), /export const ADS_ON = adsOn\(import\.meta\.env\.VITE_ADS\);/);
  const used = sources.filter((f) => f !== "shell/ads.ts").flatMap((f) => slotsOf(read(f)));
  // 274 `ad-link-gone`: the slot is in the set and the generated box exists, the link-gone screen is built elsewhere: wired when it lands
  const PENDING: string[] = [];
  assert.deepEqual([...new Set(used)].sort(), Object.keys(AD_SLOTS).filter((k) => !PENDING.includes(k)).sort(), "a slot is not wired, or a call names a slot that is not in the set");
  assert.equal(used.length, Object.keys(AD_SLOTS).length - PENDING.length, "a slot is wired twice");
});

test("ads: each wired screen hands its slot to the generated piece, the feed tile goes by the flag", () => {
  assert.match(read("screens/Feed.tsx"), /<FeedQuiet [\s\S]*?ad=\{adFor\("quiet-feed"\)\} \/>/);
  assert.match(read("screens/Feed.tsx"), /withAd\(rows, ADS_ON\)\.map\(/);
  assert.match(read("screens/talks/Likes.tsx"), /<MyMarksEmpty [^\n]*ad=\{adFor\("nothing-liked"\)\} \/>/);
  assert.match(read("screens/talks/Likes.tsx"), /<AdSlot ad=\{adFor\("under-liked"\)\} \/>/);
  assert.match(read("screens/Chat.tsx"), /<Ended [^\n]*ad=\{adFor\("talk-ended"\)\} \/>/);
  assert.match(read("screens/MyPhrase.tsx"), /<Screen [\s\S]*?ad=\{adFor\("phrase-faded"\)\} \/>/);
  assert.match(read("screens/Feed.tsx"), /<FeedSearchFoot ad=\{<AdSlot ad=\{adFor\("search-results"\)\} \/>\}/);
});

// Screens 264..283: each slot goes to the generated box (nd4/screens/ad-box.gen.tsx) in the file that draws its screen. The box draws
// nothing without p.ad, and adFor gives none with the flag off (tested above), so each wiring below is shown with the flag, absent without.
const WIRED: Record<string, string> = {
  "tables-list": "screens/tables/Tables.tsx", "no-tables": "screens/tables/Tables.tsx",
  "while-you-wait": "screens/tables/Table.tsx", "while-you-wait-wide": "screens/tables/Table.tsx", "after-game": "screens/tables/Table.tsx",
  "game-lost": "screens/tables/Table.tsx", "watching": "screens/tables/Table.tsx", "rules": "screens/tables/Table.tsx",
  "puzzle-solved": "screens/tables/solo.tsx", "empty-panel": "shell/EmptyPane.tsx", "dead-link": "screens/LostScan.tsx", "no-talks": "screens/talks/Inbox.tsx",
  "talk-missed": "screens/talks/MatchWaiting.tsx", "waiting-reply": "screens/talks/MatchWaiting.tsx", "hour-limit": "screens/Composer.tsx",
  "me-bottom": "screens/me/Me.tsx", "sidebar": "shell/TabBar.tsx",
};

test("ads 264..283: the generated box draws a slot only behind p.ad and carries the archive's frame", () => {
  const gen = read("nd4/screens/ad-box.gen.tsx");
  assert.match(gen.split("\n")[0], /^\/\/ generated from docs\/newdesign4\/.*kypros-phone\.html screen 269/, "the box is not generated from the archive");
  assert.match(gen, /<>\{p\.ad && \(<div /, "the box draws without a spec");
  for (const part of ["data-ad={p.ad.id}", "p.ad.title", "p.ad.place", "p.ad.size", "\"height\": p.ad.height", "\"width\": p.ad.width"]) assert.ok(gen.includes(part), `the box does not take ${part}`);
});

test("ads 264..283: every slot is handed to the box by its screen's file (N of M), none by another", () => {
  const keys = Object.keys(AD_SLOTS).filter((k) => !["quiet-feed", "under-liked", "talk-ended", "nothing-liked", "phrase-faded", "search-results"].includes(k));
  assert.deepEqual(Object.keys(WIRED).sort(), keys.sort(), "a slot of 264..283 has no file named here, or one named is not a slot");
  for (const [slot, file] of Object.entries(WIRED)) {
    const boxes = [...read(file).matchAll(/<AdBoxScreen ad=\{(adFor\([^()]*\))\} \/>/g)].flatMap((m) => slotsOf(m[1]));
    assert.ok(boxes.includes(slot), `${file} does not show ${slot} behind the flag`);
    const others = sources.filter((f) => f !== file && f !== "shell/ads.ts" && slotsOf(read(f)).includes(slot));
    assert.deepEqual(others, [], `${slot} is also wired in ${others.join(", ")}`);
  }
});
