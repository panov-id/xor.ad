// newdesign4 65 `lost-compose`: the rows joined into one text, «who» required, the archive's screen at three widths, kind "lost" sent.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { canPostLost, lostText } from "./lost-logic.ts";

test("65: the three rows are one text; empty rows left out", () => {
  assert.equal(lostText({ who: "Grey cat, Mitsos", signs: "Shy, white paw", seen: "Molos, near the kiosk" }, "Last seen"), "Grey cat, Mitsos. Shy, white paw. Last seen: Molos, near the kiosk");
  assert.equal(lostText({ who: "Dog Rex!", signs: " ", seen: "" }, "Last seen"), "Dog Rex!");
});

test("65: no notice without who, none over the limit", () => {
  assert.equal(canPostLost({ who: "", signs: "white paw", seen: "Molos" }, "Last seen", 128), false);
  assert.equal(canPostLost({ who: "cat", signs: "", seen: "" }, "Last seen", 128), true);
  assert.equal(canPostLost({ who: "c".repeat(129), signs: "", seen: "" }, "Last seen", 128), false);
});

test("65: the composer draws the archive's screen and sends kind lost", () => {
  const c = readFileSync(new URL("./Composer.tsx", import.meta.url), "utf8");
  assert.match(c, /LostComposeScreenLaptop : wide === "tablet" \? LostComposeScreenTablet : LostComposeScreen/, "Composer.tsx: 65 is not drawn by width");
  assert.match(c, /"lost" as const/, "Composer.tsx: the notice does not go as kind lost");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-compose${w}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["lost-who", "lost-signs", "lost-seen", "lost-kind-phrase", "send", "lost-note"]) assert.match(gen, new RegExp(`data-testid="${id}"`), `lost-compose${w}: no ${id}`);
    assert.doesNotMatch(gen, /Mitsos|white paw|Lost a pet|Lives 3 days|>Found</, `lost-compose${w}: the archive's sample words are written in`);
  }
});

test("65 «Found» (owner 12.11.2026): the kind row has Lost and Found, the lit one by `stray`, and the send says stray", () => {
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-compose${w}.gen.tsx`, import.meta.url), "utf8");
    for (const [cond, id] of [["Lost", "lost"], ["notLost", "lost"], ["Stray", "stray"], ["notStray", "stray"]]) {
      assert.match(gen, new RegExp(`\\{p\\.${cond} && \\(<span role="button"[^>]*aria-current=\\{${!cond.startsWith("not")}\\} data-testid="lost-kind-${id}"`), `lost-compose${w}: no ${cond} tab`);
    }
  }
  const c = readFileSync(new URL("./Composer.tsx", import.meta.url), "utf8");
  assert.match(c, /kind: stray \? "stray" as const : "lost" as const/, "the Found tab does not send the node's kind stray");
  assert.match(c, /Lost=\{!stray\} notLost=\{stray\} Stray=\{stray\} notStray=\{!stray\}/, "the lit tab does not follow the kind");
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /card\.kind === "lost" \|\| card\.kind === "stray"/, "a stray in the feed is not drawn as a notice");
});
