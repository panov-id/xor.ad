// newdesign4 67 `lost-seen`: the mark the node takes (relay/node/src/routes/lost.ts readMark), 66 opens 67, the archive's screen at three widths.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SEEN_WHEN, seenMarkOf } from "./lost-logic.ts";

test("67: where is trimmed words of 1..140 characters, when one of the node's four steps", () => {
  assert.deepEqual(SEEN_WHEN, ["now", "15m", "1h", "earlier"]);
  assert.deepEqual(seenMarkOf("  under the\n blue car ", "15m"), { where: "under the blue car", when: "15m" });
  assert.equal(seenMarkOf("   ", "now"), null, "an empty where would be refused by the node");
  assert.equal(seenMarkOf("я".repeat(141), "now"), null, "141 characters would be refused by the node");
  assert.deepEqual(seenMarkOf("я".repeat(140), "1h")?.where.length, 140);
});

test("67: «I saw him here» on 66 opens 67, a sent mark reads the marks again", () => {
  const o = readFileSync(new URL("./LostOpen.tsx", import.meta.url), "utf8");
  assert.match(o, /onSeen=\{\(\) => setSeeing\(true\)\}/, "LostOpen.tsx: «I saw him here» does not open 67");
  assert.match(o, /if \(seeing\) return <LostSeen /, "LostOpen.tsx: 67 is not drawn");
  assert.match(o, /\[client, card\.id, round\]/, "LostOpen.tsx: the marks are not read again after a mark");
  const s = readFileSync(new URL("./LostSeen.tsx", import.meta.url), "utf8");
  assert.match(s, /void submit\(mark\)\.then/, "LostSeen.tsx: the mark is not sent");
  assert.match(o, /<LostSeen submit=\{\(m\) => client\.seen\(card\.id, m\)\}/, "LostOpen.tsx: 67 does not send a signed mark to the node");
});

test("67: the archive's screen by width, its sample words gone, the four steps and the where field", () => {
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-seen${w}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["seen-hint", "map-in", "map-out", "when-now", "when-15m", "when-1h", "when-earlier", "seen-where", "seen-note", "send"]) assert.match(gen, new RegExp(`data-testid="${id}"`), `lost-seen${w}: no ${id}`);
    assert.match(gen, /\{p\.map\}/, `lost-seen${w}: the map's place is not the app's`);
    assert.doesNotMatch(gen.split("\n").slice(1).join("\n"), /Seen him\?|Move the map|blue car|15 min ago|Your name stays hidden|>Send</, `lost-seen${w}: the archive's sample words are written in`);
  }
});

test("67: the node's answers to a mark and a complaint, as relay/node/src/routes/lost.ts gives them", async () => {
  const { seenOutcome, complaintTaken } = await import("./lost-logic.ts");
  const refusal = (message: string) => ({ error: { code: "refused", message } }); // lib/identity_guard.ts refuse
  assert.deepEqual(seenOutcome(200, { id: "m", when: "15m" }), { ok: true });
  assert.deepEqual(seenOutcome(422, refusal("a phone number is not a place")), { ok: false, key: "app.lost.seen_refused", reason: "a phone number is not a place" });
  assert.deepEqual(seenOutcome(409, refusal("3 marks on one notice at most")), { ok: false, key: "app.lost.seen_limit" });
  assert.deepEqual(seenOutcome(429, refusal("too many marks this hour")), { ok: false, key: "app.lost.seen_too_many" });
  for (const s of [400, 404, 503]) assert.deepEqual(seenOutcome(s, refusal("x")), { ok: false, key: "app.lost.seen_failed" }, `status ${s}`);
  assert.deepEqual(seenOutcome(422, null), { ok: false, key: "app.lost.seen_failed" }, "a 422 with no reason says the plain failure");
  assert.equal(complaintTaken(202), true, "the node takes a complaint with 202");
  assert.equal(complaintTaken(404), false);
});

test("66: the author sees neither «…» (a complaint) nor «I saw him here»; a complaint needs a second tap", () => {
  const o = readFileSync(new URL("./LostOpen.tsx", import.meta.url), "utf8");
  assert.match(o, /if \(mine\) \{ void client\.found\(card\.id\)[^\n]*return; \} void client\.complainLost/, "LostOpen.tsx: the author's «…» is not «found», or a complaint follows it");
  assert.match(o, /canSee=\{!mine\}/, "LostOpen.tsx: the author is offered «I saw him here»");
  assert.match(o, /if \(!asked\) \{ setAsked\(true\)/, "LostOpen.tsx: one tap on «…» files a complaint");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-open${w}.gen.tsx`, import.meta.url), "utf8");
    assert.match(gen, /\{p\.canComplain && \(<span role="button"[^>]*data-testid="lost-menu"/, `lost-open${w}: «…» is not behind canComplain`);
    assert.match(gen, /\{p\.canSee && \(<span role="button"[^>]*data-testid="lost-seen-here"/, `lost-open${w}: «I saw him here» is not behind canSee`);
  }
});
