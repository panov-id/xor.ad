// The place map's pure part (place-map.ts). scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { City } from "../../../../depth/core/place.ts";
import { citiesOn, dragged, LABELS, mapState, mergePlaces, sameName, pinched, pxPerM, tilePath, tilesFor, toView } from "./place-map.ts";

const LIMASSOL = { lat: 34.68, lon: 33.04 };

test("pxPerM: radius × 1.6 fills half the short side", () => {
  assert.equal(pxPerM(1000, 390, 400), 195 / 1600);
  assert.equal(pxPerM(1000, 1920, 400), 200 / 1600);
});

test("toView and dragged: the centre sits in the middle, a drag moves it the other way and back", () => {
  const s = pxPerM(1000, 400, 400);
  assert.deepEqual(toView(LIMASSOL, LIMASSOL, s, 400, 400), [200, 200]);
  const east = toView({ lat: 34.68, lon: 33.05 }, LIMASSOL, s, 400, 400);
  assert.ok(east[0] > 200 && east[1] === 200, "east is to the right");
  const c = dragged(LIMASSOL, 100, 0, s);
  assert.ok(c.lon < LIMASSOL.lon, "drag right: the centre goes west");
  const back = dragged(c, -100, 0, s);
  assert.ok(Math.abs(back.lon - LIMASSOL.lon) < 1e-9 && back.lat === LIMASSOL.lat);
  assert.ok(dragged({ lat: 0, lon: 179.999 }, -1000, 0, s).lon < -179, "across the antimeridian");
});

test("tilesFor: no land under 3 km; at 10 km around Limassol the tiles of Cyprus's south coast", () => {
  for (const r of [100, 300, 1000] as const) assert.deepEqual(tilesFor(LIMASSOL, r, 390, 600), []);
  assert.deepEqual(tilesFor(LIMASSOL, 10000, 390, 600), ["34_32", "34_33"]);
  assert.deepEqual(tilesFor({ lat: 0.05, lon: 179.95 }, 10000, 600, 600), ["-1_179", "-1_-180", "0_179", "0_-180"]);
});

test("tilePath: a tile's ring lands where its degrees are; an empty tile draws nothing", () => {
  const s = pxPerM(10000, 400, 400);
  const d = tilePath("34_33", { r: [[40, 680, 50, 680, 50, 690]] }, LIMASSOL, s, 400, 400);
  assert.match(d, /^M200\.0 200\.0L\d+\.\d \d+\.\d+L\d+\.\d \d+\.\d+Z$/);
  assert.equal(tilePath("34_33", { r: [] }, LIMASSOL, s, 400, 400), "");
});

test("citiesOn: only those on the view, the biggest first, all as points, six named", () => {
  const near = (n: number): City => [`c${n}`, "CY", 34.68 + n * 0.006, 33.04, 1000 - n];
  const all: City[] = [["Far", "IT", 41.9, 12.5, 9e6], ...Array.from({ length: 9 }, (_, i) => near(i))];
  const got = citiesOn(all, LIMASSOL, 3000, 390, 600);
  assert.equal(got.length, 9);
  assert.deepEqual(got.filter((c) => c.label).map((c) => c.name), ["c0", "c1", "c2", "c3", "c4", "c5"]);
  assert.equal(LABELS, 6);
});

test("a village of population 0 from the real file is a point on the map, none lost in the merge", () => {
  const doc = JSON.parse(readFileSync(new URL("./villages-cy.json", import.meta.url), "utf8")) as { cities: City[] };
  const zero = doc.cities.find((p) => p[4] === 0)!;
  const all = mergePlaces([["Big", "CY", zero[2], zero[3], 90000]], doc.cities);
  assert.equal(all.length, doc.cities.length + 1);
  assert.equal(all[0][0], "Big");
  const got = citiesOn(all, { lat: zero[2], lon: zero[3] }, 10000, 390, 600);
  assert.ok(got.some((c) => c.name === zero[0]), zero[0]);
});

test("mergePlaces: the same place in both lists stays once", () => {
  const p: City = ["A", "CY", 1, 2, 5];
  assert.equal(mergePlaces([p], [p]).length, 1);
});

test("pinched: the radius follows the fingers to the nearest of the four steps", () => {
  assert.equal(pinched(1000, 1), 1000);
  assert.equal(pinched(1000, 3), 300);
  assert.equal(pinched(1000, 1 / 3), 3000);
  assert.equal(pinched(1000, 100), 300);
  assert.equal(pinched(1000, 0.001), 10000);
  assert.equal(pinched(1000, 0), 1000);
  assert.equal(pinched(1000, Number.NaN), 1000);
});

