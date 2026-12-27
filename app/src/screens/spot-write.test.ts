// A phrase into a spot (T-094): the rules of spot-logic.ts run as they are; SpotWrite.tsx and SpotFeed.tsx are read as source,
// as the neighbouring tests do (node does not load .tsx).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SPOTS } from "../i18n/rw-spots.ts";
import { canSaySpot, inTime, SpotDrafts, type SpotEnd, spotLine, spotSaid } from "./spot-logic.ts";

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

const held = () => { let end: (e: SpotEnd) => void = () => {}; const p = new Promise<SpotEnd>((r) => { end = r; }); return { p, end }; };
const sentLine: SpotEnd = { state: "sent", line };

test("T-095: one send at a time; the words under way are not changed", async () => {
  const d = new SpotDrafts(), h = held(), asked: string[] = [];
  d.type("s1", " hello ");
  const post = (t: string) => { asked.push(t); return h.p; };
  const first = d.send("s1", post);
  void d.send("s1", post);
  d.type("s1", "other");
  assert.deepEqual(asked, ["hello"], "a second press sends a second request");
  assert.deepEqual(d.of("s1"), { text: " hello ", busy: true, refused: null });
  h.end(sentLine); await first;
  assert.deepEqual(d.of("s1"), { text: "", busy: false, refused: null }, "a sent phrase stays in the field");
});

test("T-095: a refusal with nobody on the screen keeps the words and the reason for the one who comes back; an edit takes the reason away", async () => {
  const d = new SpotDrafts(), h = held();
  let drawn = 0;
  const away = d.watch(() => { drawn++; });
  d.type("s1", "hello"); assert.equal(drawn, 1);
  const going = d.send("s1", () => h.p);
  away();
  h.end({ state: "refused", why: "not taken", words: false }); await going;
  assert.equal(drawn, 2, "a screen already left is still drawn");
  assert.deepEqual(d.of("s1"), { text: "hello", busy: false, refused: { why: "not taken", words: false } });
  assert.deepEqual(d.of("s2").text, "", "the words of one spot stand in another");
  d.type("s1", "hello!"); assert.equal(d.of("s1").refused, null);
  await d.send("s1", async () => sentLine); assert.equal(d.of("s1").text, "", "after one refusal nothing goes again");
});

test("T-095: the end of a send reaches the screen of that spot alone, and only while it is there", async () => {
  const d = new SpotDrafts(), heard: string[] = [];
  const off = d.onEnd("s1", (e) => heard.push(`s1 ${e.state}`)); d.onEnd("s2", (e) => heard.push(`s2 ${e.state}`));
  await d.send("s1", async () => sentLine); await d.send("s1", async () => ({ state: "refused", why: "x", words: true })); await d.send("s1", async () => ({ state: "gone", why: "over" }));
  off(); await d.send("s1", async () => sentLine);
  assert.deepEqual(heard, ["s1 sent", "s1 gone"]);
});

test("T-095: a refusal is met outside the spot until its words change, go or are put away; a spot over with nobody there is one too", async () => {
  const d = new SpotDrafts(), no: SpotEnd = { state: "refused", why: "not taken", words: false };
  d.type("s1", "hello"); assert.equal(d.unsent(), null);
  await d.send("s1", async () => no); assert.deepEqual(d.unsent(), { id: "s1", why: "not taken" });
  assert.equal(d.unsent(), d.unsent(), "a new object each time is an endless redraw");
  d.type("s2", "other"); assert.equal(d.unsent()?.id, "s1", "another spot's words take the refusal away");
  d.type("s1", "hello!"); assert.equal(d.unsent(), null);
  await d.send("s1", async () => no); d.putAway(); assert.equal(d.unsent(), null);
  assert.deepEqual(d.of("s1"), { text: "hello!", busy: false, refused: { why: "not taken", words: false } }, "putting the notice away loses the words");
  await d.send("s1", async () => sentLine); assert.equal(d.unsent(), null);
  d.type("s1", "late"); await d.send("s1", async () => ({ state: "gone", why: "over" }));
  assert.deepEqual([d.unsent(), d.of("s1").text], [{ id: "s1", why: "over" }, "late"], "the spot was over and nobody was told");
  d.drop("s1"); assert.deepEqual([d.unsent(), d.of("s1").text], [null, ""], "a spot that is over keeps its notice");
  await d.send("s2", async () => no); d.type("s3", "third"); await d.send("s3", async () => no); assert.equal(d.unsent()?.id, "s3");
  d.type("s3", "third!"); assert.equal(d.unsent()?.id, "s2", "a second refusal hides the first for good");
  let answer: (end: SpotEnd) => void = () => {};
  const late = d.send("s2", () => new Promise<SpotEnd>((done) => { answer = done; }));
  d.drop("s2"); answer(no); await late; assert.deepEqual([d.unsent(), d.of("s2").text], [null, ""], "a late refusal brings the notice of a spot that is over back");
  assert.match(read("./rw-spots.css"), /body:has\(\[aria-modal="true"\]\) \.rw-toast:has\(> \.rw-spots-away\) \{ display: none; \}/, "rw-spots.css: the notice lies over an open sheet");
});

