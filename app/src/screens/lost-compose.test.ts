// newdesign4 65 `lost-compose`: the rows joined into one text, «who» required, the redesign's screen (T-090.8), kind "lost" sent.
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

/** The notice's part of the composer: from «if (state.lost)» to the phrase's. */
const notice = () => {
  const c = readFileSync(new URL("./Composer.tsx", import.meta.url), "utf8");
  const part = c.slice(c.indexOf("if (state.lost) {"), c.indexOf("const letters = lettersLeft("));
  assert.ok(part.length > 0, "Composer.tsx: the notice's part is not found");
  return { c, part };
};

test("65: the composer draws the redesign's screen and sends kind lost", () => {
  const { c, part } = notice();
  assert.match(part, /<RwScreen name="composer" [^>]* data-state="lost">/, "Composer.tsx: 65 is not the redesign's screen, or has lost its state");
  assert.doesNotMatch(c, /nd4\/screens\/lost-compose/, "Composer.tsx: the archive's drawing is back");
  assert.match(c, /"lost" as const/, "Composer.tsx: the notice does not go as kind lost");
  assert.match(part, /LOST_KEYS\.map\([\s\S]*?onChange=\{\(e\) => actions\.onLost\?\.\(k, e\.target\.value\)\}[^\n]*data-testid=\{`lost-\$\{k\}`\}/, "Composer.tsx: no fields lost-who, lost-signs, lost-seen, or they keep nothing");
  for (const id of ["send", "lost-note"]) assert.ok(part.includes(`data-testid="${id}"`), `Composer.tsx: no ${id}`);
  assert.match(part, /backTestid="composer-back"/, "Composer.tsx: no way back");
  assert.match(part, /testid: `zone-\$\{z\}`[^\n]*onPick=\{actions\.onZone\}/, "Composer.tsx: a circle sets nothing");
  assert.match(part, /role="alert" data-testid="lost-note">\{state\.refused\}/, "Composer.tsx: why the notice was refused is not said");
  assert.match(part, /off=\{!can\} onClick=\{actions\.onSend\} data-testid="send"/, "Composer.tsx: a notice without «who» can be sent");
});

test("65 «Found» (owner 12.11.2026): the kind row has Lost and Found, the lit one by `stray`, and the send says stray", () => {
  const { c, part } = notice();
  for (const id of ["phrase", "lost", "stray"]) assert.match(c, new RegExp(`const KINDS = \\[[^\\n]*value: "${id}"`), `Composer.tsx: no ${id} in the kinds`);
  assert.match(part, /KINDS\.map\([^\n]*testid: `lost-kind-\$\{k\.value\}`/, "Composer.tsx: the kinds have no handles");
  assert.match(part, /if \(k === "phrase"\) actions\.onPhrase\?\.\(\); else actions\.onStray\?\.\(k === "stray"\);/, "Composer.tsx: a press on a kind does not choose it");
  assert.match(c, /kind: stray \? "stray" as const : "lost" as const/, "the Found tab does not send the node's kind stray");
  assert.match(part, /<Seg inline label=\{title\} value=\{stray \? "stray" : "lost"\}/, "the lit tab does not follow the kind");
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /card\.kind === "lost" \|\| card\.kind === "stray"/, "a stray in the feed is not drawn as a notice");
});