// T-090: the map view and the place screen stand on the redesign's parts (docs/design/canvas/redesign/src/entry.html place)
test("place-map: «On the map» fills the screen with the live map; the radius, what the feed did, «Here» and «back» are there", () => {
  const src = readFileSync(new URL("./Place.tsx", import.meta.url), "utf8");
  const kit = readFileSync(new URL("../../../tokens/nd4-kit.css", import.meta.url), "utf8");
  assert.doesNotMatch(src, /nd4\//, "Place.tsx: the archive's screens are still drawn");
  const view = src.slice(src.indexOf('if (view === "map")'), src.indexOf("</RwScreen>", src.indexOf('if (view === "map")')));
  assert.match(view, /<div className="rw-entry-map nd-place-map" data-full="">\{map\}/, "the map view has no map, or not in the kit's colours");
  assert.match(view, /<Top [^\n]*onBack=\{\(\) => setView\("main"\)\}/, "«back» does not lead to the place");
  assert.match(view, /type="range" min=\{0\} max=\{RADII\.length - 1\}[^\n]*aria-valuetext=\{radiusText\(radius\)\}\s*onChange=\{\(e\) => setRadius\(RADII\[Number\(e\.target\.value\)\]\)\} data-testid="place-radius"/, "the radius is not a range that says its step");
  for (const id of ["place-lead", "place-wider", "place-here"]) assert.ok(view.includes(`data-testid="${id}"`), `the map view has no ${id}`);
  assert.match(view, /\{nearChip\}/, "the map does not say what is near");
  assert.match(src, /const nearChip = <span className="rw-chip" data-testid="place-near" data-kind=\{kind\}>\{nearLine\}<\/span>;/);
  assert.match(src, /const map = <PlaceMap at=\{at\} radius=\{radius\} onMove=\{\(c\) => \{ setNamed\(null\); setAt\(c\); \}\} onRadius=\{setRadius\} onSea=\{setSea\} \/>;/, "a drag of the map does not move the point");
  assert.match(src, /data-sea=\{land\.length > 0 && state !== "no-land" \? "" : undefined\}/, "with land drawn the map's ground is the sea (archive 024, 026), but not when a tile failed (028: the plain card)");
  assert.match(kit, /\.nd-place-map \.k-map\[data-sea\][^{]*\{ background:/, "the kit has the sea's ground for the map with data-sea");
  const main = readFileSync(new URL("../../main.tsx", import.meta.url), "utf8");
  assert.match(main, /import "\.\.\/tokens\/nd4-kit\.css";/, "main.tsx loads the archive's sheet nd4-kit.css");
  assert.match(kit, /\.nd-place-map \.k-map-ring \{[^}]*stroke-dasharray:none/, "the ring on screen 23 is solid, as the archive draws it");
});

// docs/newdesign4 screens 26–28: the line under the radius. A square island 0..1 of the tile 34_33 (milli-degrees).
test("nearKind and onLand: sea only when known, «around you» when no city is near, near otherwise", async () => {
  const { metres, nearKind, onLand, CITY_NEAR_M } = await import("./place-map.ts");
  const island = [{ key: "34_33", t: { r: [[100, 100, 900, 100, 900, 900, 100, 900]] } }];
  assert.equal(onLand({ lat: 34.5, lon: 33.5 }, island), true);
  assert.equal(onLand({ lat: 34.05, lon: 33.5 }, island), false, "south of the island is sea");
  const lake = [{ key: "34_33", t: { r: [...island[0].t.r, [400, 400, 600, 400, 600, 600, 400, 600]] } }];
  assert.equal(onLand({ lat: 34.5, lon: 33.5 }, lake), false, "a lake is a hole in the land");
  assert.equal(nearKind(true, 2000, 3000), "sea");
  assert.equal(nearKind(null, 2000, 3000), "near", "land not loaded (28) is not the sea");
  assert.equal(nearKind(false, 2000, 3000), "near");
  assert.equal(nearKind(false, CITY_NEAR_M + 1, 3000), "none");
  assert.equal(nearKind(true, 20_000, 3000), "none", "no city near wins over the sea");
  assert.equal(nearKind(false, 20_000, 25_000), "near", "a wide circle reaches the city");
  assert.ok(Math.abs(metres({ lat: 34, lon: 33 }, { lat: 34.01, lon: 33 }) - 1113.2) < 1);
});

test("widenedFor: the feed's grown circle reaches the map only for the radius the feed asked with", async () => {
  const { noteWidened, widenedFor } = await import("../feed-logic.ts");
  noteWidened(1000, 25000);
  assert.equal(widenedFor(1000), 25000);
  assert.equal(widenedFor(3000), null);
  noteWidened(1000, null);
  assert.equal(widenedFor(1000), null);
});

test("place-map: the widened line is shown only at the saved place, not for a point moved off it (panel 31.10)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./Place.tsx", import.meta.url), "utf8");
  assert.match(src, /const atSaved = now\.chosen && Math\.abs\(at\.lat - now\.lat\) < 1e-6 && Math\.abs\(at\.lon - now\.lon\) < 1e-6;/, "the point is compared with the saved place");
  assert.match(src, /const wider = atSaved \? widenedFor\(radius\) : null;/, "off the saved place there is no widened line");
});

