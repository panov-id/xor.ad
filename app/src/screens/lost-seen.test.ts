// newdesign4 67 `lost-seen`: the mark the node takes (relay/node/src/routes/lost.ts readMark), 66 opens 67, the redesign's screen (T-090.8).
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
  assert.match(o, /onClick=\{\(\) => setSeeing\(true\)\} data-testid="lost-seen-here"/,"LostOpen.tsx: «I saw him here» does not open 67");
  assert.match(o, /if \(seeing\) return <LostSeen /, "LostOpen.tsx: 67 is not drawn");
  assert.match(o, /\[client, card\.id, round\]/, "LostOpen.tsx: the marks are not read again after a mark");
  const s = readFileSync(new URL("./LostSeen.tsx", import.meta.url), "utf8");
  assert.match(s, /void submit\(mark\)\.then/, "LostSeen.tsx: the mark is not sent");
  assert.match(o, /<LostSeen submit=\{\(m\) => client\.seen\(card\.id, m\)\}/, "LostOpen.tsx: 67 does not send a signed mark to the node");
});

test("67: the redesign's screen, the four steps and the where field; no menu for one with no seat", () => {
  const s = readFileSync(new URL("./LostSeen.tsx", import.meta.url), "utf8");
  assert.match(s, /<RwScreen name="lost-seen" [^\n]*alone \? \{\} : \{ tab: "feed" as const, sub: true \}/, "LostSeen.tsx: not the redesign's screen, or its menu does not ask for a seat");
  assert.match(readFileSync(new URL("./LostScan.tsx", import.meta.url), "utf8"), /<LostSeen alone submit=/, "LostScan.tsx: the anonymous mark has the menu of a seat");
  assert.doesNotMatch(s, /nd4\/|\.gen"/, "LostSeen.tsx: the archive's drawing is back");
  for (const id of ["seen-hint", "map-in", "map-out", "seen-where", "seen-note", "send"]) assert.ok(s.includes(`data-testid="${id}"`), `LostSeen.tsx: no ${id}`);
  assert.match(s, /SEEN_WHEN\.map\([^\n]*testid: `when-\$\{w\}`[^\n]*onPick=\{setWhen\}/, "LostSeen.tsx: no four steps, or a press sets nothing");
  assert.match(s, /maxLength=\{WHERE_MAX\} data-testid="seen-where"/, "LostSeen.tsx: the words may be longer than the node takes");
  assert.match(s, /off=\{!mark\} onClick=\{send\} data-testid="send"/, "LostSeen.tsx: an empty mark can be sent");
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
  const foot = o.slice(o.indexOf("{mine ? (")), [author, neighbour] = foot.split(") : (");
  assert.ok(o.includes("{mine ? (") && neighbour, "LostOpen.tsx: the author and a neighbour have the same buttons");
  assert.ok(neighbour.includes('data-testid="lost-seen-here"') && o.split('data-testid="lost-seen-here"').length === 2 && !author.includes("lost-seen-here"), "LostOpen.tsx: the author is offered «I saw him here»");
  assert.match(author, /onClick=\{menu\} data-testid="lost-found-mark"/, "LostOpen.tsx: the author's button does not ask as «…» does");
  assert.match(o, /onClick=\{menu\} data-testid="lost-menu"/, "LostOpen.tsx: «…» does nothing");
  assert.match(o, /if \(!asked\) \{ setAsked\(true\)/, "LostOpen.tsx: one tap on «…» files a complaint");
});

// T-045.3: the mark carries a hand-set point and an optional where (relay/node/src/routes/lost.ts readMark: where or point, or both)
test("67: a mark with a point and no where is sendable; a point and a where are both kept; neither is refused", () => {
  const p = { lat: 34.7071, lon: 33.0226 };
  assert.deepEqual(seenMarkOf("", "now", p), { point: p, when: "now" });
  assert.deepEqual(seenMarkOf("  by the kiosk ", "1h", p), { where: "by the kiosk", point: p, when: "1h" });
  assert.equal(seenMarkOf("", "now"), null, "neither where nor a point: the node says 400");
  assert.equal(seenMarkOf("я".repeat(141), "now", p), null, "a too long where is refused even with a point");
  assert.equal(seenMarkOf("", "now", { lat: 91, lon: 0 }), null, "a latitude out of range is refused before the node does");
});

test("67: the point goes to the node in the body, where left out; the owner's view takes the point, a neighbour's has none", async () => {
  const { markAnonymously, seenMarksOf } = await import("./lost-logic.ts");
  const calls: { url: string; init?: RequestInit }[] = [];
  const f = (async (url: string, init?: RequestInit) => { calls.push({ url, init }); return new Response(JSON.stringify({ id: "m" }), { status: 200 }); }) as unknown as typeof fetch;
  const pt = { lat: 34.7071, lon: 33.0226 };
  await markAnonymously("http://n", "abc", { point: pt, when: "15m" }, f);
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { point: pt, when: "15m" });
  const c = readFileSync(new URL("../../../depth/core/client.ts", import.meta.url), "utf8");
  assert.match(c, /seen\(id: string, mark: \{ where\?: string; point\?: \{ lat: number; lon: number \}; when:/, "client.seen does not take a point and an optional where");
  const mine = seenMarksOf({ mine: true, items: [{ id: "a", where: null, point: pt, when: "15m", created_at: 1, dim: false }, { id: "b", where: "kiosk", point: null, when: "now", created_at: 2, dim: false }, { id: "c", point: { lat: "x", lon: 1 }, when: "now", created_at: 3, dim: false }] });
  assert.deepEqual(mine.marks.map((m) => m.point ?? null), [pt, null], "a mark with a broken point is dropped");
  assert.deepEqual(mine.marks.map((m) => m.where ?? null), [null, "kiosk"]);
  assert.equal(seenMarksOf({ mine: false, items: [{ id: "d", when: "now", created_at: 4, dim: true }] }).marks[0].point, undefined);
});

// T-045.4
test("67: a tap on the map is the point under the finger: fromView undoes toView", async () => {
  const { toView, fromView } = await import("./me/place-map.ts");
  const c = { lat: 34.7, lon: 33.0 }, s = 0.2;
  const [x, y] = toView({ lat: 34.703, lon: 33.004 }, c, s, 358, 440);
  const back = fromView(x, y, c, s, 358, 440);
  assert.ok(Math.abs(back.lat - 34.703) < 1e-9 && Math.abs(back.lon - 33.004) < 1e-9, JSON.stringify(back));
});

test("67: the map replaces seen-no-map, a tap sets the point, the owner alone sees the spot (ru and en)", () => {
  const s = readFileSync(new URL("./LostSeen.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(s, /seen-no-map/, "LostSeen.tsx: the no-map plate is still there");
  assert.match(s, /<PlaceMap /, "LostSeen.tsx: no map");
  assert.match(s, /onTap=\{/, "LostSeen.tsx: a tap sets nothing");
  assert.match(s, /seenMarkOf\(where, when, point\)/, "LostSeen.tsx: the point is not in the mark");
  const m = readFileSync(new URL("./me/Place.tsx", import.meta.url), "utf8");
  assert.match(m, /export function PlaceMap/, "Place.tsx: PlaceMap is not shared");
  assert.match(m, /data-testid=\{testid \?\? "place-map"\}/, "Place.tsx: the map has no testid prop (seen-map)");
  assert.match(s, /testid="seen-map"/, "LostSeen.tsx: the map is not seen-map");
  const i = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.match(i, /"app\.lost\.seen_note": "Место видит только хозяин объявления/, "ru: the note");
  assert.match(i, /"app\.lost\.seen_note": "Only the owner of the notice sees the spot/, "en: the note");
});

// T-045.5
test("66: the owner's marks with a point are dots on the notice's map, a neighbour has none", () => {
  const o = readFileSync(new URL("./LostOpen.tsx", import.meta.url), "utf8");
  assert.match(o, /<PlaceMap /, "LostOpen.tsx: no map for the dots");
  assert.match(o, /dots=\{mine \? /, "LostOpen.tsx: the dots are not behind mine");
  const m = readFileSync(new URL("./me/Place.tsx", import.meta.url), "utf8");
  assert.match(m, /data-testid="seen-dot"/, "Place.tsx: no seen-dot");
});
