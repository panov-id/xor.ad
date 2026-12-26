// docs/newdesign4 screen 88 `game-chat`: the talk at the table as a sheet over the board (Table.tsx): the lines as bubbles, five
// quick stickers, reactions, the message field.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const body = (f: string) => read(f).split("\n").slice(1).join("\n");

// redesign tables.html table-guest: «Open the talk» stands in the foot at every width (the button has no no1440 there), so the sheet opens at 1440 too.
test("Table.tsx draws screen 88: the foot's button opens the sheet, the lines are talkLines, the field says a line", () => {
  const src = read("./Table.tsx");
  const sheet = /const talkEl = talk && \(\s*(<Sheet [\s\S]*?<\/Sheet>)\s*\);/.exec(src)?.[1] ?? "";
  assert.match(sheet, /say\("app\.table\.talk_with", \{ name: others \}\)[^\n]*onClose=\{\(\) => setTalk\(false\)\} testid="talk-sheet" closeTestid="talk-close">/, "the sheet does not say with whom, or cannot be closed");
  assert.match(src, /const talked = talkLines\(view\);/, "the lines are not the table's talk");
  assert.match(sheet, /\{talked\.map\(\(l\) => <Bubble key=\{l\.id\} mine=\{l\.mine\}[^\n]*\{!l\.mine && <small [^\n]*>\{l\.name\}<\/small>\}\{bubble\(l\)\}<\/Bubble>\)\}/, "the sheet's lines are not the talk, or theirs has no name");
  assert.match(src, /const bubble = [^\n]*l\.sticker \? [^\n]*\{chipWord\(l\.sticker\)\}<\/span> : l\.text \?\? "";/, "a line says neither its sticker nor its text");
  assert.match(sheet, /\{STICKER_CHIPS\.slice\(0, 5\)\.map\(\(id\) => <button [^\n]*onClick=\{\(\) => sticker\(id\)\}/, "the sheet does not carry the five quick stickers");
  assert.match(sheet, /onClick=\{\(\) => \{ setTalk\(false\); setSheet\(true\); \}\} data-testid="talk-reactions"/, "reactions do not open the stickers sheet");
  assert.match(sheet, /\{lineForm\("talk-input", "talk-send"\)\}/, "the sheet has no field");
  assert.match(src, /<form [^\n]*onSubmit=\{sayLine\}>[\s\S]{0,400}<Round type="submit" [^\n]*data-testid=\{go\} \/>\s*<\/form>/, "neither the send circle nor Enter says a line");
  assert.match(src, /const sayLine = [^\n]*tables\.say\(tableId, \{ kind: "line", text \}\)/, "the line does not reach the node");
  const foot = src.slice(src.indexOf("<Foot data-foot={foot}>"));
  assert.match(foot, /\{!soloHere && \(talkWide\s*\? <Button [^\n]*onClick=\{\(\) => setTalk\(true\)\} data-testid="talk-open">[^\n]*\s*: <Round [^\n]*onClick=\{\(\) => setTalk\(true\)\} data-testid="talk-open" \/>\)\}/, "«Open talk» is not in the foot");
  assert.match(src, /\{talkEl\}/, "the sheet is not drawn");
});

test("spec 574: a line from another seat floats once over the board (6 s), mine and a seen one do not; the eye toggles it", async () => {
  const { floatLine, FLOAT_MS } = await import("./table-logic.ts");
  const line = (id: string, seat: number) => ({ seq: 1, id, kind: "line", seat, text: "hi", sticker: null, refuses_seat: false, created_at: "2026-11-12T10:00:00Z" });
  const view = (lines: unknown[]) => ({ seat: 1, seats: [{ seat: 1, name: "Me", mine: true }, { seat: 2, name: "Nino" }], lines }) as never;
  assert.equal(floatLine(view([line("a", 2)]), null)?.name, "Nino", "theirs floats");
  assert.equal(floatLine(view([line("a", 2)]), "a"), null, "a seen line does not float again");
  assert.equal(floatLine(view([line("a", 1)]), null), null, "mine does not float");
  assert.equal(FLOAT_MS, 6000, "the archive's chatfloat is 6 s");
  const table = body("./Table.tsx");
  assert.match(table, /\{!soloHere && !talk && !sheet && floatOn && floated && \(\s*<div aria-live="polite" className="chatfloat rw-tables-float" key=\{floated\.id\} data-testid="talk-float"><b>\{floated\.name\}<\/b> /, "the float is not drawn, does not fade (chatfloat), or does not obey the eye");
});

test("T-050.1: «…» menu of every game carries the float toggle (menu-float), not under settingsScreen; float_hide is in ru and en", () => {
  const table = body("./Table.tsx");
  const m = table.match(/tile\("menu-float"[^\n]*\n?/);
  assert.ok(m, "menu() has no tile(\"menu-float\", …)");
  assert.match(m[0], /say\(floatOn \? "app\.table\.float_hide" : "app\.table\.float_show"\)/, "the label does not follow floatOn");
  assert.match(m[0], /setFloatOn|flipFloat/, "the tile does not change floatOn");
  assert.doesNotMatch(m[0], /settingsScreen/, "the tile sits under settingsScreen");
  assert.doesNotMatch(table.split("\n").find((l) => l.includes('tile("menu-float"')) ?? "", /^\s*if \(game && settingsScreen/, "the tile is conditional on settingsScreen");
  const keys = body("../../i18n.ts").match(/"app\.table\.float_hide":/g) ?? [];
  assert.equal(keys.length, 2, "app.table.float_hide must be in ru and en");
});

test("T-050.2: the float choice is kept on the device (FLOAT_KEY), one flipFloat for the eye, the «…» tile and the settings row", async () => {
  const { floatOnOf } = await import("./table-logic.ts");
  assert.equal(floatOnOf("off"), false);
  assert.equal(floatOnOf("on"), true);
  assert.equal(floatOnOf(null), true);
  const table = body("./Table.tsx");
  assert.match(table, /const FLOAT_KEY = /, "no FLOAT_KEY");
  assert.match(table, /useState\(\(\) => \{[^}]*localStorage\.getItem\(FLOAT_KEY\)/, "the start value is not read from FLOAT_KEY");
  assert.ok(table.includes("floatOnOf("), "the start value does not go through floatOnOf");
  assert.match(table, /const flipFloat = [^\n]*localStorage\.setItem\(FLOAT_KEY[^\n]*catch/, "flipFloat does not write FLOAT_KEY in try/catch");
  assert.match(table, /tile\("menu-float"[^\n]*flipFloat/, "the «…» tile does not call flipFloat");
  assert.match(table, /onFloat=\{flipFloat\}/, "the settings row does not call flipFloat");
  assert.match(table, /data-testid="talk-float-eye"/);
  assert.match(table, /onClick=\{flipFloat\}[^\n]*data-testid="talk-float-eye"/, "the eye does not call flipFloat");
  assert.doesNotMatch(table, /setFloatOn\(!floatOn\)/, "a toggle bypasses flipFloat");
});
