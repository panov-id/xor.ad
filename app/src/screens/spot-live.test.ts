// newdesign4 73 spot-live: the door code in the redesign (T-090.9); the countdown and ring;
// a new code fetched when the old one ends, nothing while paused; 77 opens it; its address reopens it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("73: the redesign's screen, its four states, the code dark on white whatever the theme", () => {
  const f = read("./SpotLive.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotLive.tsx: the archive's drawing is back");
  assert.match(f, /<RwScreen name="spot-live"[^>]* data-state=\{state\} tab="feed" sub/, "SpotLive.tsx: not the redesign's screen, or it says no state");
  assert.match(f, /const state = paused \? "paused" : failed \? "failed" : code \? "ready" : "loading";/, "SpotLive.tsx: a state is not told apart");
  for (const id of ["spot-live-back", "spot-live-name", "spot-live-qr", "spot-live-left", "spot-live-counts", "spot-live-pause", "spot-live-full"])
    assert.ok(f.includes(`estid="${id}"`), `SpotLive.tsx: no ${id}`);
  assert.ok(f.includes("strokeDashoffset={t.ring}"), "SpotLive.tsx: the ring does not follow the code's time");
  assert.match(f, /state === "ready" \? <QrCode size=\{qr\.size\} d=\{qr\.d\}/, "SpotLive.tsx: a hidden or a missing code is drawn");
  assert.match(f, /setInterval\(\(\) => setTries\(\(n\) => n \+ 1\), RETRY_MS\)/, "SpotLive.tsx: «trying again» tries nothing");
  assert.match(f, /\}, \[client, id, paused, tries, code === null \|\| code\.expires_at <= now\]\);/, "SpotLive.tsx: a new try does not ask for the code");
  assert.match(f, /requestFullscreen\?\.\(\)/, "SpotLive.tsx: «Full screen» does nothing");
  const css = read("./rw-spots.css");
  assert.match(css, /\.rw-spots-code \{[^}]*background: var\(--rw-paper\); color: var\(--rw-paper-ink\)/, "rw-spots.css: the code's field is not white");
  assert.match(css, /\.rw-spots-qr \{[^}]*color: var\(--rw-paper-ink\)/, "rw-spots.css: the modules turn light at night");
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