test("screen 22: the place screen: the menu of the feed (in «Me» its own), the map beside the form from 820, an error and the QR's question in sight", () => {
  const src = readFileSync(new URL("./Place.tsx", import.meta.url), "utf8");
  assert.match(src, /name: "place", className: "rw-entry", tab: me \? "me" as const : "feed" as const, sub: true, aside: me,/, "the menu lights another section");
  assert.match(src, /const live = wide && !wizard && !me;/, "the map stands where the sheet has none");
  assert.match(src, /\{live && <div className="rw-entry-map nd-place-map">\{map\}\{spot\}<div className="rw-entry-under">\{nearChip\}\{toMap\}<\/div><\/div>\}/, "no map beside the form");
  // the pin of the sheet stands over the map, which draws none of its own; a name only while the point stands on that place
  assert.match(src, /const town = near && \(named \|\| \(near\.m \?\? Infinity\) < 500\) \? near\.name : "";/, "the pin names a place it does not stand on");
  assert.match(src, /\{!live && toMap\}/, "without the map beside it the place has no way to the map");
  // the error stands under the search it is about, the QR's question and the note about the area at the foot: not only to a screen reader
  assert.match(src, /\{error && <p className="rw-bad" role="alert" data-testid=\{wizard \? "error" : "place-error"\}>\{error\}<\/p>\}/);
  assert.match(src, /const note = start \? nowLine : say\(wizard \? "app\.place\.area_only" : "app\.place\.note"\);/);
  assert.match(src, /data-testid="place-note">\{note\}</);
});

// T-023.2: labels do not overlap (docs/design/canvas/project/map-labels.dc.html)
test("citiesOn: one label per name without diacritics; of two overlapping labels the more populous stays", () => {
  const at = { lat: 34.7, lon: 33.1 };
  const all: City[] = [
    ["Germasogeia", "CY", 34.7, 33.1, 5000], ["Germasógeia", "CY", 34.7, 33.1, 4000],
    ["Kato Polemidia", "CY", 34.72, 33.1, 3000], ["Káto Polemídia", "CY", 34.72, 33.1, 2000],
  ];
  const named = citiesOn(all, at, 10000, 600, 600).filter((c) => c.label).map((c) => c.name);
  assert.deepEqual(named, ["Germasogeia", "Kato Polemidia"]);
  const two: City[] = [["Small", "CY", 34.7, 33.1, 10], ["Big", "CY", 34.7002, 33.1002, 900]];
  const got = citiesOn([...two].sort((a, b) => b[4] - a[4]), at, 3000, 600, 600);
  assert.equal(got.length, 2, "both stay as points");
  assert.deepEqual(got.filter((c) => c.label).map((c) => c.name), ["Big"]);
  assert.equal(sameName("Káto Polemídia", "kato polemidia"), true);
});

// T-023.3: the map's states
test("mapState: none below LAND_FROM (1 km is none, not no-land), loading, no-land, sea, land", () => {
  assert.equal(mapState(1000, false, null), "none", "1 km: no tiles are asked for, not a failure");
  assert.notEqual(mapState(1000, false, null), "no-land");
  assert.equal(mapState(300, true, null), "none");
  assert.equal(mapState(3000, true, null), "loading");
  assert.equal(mapState(3000, false, null), "no-land");
  assert.equal(mapState(10000, false, true), "sea");
  assert.equal(mapState(10000, false, false), "land");
});

test("place-map: the states reach the screen, each with its own text in ru and en", () => {
  const src = readFileSync(new URL("./Place.tsx", import.meta.url), "utf8");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.match(src, /data-map-state=\{state\}/, "the map box carries data-map-state");
  assert.match(src, /const state = mapState\(/, "the state comes from the pure function");
  for (const k of ["loading", "noLand", "sea"]) {
    assert.match(src, new RegExp(`app\\.place\\.state\\.${k}`), `Place.tsx says ${k}`);
    assert.equal(i18n.split(`"app.place.state.${k}"`).length - 1, 2, `${k}: one text in ru and one in en`);
  }
  assert.match(src, /state === "no-land"/, "the plate is only for no-land");
  assert.match(src, /"none"/, "none is a state of its own");
});
