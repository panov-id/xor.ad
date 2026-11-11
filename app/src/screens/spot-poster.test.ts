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
  for (const w of ["", "-tablet", "-laptop"]) {
    const wide = w ? w.slice(1) : "phone";
    const g = read(`../nd4/screens/spot-poster${w}.gen.tsx`);
    assert.match(g, new RegExp(`data-testid="poster" [^>]*"width": '${SHEET_PX[wide as keyof typeof SHEET_PX]}px'`), `spot-poster${w}: the sheet is not ${SHEET_PX[wide as keyof typeof SHEET_PX]} px, SHEET_PX is stale`);
  }
  const css = read("../../tokens/layout.css");
  assert.match(css, /\[data-testid="poster"\] \{[^}]*zoom: var\(--poster-print-zoom\)/, "layout.css: the poster prints without its zoom");
  assert.match(css, /main\[data-size="a3"\] \[data-testid="poster"\] \{ page: poster-a3; \}/, "layout.css: A3 prints on an A4 page");
});

test("72: the archive's screen at 3 widths, its sample words gone, every slot filled by SpotPoster", () => {
  const f = read("./SpotPoster.tsx");
  for (const w of ["", "-tablet", "-laptop"]) {
    const g = read(`../nd4/screens/spot-poster${w}.gen.tsx`);
    assert.doesNotMatch(g, /Warehouse|Check in here|Point your camera/, `spot-poster${w}: the archive's words are written in`);
    for (const m of g.matchAll(/[{=(]\s*p\.(\w+)/g)) assert.ok(f.includes(`${m[1]}=`), `SpotPoster.tsx: slot p.${m[1]} of spot-poster${w} is not filled`);
  }
  assert.match(f, /closedNote=\{say\(closed \? "app\.poster\.closed" : "app\.poster\.open"\)\}/, "SpotPoster.tsx: the note does not follow closed");
  const i = read("../i18n.ts");
  for (const k of ["title", "check_in", "qr", "qr2", "closed", "open", "a4", "a3", "sticker", "print"]) {
    assert.equal(i.split(`"app.poster.${k}":`).length - 1, 2, `i18n.ts: app.poster.${k} is not in both languages`);
  }
});
