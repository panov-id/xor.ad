// Screen 30 (owner 29.11, question 30): the QR sheet shows «district · distance» when a place is chosen; with no place it
// says so in its own words, and never a distance from the fallback point.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { qrWhere } from "./qr-where.ts";
const say = (k: string, v?: Record<string, string | number>) => (v ? `${v.n} ${k === "web.feed.km" ? "km" : "m"}` : `[${k}]`);


const qr = { lat: 41.9, lon: 12.5 };

test("screen 30: a chosen place gives «district · distance»", () => {
  const w = qrWhere(qr, { lat: 41.9, lon: 12.54, name: "Trastevere", chosen: true }, say);
  assert.equal(w.hasWhere, true);
  assert.match(w.where, /^Trastevere · \d/, w.where);
});

test("screen 30: no chosen place gives its own text, no distance", () => {
  const w = qrWhere(qr, { lat: 41.9, lon: 12.5, name: "", chosen: false }, say);
  assert.equal(w.hasWhere, true);
  assert.equal(w.where, say("app.qr.no_place"));
  assert.doesNotMatch(w.where, /·|\d/);
});

test("screen 30: the QR sheet uses it, and the text is in ru and en", () => {
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  assert.match(app.split("function QrAsk(")[1] ?? "", /qrWhere\(/, "App.tsx: the sheet still has where=\"\" hasWhere={false}");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.equal(i18n.match(/"app\.qr\.no_place":/g)?.length, 2, "app.qr.no_place is not in both dictionaries");
});
