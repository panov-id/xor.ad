// docs/newdesign4 screen 104 `table-solo`: the puzzle while my table waits — the line of the wait and the puzzle's head in solo.tsx.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("solo.tsx draws the line of the wait and the puzzle's head; Table passes how many sit", () => {
  const src = read("./solo.tsx");
  assert.match(src, /<p [^\n]*role="status" data-testid="solo-pill"><Ico name="hourglass" \/><span [^\n]*>\{say\("app\.table\.wait_title"\)\}<\/span><Badge icon="me">\{say\("app\.solo\.seated", \{ n: seated \}\)\}<\/Badge><\/p>/, "the line of the wait lost its words or the seat count");
  assert.match(src, /const done = over && solved;/, "«solved» is said of a puzzle not solved");
  assert.match(src, /data-testid=\{done \? "solo-done" : "solo-head"\}><b>\{done \? say\("app\.solo\.solved"\) : over \? say\("app\.solo\.failed"\) : line\}<\/b><small>\{kindWord\}<\/small>/, "the head does not say solved or failed, or lost the puzzle's kind");
  assert.match(src, /<InFoot><div className="[^"]*\brw-tables-solo-foot">\s*<Round [^\n]*label=\{say\("app\.solo\.close"\)\}[^\n]*onClick=\{onClose\} data-testid="solo-close" \/>/, "«put the puzzle away» is not the first key of the foot");
  assert.equal((read("./Table.tsx").match(/seated=\{view\.playing\}/g) ?? []).length, 2, "Table does not pass the seat count to both puzzles");
});

test("screen 107 table-solo-guest: the card of a neighbour who asks, «Not now» refuses, «Play» starts", () => {
  const t = read("./Table.tsx");
  const card = /const guestCard = guest && \(\s*(<Card role="dialog"[\s\S]*?<\/Card>)\s*\);/.exec(t)?.[1] ?? "";
  assert.match(card, /<Button kind="soft" [^\n]*tables\.refuse\(tableId, guest\.seat[^\n]*data-testid="guest-refuse">\{say\("app\.solo\.guest_no"\)\}/, "«Not now» does not refuse");
  assert.match(card, /<Button [^\n]*tables\.propose\(tableId, "rematch"\)[^\n]*data-testid="guest-start">\{say\("app\.solo\.guest_yes"\)\}/, "«Play» does not start");
  const i18n = read("../../i18n.ts");
  // owner 12.11 «Как в архиве»: the guest's name stays off the card until «Play»
  assert.match(card, /title=\{say\("app\.solo\.guest"\)\} note=\{guest\.away \? say\("app\.solo\.guest_away", \{ m: guest\.away \}\) : say\("app\.solo\.guest_hidden"\)\}/, "the card shows the guest's name before «Play»");
  assert.doesNotMatch(card, /\.name\b/, "the guest's name leaks onto the card");
  for (const [k, en] of [["guest", "A neighbour wants to play"], ["guest_no", "Not now"], ["guest_yes", "Play"], ["guest_hidden", "you'll see the name after you accept"], ["guest_away", "{m} m away · you'll see the name after you accept"]]) assert.ok(i18n.includes(`"app.solo.${k}": "${en}"`), `${k}: the archive's English is lost`);
});

test("107: the seat sends the distance measured on the device, the card reads the node's rounded distance", () => {
  const t = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(t, /const away = guestAway\(storedPlace\(\), centre\);\n\s*if \(away !== null\) void tables\.sit\(tableId, away\)/, "a watching seat does not tell the node its distance");
  assert.doesNotMatch(t, /tables\.sit\([^)]*lat/, "the guest's place goes to the node (privacy §6: measured on the device)");
  assert.match(t, /away: view\.seats\.find\(\(s\) => s\.seat === ask\.seat\)\?\.away/, "the card does not read the guest's distance from the seat");
});
