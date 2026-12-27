// A phrase into a spot (T-094): the rules of spot-logic.ts run as they are; SpotWrite.tsx and SpotFeed.tsx are read as source,
// as the neighbouring tests do (node does not load .tsx).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SPOTS } from "../i18n/rw-spots.ts";
import { canSaySpot, spotLine, spotSaid } from "./spot-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const line = { id: "m1", text: "games at 19:00", created_at: 1798000000, mine: true };
const refused = (key: string, words: boolean) => ({ state: "refused", key, words });
const answers: [string, number, unknown, unknown][] = [
  ["200", 200, { ...line, spot_id: "s1" }, { state: "sent", line }],
  ["200 with no id", 200, { text: line.text, created_at: line.created_at }, refused("rw.spots.send_failed", false)],
  ["400", 400, { error: { code: "invalid_body" } }, refused("rw.spots.bad_text", true)],
  ["404", 404, null, { state: "gone" }],
  ["422", 422, { error: { code: "refused" } }, refused("rw.spots.not_taken", false)],
  ["422 with an offer", 422, { error: { code: "refused", offer: true } }, refused("rw.spots.no_links", true)],
  ["429", 429, { error: { code: "rate_limited" } }, refused("rw.spots.too_often", false)],
  ["500", 500, null, refused("rw.spots.send_failed", false)],
];

test("a spot's field is one line", () => {
  assert.equal(spotLine("a\nb"), "a b");
  assert.equal(spotLine("a\r\nb"), "a b");
  assert.equal(spotLine("a b"), "a b");
});

test("a phrase goes with a letter and within the limit, in code points", () => {
  assert.equal(canSaySpot("", 5), false);
  assert.equal(canSaySpot("   ", 5), false);
  assert.equal(canSaySpot("abcde", 5), true);
  assert.equal(canSaySpot("abcdef", 5), false);
  assert.equal(canSaySpot("😀😀😀😀😀", 5), true);
  assert.equal(canSaySpot("😀😀😀😀😀😀", 5), false);
});

test("each answer of the node: what it means, its words, whether the text itself is refused", () => {
  for (const [name, status, body, want] of answers) assert.deepEqual(spotSaid(status, body), want, name);
});

test("every word of a refusal is in all 17 languages", () => {
  assert.equal(Object.keys(SPOTS).length, 17);
  for (const [, status, body] of answers) {
    const said = spotSaid(status, body);
    if (said.state !== "refused") continue;
    for (const [lang, words] of Object.entries(SPOTS)) assert.ok(words[said.key]?.trim(), `${lang} has no ${said.key}`);
  }
});

test("one send at a time, and refused words are not sent again as they are", () => {
  const f = read("./SpotWrite.tsx");
  assert.match(f, /const can = canSaySpot\(text, limit\) && !refused\?\.words;/, "SpotWrite.tsx: refused words go again");
  assert.match(f, /if \(going\.current \|\| !can\) return;\s*going\.current = true;[\s\S]*?await client\.saySpot\(id, /, "SpotWrite.tsx: a second press sends a second request");
  assert.match(f, /finally \{\s*going\.current = false;/, "SpotWrite.tsx: after one send nothing goes again");
  assert.match(f, /onChange=\{\(v\) => \{ setText\(spotLine\(v\)\); setRefused\(null\); \}\}/, "SpotWrite.tsx: a break stays in the field, or an edit leaves the reason");
});

test("a 404 leaves the spot; a refusal or a throw keeps the text and says why; only a sent phrase goes on", () => {
  const f = read("./SpotWrite.tsx");
  assert.match(f, /if \(!here\.current\) return;\s*const said = spotSaid\(r\.status, r\.body\);/, "SpotWrite.tsx: a screen already left is still changed");
  assert.match(f, /if \(said\.state === "gone"\) onGone\(\);/, "SpotWrite.tsx: a 404 does not leave the spot");
  assert.match(f, /else if \(said\.state === "refused"\) setRefused\(\{ why: say\(said\.key\), words: said\.words \}\);\n\s*else \{ setText\(""\); onSent\(said\.line\); onClose\(\); \}/, "SpotWrite.tsx: a refusal clears or closes, or a sent phrase does not reach the feed");
  assert.equal(f.split('setText("")').length - 1, 1, "SpotWrite.tsx: the text is cleared besides a sent phrase");
  assert.equal(f.split("onSent(").length - 1, 1, "SpotWrite.tsx: the feed gets a phrase that was not sent");
  assert.match(f, /catch \(e\) \{\s*if \(here\.current\) setRefused\(\{ why: failedLine\(e\), words: false \}\);\s*\}/, "SpotWrite.tsx: a throw says nothing or does more than say");
  assert.match(f, /role="alert" data-testid="spot-refused"/, "SpotWrite.tsx: the reason is not an alert");
});

test("«write» stands under a loaded spot, closed or not; the sheet keeps its text while the spot is on screen", () => {
  const f = read("./SpotFeed.tsx");
  const button = f.split("\n").find((l) => l.includes('data-testid="spot-write"')) ?? "";
  assert.match(button.trim(), /^\{state === "ready" && <Foot col><Button icon="write" onClick=\{\(\) => setWriting\(true\)\}/, "SpotFeed.tsx: «write» is not tied to a loaded spot alone");
  assert.doesNotMatch(button, /closed/, "SpotFeed.tsx: a spot open by its code only has no «write»");
  assert.match(f, /\n\s*<SpotWrite [^\n]*open=\{writing\}[^\n]*onGone=\{onGone\}/, "SpotFeed.tsx: the sheet is mounted only while open, or a 404 goes nowhere");
});

test("a sent phrase goes first and is counted once; a spot with no count gets none", () => {
  const f = read("./SpotFeed.tsx");
  assert.match(f, /setItems\(\(was\) => \[line, \.\.\.was\.filter\(\(x\) => x\.id !== line\.id\)\]\);/, "SpotFeed.tsx: the sent phrase is not first");
  assert.match(f, /setSpot\(\(was\) => was\?\.phrases === undefined \? was : \{ \.\.\.was, phrases: was\.phrases \+ 1 \}\);/, "SpotFeed.tsx: the organiser's count does not grow by one");
  assert.equal(f.split("phrases + 1").length - 1, 1, "SpotFeed.tsx: a phrase is counted twice");
});
