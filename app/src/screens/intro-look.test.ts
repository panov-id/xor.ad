// wizard-5 (newdesign4 screen 21): the place is the intro's fifth card, the archive's markup, not the plain place screen.
// Read from the source: a screen that drops the step or its parts fails here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const intro = readFileSync(new URL("./Intro.tsx", import.meta.url), "utf8");
const place = readFileSync(new URL("./me/Place.tsx", import.meta.url), "utf8");
const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");

test("wizard-5: the fourth card's «next» opens the place inside the intro", () => {
  assert.match(intro, /if \(n === INTRO_CARDS\.length\) return <Place wizard onChosen=\{onPlaced\} onBack=\{\(\) => setN\(n - 1\)\}/, "Intro.tsx: the fifth card is not the place, or its back does not step to card 4");
  assert.doesNotMatch(intro, /last \? onDone\(\) : setN/, "Intro.tsx: the last card still leaves the intro for the plain place screen");
});

test("wizard-5: the place step has the search, the cities in a row and the point row", () => {
  const wiz = place.split("if (wizard) {")[1]?.split('if (view === "map")')[0] ?? "";
  assert.match(wiz, /drawing === "laptop" \? Wizard5ScreenLaptop : drawing === "tablet" \? Wizard5ScreenTablet : Wizard5Screen/, "Place.tsx: the wizard step is not the archive's screen 21 by width");
  assert.match(wiz, /onCity=\{\(i\) => \(\) => \{ const p = found\[i\]; if \(p\) go\(p\); \}\}/, "Place.tsx: a city tile does not pick the city");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/wizard-5${w}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["intro-place", "place-search", "place-found", "place-city", "place-coords", "place-step", "place-here", "intro-back"]) {
      assert.ok(gen.includes(`data-testid="${id}"`), `wizard-5${w}: no ${id}`);
    }
    assert.equal(gen.match(/data-testid="place-step"/g)?.length, 3, `wizard-5${w}: not three radius chips`);
    assert.doesNotMatch(gen, /Use where I am now|Where is your street|Molos/, `wizard-5${w}: the archive's words or the device's place are in`);
  }
});

test("F05: the place step draws three radius chips, each with a radius behind it; QR and pasted point differ by icon", () => {
  for (const name of ["place", "place-tablet", "place-laptop", "wizard-5", "wizard-5-tablet", "wizard-5-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/${name}.gen.tsx`, import.meta.url), "utf8");
    // RADII indices 1..3 (1, 3, 10 km): an index past the list is a chip with no word on it
    assert.deepEqual([...gen.matchAll(/\{p\.steps\[(\d+)\]\}/g)].map((m) => Number(m[1])), [1, 2, 3], `${name}: chips are not steps 1..3`);
    if (name.startsWith("place")) assert.match(gen, /data-testid="place-map-open"[^>]*"height": '56px'/, `${name}: the map card is not a 56px row`);
  }
  for (const w of ["", "-tablet", "-laptop"]) {
    assert.match(readFileSync(new URL(`../nd4/screens/place-row${w}.gen.tsx`, import.meta.url), "utf8"), /\{p\.icon \?\? <svg/, `place-row${w}: no icon prop`);
  }
  assert.match(place, /testid="place-qr" icon=\{rowIcon\("qr"\)\}/, "Place.tsx: the QR row has no QR icon");
  assert.match(place, /testid="place-coords" icon=\{rowIcon\("place"\)\}/, "Place.tsx: the pasted-point row has no map pin (NdIcon «pin» is the PIN keypad)");
});

test("wizard-5: two cities stand before a letter is typed, the nearest to the point", () => {
  assert.match(place, /wizard && !q\.trim\(\) \? allCities\(\)\.then\(\(all\) => nearest\(all, from, SHOWN\)\)/, "Place.tsx: the wizard step shows no cities before the search");
});

test("wizard-5: «here» in the intro leads to the feed", () => {
  assert.match(app, /<Intro [^\n]*onPlaced=\{toFeed\}/, "App.tsx: the intro's place does not lead to the feed");
});

test("wizard-1…4: the archive's screens 17–20 at three widths, skip and next wired, every text through p.t", () => {
  for (let k = 1; k <= 4; k++) {
    for (const w of ["", "-tablet", "-laptop"]) {
      const gen = readFileSync(new URL(`../nd4/screens/wizard-${k}${w}.gen.tsx`, import.meta.url), "utf8");
      assert.match(gen, new RegExp(`screen ${16 + k} \\(family wizard-${k}`), `wizard-${k}${w}: not generated from screen ${16 + k}`);
      assert.match(gen, /onClick=\{p\.onSkip\} data-testid="intro-close"/, `wizard-${k}${w}: «Skip» does not leave the intro`);
      assert.match(gen, /onClick=\{p\.onNext\} data-testid="intro-next"/, `wizard-${k}${w}: «Next» does not go on`);
      if (k > 1) assert.match(gen, /onClick=\{p\.onBack\} data-testid="intro-back"/, `wizard-${k}${w}: «back» goes nowhere`);
      const bare = [...gen.matchAll(/>([^<{}>]*[A-Za-z][^<{}>]*)</g)].map((m) => m[1].trim()).filter(Boolean);
      assert.deepEqual(bare, [], `wizard-${k}${w}: archive text left untranslatable`);
    }
    assert.match(intro, new RegExp(`\\[Wizard${k}Screen, Wizard${k}ScreenTablet, Wizard${k}ScreenLaptop\\]`), `Intro.tsx: card ${k} is not the archive's screen`);
  }
  assert.match(intro, /onBack=\{\(\) => setN\(Math\.max\(0, n - 1\)\)\}/, "Intro.tsx: «back» does not step back");
  assert.match(intro, /<Screen t=\{words\(/, "Intro.tsx: the cards get no words");
});

test("spec 253: the wizard steps by a swipe too — left next, right back, short or vertical drags stay", async () => {
  const { swipeStep, SWIPE_MIN } = await import("./intro-swipe.ts");
  assert.equal(swipeStep(-SWIPE_MIN, 0, 1, 4), 2, "left: next");
  assert.equal(swipeStep(SWIPE_MIN, 0, 1, 4), 0, "right: back");
  assert.equal(swipeStep(SWIPE_MIN, 0, 0, 4), 0, "no back past the first");
  assert.equal(swipeStep(-SWIPE_MIN, 0, 4, 4), 4, "no next past the place");
  assert.equal(swipeStep(-(SWIPE_MIN - 1), 0, 1, 4), 1, "a short drag stays");
  assert.equal(swipeStep(-SWIPE_MIN, SWIPE_MIN * 2, 1, 4), 1, "a vertical scroll stays");
});
