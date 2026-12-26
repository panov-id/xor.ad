// wizard-5 (newdesign4 screen 21): the place is the intro's fifth card, not the plain place screen.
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

test("T-090: the wizard's place step is the redesign's: the dots 5 of 5, «back» to card 4, the same body as the place screen", () => {
  assert.doesNotMatch(place, /nd4\/|className="nd-|className="k-screen/, "Place.tsx: the archive's markup is still drawn");
  const wiz = place.slice(place.lastIndexOf("  if (wizard) {"));
  assert.match(wiz, /const step = \{ n: 5, of: 5 \};/);
  assert.match(wiz, /<Entry name="intro" title=\{say\("app\.place\.street"\)\} data-step="place">\s*<EntryTop onBack=\{onBack\} backTestid="intro-back"/, "the step is not the intro's, or has no way back");
  assert.equal(wiz.split("{body}").length - 1, 2, "the wizard and the place screen do not share one body");
  assert.match(place, /const city = [^\n]*onClick=\{\(\) => \{ go\(p\); setQ\(""\); \}\} data-testid="place-city"/, "Place.tsx: a city's row does not pick the city");
  for (const id of ["place-search", "place-found", "place-coords", "place-qr", "place-chosen", "place-map-open", "place-here", "place-point", "place-note", "place-help"]) assert.ok(place.includes(`data-testid="${id}"`), `Place.tsx: no ${id}`);
  assert.match(place, /data-testid=\{wizard \? "intro-place" : undefined\}/);
});

test("F05: the place step draws three radius chips, each with a radius behind it; QR and pasted point differ by icon", () => {
  assert.match(place, /choices=\{RADII\.slice\(1\)\.map\(\(r\) => \(\{ value: r, label: radiusText\(r\), testid: "place-step" \}\)\)\} onPick=\{setRadius\}/, "Place.tsx: the radius is not a choice of 1, 3, 10 km");
  assert.match(place, /<Row key="qr" icon="qr" [^\n]*onClick=\{onQr\} data-testid="place-qr"/, "Place.tsx: the QR row has no QR icon, or leads nowhere");
  assert.match(place, /<Row key="pt" icon="coords" [^\n]*data-testid="place-coords"/, "Place.tsx: the pasted-point row has no icon of its own");
});

test("T-090: before a letter is typed the place step offers what the sheet does: recent places, the QR, a pasted point; cities come with the search", () => {
  assert.match(place, /const list = searchCities\(q, SHOWN\);/, "Place.tsx: the search finds no cities");
  assert.doesNotMatch(place, /wizard \? found/, "Place.tsx: the step lists a city nobody asked for");
});

test("wizard-5: «here» in the intro leads to the feed", () => {
  assert.match(app, /<Intro [^\n]*onPlaced=\{toFeed\}/, "App.tsx: the intro's place does not lead to the feed");
});

test("T-090: the four cards of the redesign: 5 dots, «Skip» goes to the place step, «Next» goes on, «back» steps back from the second, own words", () => {
  assert.doesNotMatch(intro, /nd4\/|className="nd-|className="k-/, "Intro.tsx: the archive's cards are still drawn");
  assert.match(intro, /of = INTRO_CARDS\.length \+ 1;/);
  assert.match(intro, /<EntryTop onBack=\{n > 0 \? \(\) => setN\(Math\.max\(0, n - 1\)\) : undefined\} backTestid="intro-back" now=\{n \+ 1\} of=\{of\}/, "Intro.tsx: «back» does not step back");
  assert.match(intro, /onClick=\{\(\) => setN\(INTRO_CARDS\.length\)\} data-testid="intro-close"/, "Intro.tsx: «Skip» does not lead to the place step");
  assert.match(intro, /onClick=\{\(\) => setN\(n \+ 1\)\} data-testid="intro-next"/, "Intro.tsx: «Next» does not go on");
  assert.match(intro, /form=\{\{ "data-testid": "intro-step", "data-step": String\(n \+ 1\) \}\}/, "Intro.tsx: the step has no number");
  const words = readFileSync(new URL("../i18n/rw-entry.ts", import.meta.url), "utf8");
  for (const k of ["say", "both", "tables", "safe"]) for (const part of ["title", "text"]) assert.equal(words.split(`"rw.entry.${k}_${part}":`).length - 1, 17, `rw.entry.${k}_${part} is not in 17 languages`);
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