test("T-095: an answer that never comes is an error; one that comes is itself", async () => {
  await assert.rejects(inTime(new Promise(() => {}), 10), /in time/);
  assert.equal(await inTime(Promise.resolve(7), 10), 7);
  assert.match(read("./SpotWrite.tsx"), /await inTime\(client\.saySpot\(id, words\)\)/, "SpotWrite.tsx: a request that hangs holds the field for good");
});

test("T-095: the shell shows the refusal on the four sections, with the way back", () => {
  const app = read("../shell/App.tsx");
  assert.match(app, /\{seated && SECTIONS\.has\(screen\.at\) && <SpotUnsent drafts=\{spotDrafts\} onOpen=\{\(id\) => gate\(\{ at: "spot", id \}\)\} \/>\}/);
  assert.match(app, /const SECTIONS: [^=]*= new Set<[^(]*>\(\["feed", "tables", "inbox", "me"\]\);/, "App.tsx: the notice stands over a screen with a field of its own");
  for (const [lang, words] of Object.entries(SPOTS)) assert.ok(words["rw.spots.to_spot"]?.trim(), `${lang} has no rw.spots.to_spot`);
});

test("the sheet: a refusal or a throw says why, refused words do not go as they are, a 404 leaves the spot", () => {
  const f = read("./SpotWrite.tsx");
  assert.match(f, /const can = canSaySpot\(text, limit\) && !refused\?\.words;/, "SpotWrite.tsx: refused words go again");
  assert.match(f, /onClick=\{\(\) => \{ if \(can\) void drafts\.send\(id, post\); \}\}/, "SpotWrite.tsx: a phrase goes past the seat's drafts");
  assert.match(f, /onChange=\{\(v\) => drafts\.type\(id, spotLine\(v\)\)\}/, "SpotWrite.tsx: a break stays in the field");
  assert.match(f, /if \(end\.state === "gone"\) return onGone\(\); onSent\(end\.line\); onClose\(\);/, "SpotWrite.tsx: a 404 does not leave the spot, or a sent phrase does not reach the feed");
  assert.match(f, /catch \(e\) \{ return \{ state: "refused", why: failedLine\(e\), words: false \}; \}/, "SpotWrite.tsx: a throw says nothing");
  assert.match(f, /role="alert" data-testid="spot-refused"/, "SpotWrite.tsx: the reason is not an alert");
  assert.match(f, /if \(!open\) return refused && <p [^\n]*role="alert" data-testid="spot-unsent">/, "SpotWrite.tsx: with the sheet closed a refusal is not seen");
});

test("T-095: the drafts go with the seat and reach no storage; «back» from a spot does not reload the page", () => {
  const app = read("../shell/App.tsx");
  assert.match(app, /spotDrafts = useMemo\(\(\) => new SpotDrafts\(\), \[seated\?\.client\]\)/, "App.tsx: another person finds the words");
  assert.match(app, /case "spot": return seated \? <SpotFeed [^\n]*drafts=\{spotDrafts\} onBack=\{toFeed\}/, "App.tsx: «back» reloads the page and cuts a send, or the drafts are not given");
  for (const f of ["./spot-logic.ts", "./SpotWrite.tsx", "./SpotFeed.tsx"]) assert.doesNotMatch(read(f), /indexedDB|localStorage|sessionStorage/, f);
});

test("«write» stands under a loaded spot, closed or not; the sheet keeps its text while the spot is on screen", () => {
  const f = read("./SpotFeed.tsx");
  const button = f.split("\n").find((l) => l.includes('data-testid="spot-write"')) ?? "";
  assert.match(button.trim(), /^\{state === "ready" && <Foot col><Button icon="write" onClick=\{\(\) => setWriting\(true\)\}/, "SpotFeed.tsx: «write» is not tied to a loaded spot alone");
  assert.doesNotMatch(button, /closed/, "SpotFeed.tsx: a spot open by its code only has no «write»");
  assert.match(f, /\n\s*<SpotWrite [^\n]*open=\{writing\}[^\n]*onGone=\{over\}/, "SpotFeed.tsx: the sheet is mounted only while open, or a 404 goes nowhere");
  assert.match(f, /const over = \(\) => \{ drafts\.drop\(id\); onGone\(\); \};/, "SpotFeed.tsx: the notice stays over a spot that is over");
  assert.match(f, /m\.status === 404\) return over\(\);/, "SpotFeed.tsx: a spot found over on the way back keeps its notice");
});

test("a sent phrase goes first and is counted once; a spot with no count gets none", () => {
  const f = read("./SpotFeed.tsx");
  assert.match(f, /setItems\(\(was\) => \[line, \.\.\.was\.filter\(\(x\) => x\.id !== line\.id\)\]\);/, "SpotFeed.tsx: the sent phrase is not first");
  assert.match(f, /setSpot\(\(was\) => was\?\.phrases === undefined \? was : \{ \.\.\.was, phrases: was\.phrases \+ 1 \}\);/, "SpotFeed.tsx: the organiser's count does not grow by one");
  assert.equal(f.split("phrases + 1").length - 1, 1, "SpotFeed.tsx: a phrase is counted twice");
});
