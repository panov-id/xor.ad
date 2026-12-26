// newdesign4 72 spot-poster: the organiser's poster; its QR leads to /s/<paper code>, its size sets the print zoom per drawing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { POSTER_PX, posterLink, posterZoom, SHEET_PX } from "./spot-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("72: the QR leads to the spot's public preview by its paper code, escaped", () => {
  assert.equal(posterLink("https://sosed.place/", "ab3k9mnpqr"), "https://sosed.place/s/ab3k9mnpqr");
  assert.equal(posterLink("http://x", "a/b"), "http://x/s/a%2Fb");
});

test("72: each size prints at its own width from each drawing's sheet", () => {
  for (const wide of ["phone", "tablet", "laptop"] as const) {
    for (const size of ["a4", "a3", "sticker"] as const) {
      assert.ok(Math.abs(posterZoom(size, wide) * SHEET_PX[wide] - POSTER_PX[size]) < 1, `${size} from ${wide} does not print ${POSTER_PX[size]} px wide`);
    }
  }
  assert.match(read("./SpotPoster.tsx"), /<Paper testid="poster" width=\{SHEET_PX\[wide\]\} zoom=\{posterZoom\(size, wide\)\}/, "SpotPoster.tsx: the sheet is not as wide as SHEET_PX says, it prints at a wrong size");
  const parts = read("./print-parts.tsx");
  assert.ok(parts.includes("style={{ width, [`--${testid}-print-zoom`]: String(zoom) }"), "print-parts.tsx: the sheet does not carry its width and its print zoom");
  const css = read("../../tokens/layout.css");
  assert.match(css, /\[data-testid="poster"\] \{[^}]*zoom: var\(--poster-print-zoom\)/, "layout.css: the poster prints without its zoom");
  assert.match(css, /main\[data-size="a3"\] \[data-testid="poster"\] \{ page: poster-a3; \}/, "layout.css: A3 prints on an A4 page");
});

test("72: the redesign's poster speaks politely, prints, follows closed, and its words are in the languages they need", async () => {
  const f = read("./SpotPoster.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotPoster.tsx: the archive's drawing is back");
  assert.match(f, /<RwScreen name="spot-poster"[^>]* data-size=\{size\} tab="feed" sub/, "SpotPoster.tsx: not the redesign's screen, or A3 is not marked for print");
  for (const id of ["composer-back", "poster", "poster-name", "poster-qr", "poster-photo-img", "poster-pdf", "poster-print"]) assert.ok(f.includes(`estid="${id}"`), `SpotPoster.tsx: no ${id}`);
  assert.match(f, /c\.addData\(posterLink\(location\.origin, code\)\)/, "SpotPoster.tsx: the QR does not carry the spot's link");
  assert.match(f, /say\(closed \? "app\.poster\.closed" : "app\.poster\.open"\)/, "SpotPoster.tsx: the note does not follow closed");
  assert.equal(f.split("window.print()").length - 1, 2, "SpotPoster.tsx: «Save PDF» or «Print» does nothing");
  const { SPOTS } = await import("../i18n/rw-spots.ts");
  for (const k of ["check_in", "qr", "qr2"]) {
    assert.ok(f.includes(`say("rw.spots.${k}")`), `SpotPoster.tsx: rw.spots.${k} is not on the poster`);
    assert.match(SPOTS.ru[`rw.spots.${k}`], /^(Отметьтесь|Наведите|Узнайте) ?/, `rw-spots.ts: rw.spots.${k} speaks to a stranger in the familiar form`);
  }
  const i = read("../i18n.ts");
  for (const k of ["title", "closed", "open", "a4", "a3", "sticker", "print"]) {
    assert.equal(i.split(`"app.poster.${k}":`).length - 1, 2, `i18n.ts: app.poster.${k} is not in both languages`);
  }
});
