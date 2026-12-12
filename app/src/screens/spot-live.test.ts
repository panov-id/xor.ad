// newdesign4 73 spot-live: the door code at 3 widths from the archive, its sample words and sample QR gone; the countdown and ring;
// a new code fetched when the old one ends, nothing while paused; 77 opens it; its address reopens it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("73: the archive's screen at 3 widths, sample words and the sample QR gone, every slot filled by SpotLive", () => {
  for (const [f, src] of [["spot-live", "phone"], ["spot-live-tablet", "tablet"], ["spot-live-laptop", "laptop"]]) {
    const g = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(g, new RegExp(`^// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-${src}\\.html screen 73`), `${f}: not taken from the archive`);
    assert.doesNotMatch(g, /Door code|Warehouse|0:36|46 of 300|>Pause<|Full screen/, `${f}: the archive's words are written in`);
    assert.doesNotMatch(g, /fill="#2a2926"\s*\/>\s*<rect/, `${f}: the archive's sample QR is still drawn`);
    for (const id of ["spot-live-back", "spot-live-name", "spot-live-qr", "spot-live-left", "spot-live-counts", "spot-live-pause", "spot-live-full"])
      assert.ok(g.includes(`data-testid="${id}"`), `${f}: no ${id}`);
    assert.ok(g.includes("strokeDashoffset={p.ring}"), `${f}: the ring does not follow the code's time`);
  }
  const f = read("./SpotLive.tsx");
  assert.ok(f.includes("client.liveSpotCode(id)"), "SpotLive.tsx: the live code is not asked of the node");
  assert.ok(f.includes("posterLink(location.origin, code.code)"), "SpotLive.tsx: the QR does not lead to /s/<code>");
  assert.match(f, /if \(paused \|\| \(code && code\.expires_at > now\)\) return;/, "SpotLive.tsx: codes are fetched while paused or before the old one ends");
});

test("73: the countdown and the ring", () => {
  const f = read("./SpotLive.tsx");
  assert.match(f, /export const RING = 75\.4;/, "SpotLive.tsx: the ring is not the archive's");
  assert.match(f, /ring: RING \* \(1 - Math\.min\(1, s \/ window\)\)/, "SpotLive.tsx: the ring does not empty as the code ends");
  assert.match(f, /`\$\{Math\.floor\(s \/ 60\)\}:\$\{String\(s % 60\)\.padStart\(2, "0"\)\}`/, "SpotLive.tsx: the time left is not m:ss");
});

test("73: every spot_live text exists in RU and EN, 77 opens it, its address reopens it", async () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "left", "counts", "pause", "resume", "paused", "failed", "full"])
    assert.equal(i.split(`"app.spot_live.${k}":`).length - 1, 2, `i18n.ts: app.spot_live.${k} is not in both languages`);
  assert.match(read("../shell/App.tsx"), /onDoor=\{\(\) => gate\(\{ at: "spot-live", id: screen\.id \}\)\}/, "App.tsx: 77 does not open 73");
  const { pathOf, seatScreen } = await import("../router.ts");
  assert.equal(pathOf({ at: "spot-live", id: "x/1" }), "/spots/live/x%2F1");
  assert.deepEqual(seatScreen("/spots/live/x%2F1"), { at: "spot-live", id: "x/1" }, "router.ts: /spots/live/<id> does not reopen 73");
});

test("73: an answer without a code or a finite end is a failure, not NaN:NaN (T-006.11)", async () => {
  const { liveCodeOk } = await import("./spot-logic.ts");
  assert.match(read("./SpotLive.tsx"), /r\.status !== 200 \|\| !liveCodeOk\(r\.body\)/, "SpotLive.tsx: the answer is not checked before it is drawn");
  assert.equal(liveCodeOk({ code: "ABCD12", expires_at: 1_800_000_000 }), true);
  for (const bad of [null, {}, { code: "ABCD12" }, { code: "ABCD12", expires_at: "soon" }, { code: "", expires_at: 1 }, { expires_at: 1 }, { code: "A", expires_at: NaN }])
    assert.equal(liveCodeOk(bad), false, `liveCodeOk(${JSON.stringify(bad)}) passed`);
});
