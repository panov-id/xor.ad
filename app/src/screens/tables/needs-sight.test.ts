// T-052.6: in the game pick, chapayev (aimed by eye) says «нужно зрение» / «needs sight»; the other games say nothing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "../../../../depth/core/new_table.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("tileText: only chapayev's tile carries the note, the other games' tiles are their names", async () => {
  const { tileText } = await import("./tables-logic.ts");
  assert.equal(typeof tileText, "function", "tileText is not exported by tables-logic.ts");
  assert.equal(tileText("chapayev", "Chapayev", "needs sight"), "Chapayev, needs sight");
  for (const g of GAMES.filter((x) => x.id !== "chapayev")) assert.equal(tileText(g.id, "Name", "needs sight"), "Name", `${g.id} carries the note`);
});

test("app.nt.needs_sight: «нужно зрение» in ru, a line in en; the tiles of the new table carry it", () => {
  const i18n = read("../../i18n.ts");
  assert.equal(i18n.split('"app.nt.needs_sight":').length, 3, "app.nt.needs_sight is not in both languages");
  assert.ok(i18n.includes('"app.nt.needs_sight": "нужно зрение"'), "the Russian note is not «нужно зрение»");
  assert.match(read("./NewTable.tsx"), /<GameTiles [^\n]*testid=\{\(id\) => `new-table-game-\$\{id\}`\}/, "NewTable.tsx does not draw the shared tiles");
  assert.match(read("./parts.tsx"), /<span>\{tileText\(id, label\(gameName\(g\)\), say\("app\.nt\.needs_sight"\)\)\}<\/span>/, "parts.tsx: GameTiles does not label the tiles with app.nt.needs_sight");
});
