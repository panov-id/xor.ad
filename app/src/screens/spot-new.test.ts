// newdesign4 71 spot-new: the redesign's form (T-090.9), the node's body from the form, words in both languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { canMakeSpot, SPOT_FORM_START, spotBody } from "./spot-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("71: the redesign's form: every choice of the node's fields, the name's limit, the button off until there is a name", () => {
  const f = read("./SpotNew.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotNew.tsx: the archive's drawing is back");
  assert.match(f, /<RwScreen name="spot-new"[^>]* tab="feed" sub/, "SpotNew.tsx: not the redesign's screen");
  for (const line of ['KINDS: SpotKind[] = ["live", "paper"]', 'TERMS: SpotTerm[] = ["h2", "h6", "h12", "h24"]', 'CAPS: SpotCap[] = ["c50", "c300", "none"]']) assert.ok(f.includes(line), `SpotNew.tsx: ${line} is not whole`);
  for (const [k, list] of [["kind", "KINDS"], ["hours", "TERMS"], ["cap", "CAPS"]]) assert.ok(f.split("\n").some((l) => l.includes(`choices={${list}.map(`) && l.includes("testid: `spot-" + k + "-${k}`")), `SpotNew.tsx: the choices of ${k} are not all drawn`);
  for (const id of ["composer-back", "spot-new-lead", "spot-name", "spot-closed", "spot-closed-note", "spot-kind-note", "spot-make"]) assert.ok(f.includes(`estid="${id}"`), `SpotNew.tsx: no ${id}`);
  assert.match(f, /maxLength=\{SPOT_NAME_MAX\}/, "SpotNew.tsx: the name has no limit");
  assert.match(f, /off=\{!ok\} onClick=\{make\}/, "SpotNew.tsx: «Make the code» does not say it needs a name");
  assert.match(f, /on=\{f\.closed\} onClick=\{\(\) => set\(\{ closed: !f\.closed \}\)\}/, "SpotNew.tsx: «closed» does not switch");
});

test("71: the node's body from the form: trimmed name, closed, hours ≤24 (owner 09.11), cap 50/300 or none", () => {
  assert.equal(canMakeSpot(SPOT_FORM_START), false, "an empty name makes a spot");
  assert.equal(canMakeSpot({ ...SPOT_FORM_START, name: "x".repeat(61) }), false, "61 letters make a spot");
  assert.equal(canMakeSpot({ ...SPOT_FORM_START, name: "👍🏽".repeat(60) }), true, "60 graphemes refused");
  assert.deepEqual(spotBody({ ...SPOT_FORM_START, name: "  Warehouse  " }), { name: "Warehouse", closed: true, hours: 2, cap: 300 });
  assert.deepEqual(spotBody({ name: "W", closed: false, kind: "paper", term: "h24", cap: "c50" }), { name: "W", closed: false, hours: 24, cap: 50 });
  assert.equal("cap" in spotBody({ ...SPOT_FORM_START, name: "W", cap: "none" }), false, "no limit sends a cap");
});

test("71: every spot_new text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "lead", "name", "name_hint", "closed", "closed_note", "kind", "kind_live", "kind_paper", "kind_note", "term", "term_h2", "term_h6", "term_h12", "term_h24", "cap", "cap_none", "make"]) {
    assert.equal(i.split(`"app.spot_new.${k}":`).length - 1, 2, `i18n.ts: app.spot_new.${k} is not in both languages`);
  }
});

test("71 → 72: the shell makes the spot through the signed client and opens its poster with the node's paper code", () => {
  const app = read("../shell/App.tsx");
  const router = read("../router.ts");
  assert.match(app, /case "spot-new": return seated \? <SpotNew [^]*?seated\.client\.createSpot\(body\)/, "App.tsx: «Make the code» does not reach POST /spots");
  assert.match(app, /code: made\.body\.paper_code/, "App.tsx: the poster does not get the node's paper code");
  assert.match(app, /case "spot-poster": return seated \? <SpotPoster client=\{seated\.client\} code=\{screen\.code\}/, "App.tsx: the poster screen draws nothing, or has no client for the spot beside it at 1440");
  assert.match(router, /"spot-new": "\/spots\/new"/, "router.ts: no /spots/new");
  assert.match(router, /if \(p === ROUTES\["spot-new"\]\) return \{ at: "spot-new" \}/, "router.ts: /spots/new does not open the form");
});

test("71: a refused spot says so on the button, in both languages", () => {
  const f = read("./SpotNew.tsx");
  assert.match(f, /create\(spotBody\(f\), f\.kind\)\.catch\(\(e\) => \{ if \(e instanceof OfferRefused\) setOffer\(e\.key\); else setFailed\(true\); \}\)/, "SpotNew.tsx: a refused POST /spots is silent");
  assert.match(f, /failed \? say\("app\.spot_new\.failed"\)/, "SpotNew.tsx: the refusal is not shown");
  assert.equal(read("../i18n.ts").split('"app.spot_new.failed":').length - 1, 2, "i18n.ts: app.spot_new.failed is not in both languages");
});
