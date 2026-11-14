// docs/newdesign4 screen 104 `table-solo`: the puzzle while my table waits — the archive's pill and puzzle head
// (nd4/screens/solo-pill.gen.tsx, solo-head.gen.tsx) inside solo.tsx.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const FAMILIES = readdirSync(new URL("../../nd4/screens/", import.meta.url)).filter((f) => f.endsWith(".gen.tsx"))
  .filter((f) => /kypros-phone\.html screen 104 \(family /.test(read(`../../nd4/screens/${f}`).split("\n")[0])).map((f) => f.replace(".gen.tsx", "")).sort();

test("screen 104: two families with their slots and no archive text", () => {
  assert.deepEqual(FAMILIES, ["solo-head", "solo-pill"]);
  const slots: Record<string, string[]> = { "solo-pill": ['data-testid="solo-pill"', "{p.icon}", "{p.line}", "{p.seats}", "{p.seatsIcon}"], "solo-head": ['data-testid="solo-head"', "{p.title}", "{p.line}"] };
  for (const f of FAMILIES) {
    const g = read(`../../nd4/screens/${f}.gen.tsx`).split("\n").slice(1).join("\n");
    for (const s of slots[f]) assert.ok(g.includes(s), `${f} lost ${s}`);
    assert.doesNotMatch(g, /Waiting for a neighbour|1 of 2|win in 2|puzzle 14/, `archive text left in ${f}`);
  }
});

test("solo.tsx draws the pill and the head; Table passes how many sit", () => {
  const src = read("./solo.tsx");
  for (const f of FAMILIES) assert.ok(src.includes(`nd4/screens/${f}.gen"`), `solo.tsx does not use ${f}`);
  assert.match(src, /<SoloPillScreen icon=\{<NdIcon name="hourglass" \/>\} line=\{say\("app\.table\.wait_title"\)\}[^\n]*seats=\{say\("app\.solo\.seated", \{ n: seated \}\)\}/, "the pill lost its words or the seat count");
  assert.match(src, /<SoloHeadScreen title=\{over \? /, "the head does not say solved or failed");
  assert.match(src, /<InFoot><div className="k-row solo-foot">\s*\{\/\*[^\n]*\*\/\}\s*<button type="button" className="k-tb-key" aria-label=\{say\("app\.solo\.close"\)\}/, "«put the puzzle away» is not the first key of the foot");
  assert.equal((read("./Table.tsx").match(/seated=\{view\.playing\}/g) ?? []).length, 2, "Table does not pass the seat count to both puzzles");
});

test("screen 107 table-solo-guest: the archive's card, «Not now» refuses, «Play» starts", () => {
  const t = read("./Table.tsx");
  assert.match(t, /<SoloGuestScreen [^]*?no=\{<button[^\n]*tables\.refuse\(tableId, guest\.seat[^\n]*data-testid="guest-refuse">\{say\("app\.solo\.guest_no"\)\}/, "«Not now» does not refuse");
  assert.match(t, /yes=\{<button[^\n]*tables\.propose\(tableId, "rematch"\)[^\n]*data-testid="guest-start"/, "«Play» does not start");
  const i18n = read("../../i18n.ts");
  // owner 12.11 «Как в архиве»: the guest's name stays off the card until «Play»
  assert.match(t, /<SoloGuestScreen [^\n]*line=\{guest\.away \? say\("app\.solo\.guest_away", \{ m: guest\.away \}\) : say\("app\.solo\.guest_hidden"\)\}/, "the card shows the guest's name before «Play»");
  assert.doesNotMatch(t.match(/<SoloGuestScreen [^\n]*/)?.[0] ?? "", /guest\.name/, "the guest's name leaks onto the card");
  for (const [k, en] of [["guest", "A neighbour wants to play"], ["guest_no", "Not now"], ["guest_yes", "Play"], ["guest_hidden", "you'll see the name after you accept"], ["guest_away", "{m} m away · you'll see the name after you accept"]]) assert.ok(i18n.includes(`"app.solo.${k}": "${en}"`), `${k}: the archive's English is lost`);
});

test("107: the seat sends the distance measured on the device, the card reads the node's rounded distance", () => {
  const t = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(t, /const away = guestAway\(storedPlace\(\), centre\);\n\s*if \(away !== null\) void tables\.sit\(tableId, away\)/, "a watching seat does not tell the node its distance");
  assert.doesNotMatch(t, /tables\.sit\([^)]*lat/, "the guest's place goes to the node (privacy §6: measured on the device)");
  assert.match(t, /away: view\.seats\.find\(\(s\) => s\.seat === ask\.seat\)\?\.away/, "the card does not read the guest's distance from the seat");
});
