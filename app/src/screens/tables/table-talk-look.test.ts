// docs/newdesign4 screen 88 `game-chat`: the talk at the table as the archive's sheet over the board (nd4/screens/game-talk*.gen.tsx,
// families in scripts/design/nd4-families/game.py): the lines as bubbles, five quick stickers, reactions, the message field.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const body = (f: string) => read(f).split("\n").slice(1).join("\n");
// the set from the generator's output: every file whose header says it was cut from screen 88, so a new or forgotten one is read here
const FAMILIES = readdirSync(new URL("../../nd4/screens/", import.meta.url)).filter((f) => f.endsWith(".gen.tsx"))
  .filter((f) => /kypros-phone\.html screen 88 \(family /.test(read(`../../nd4/screens/${f}`).split("\n")[0])).map((f) => f.replace(".gen.tsx", "")).sort();

test("screen 88: the generator cuts five families from it", () => {
  assert.deepEqual(FAMILIES, ["game-talk", "game-talk-chip", "game-talk-mine", "game-talk-open", "game-talk-theirs"]);
});

test("screen 88: every generated part keeps its slots and no archive text", () => {
  const slots: Record<string, string[]> = {
    "game-talk": ["data-testid=\"talk-sheet\"", "p.title", "p.hint", "p.lines", "p.chips", "p.field", "onClick={p.onSend}", "onClick={p.onReactions}"],
    "game-talk-theirs": ["{p.name}</b> {p.text}"],
    "game-talk-mine": ["{p.text}"],
    "game-talk-chip": ["onClick={p.onPick}", "{p.icon}"],
    "game-talk-open": ["onClick={p.onOpen}", "{p.icon}"],
  };
  for (const f of FAMILIES) {
    const g = body(`../../nd4/screens/${f}.gen.tsx`);
    for (const s of slots[f] ?? ["(no slots listed for this family)"]) assert.ok(g.includes(s), `${f} lost ${s}`);
    assert.doesNotMatch(g, /Nikos|Coffee after|Lucky|Good one|swipe down|Open talk|Good move/, `archive text left in ${f}`);
  }
});

test("Table.tsx draws screen 88 below desk: the button opens the sheet, the lines are talkLines, the field says a line", () => {
  const src = read("./Table.tsx");
  for (const f of FAMILIES) assert.ok(src.includes(`nd4/screens/${f}.gen"`), `Table.tsx does not use ${f}`);
  assert.match(src, /const talkEl = talk && !desk && \(/, "the sheet is not limited to below desk");
  assert.match(src, /lines=\{talkLines\(view\)\.map/, "the sheet's lines are not the table's talk");
  assert.match(src, /STICKER_CHIPS\.slice\(0, 5\)/, "the sheet does not carry the five quick stickers");
  assert.match(src, /onReactions=\{\(\) => \{ setTalk\(false\); setSheet\(true\); \}\}/, "reactions do not open the stickers sheet");
  assert.match(src, /onSend=\{\(\) => sayLine\(/, "the sheet's send circle does not say a line");
  assert.match(src, /onKeyDown=\{\(e\) => \{ if \(e\.key === "Enter"\) sayLine\(e\); \}\}/, "Enter in the sheet's field does not say a line");
  assert.match(src, /!desk && !soloHere && !talk && !sheet && <span className="k-tb-talk-open">/, "«Open talk» is not on the board below desk");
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
  assert.ok(table.includes('className="chatfloat k-tb-float"') && table.includes("floatOn && floated"), "the float uses the archive's chatfloat and the eye");
});
