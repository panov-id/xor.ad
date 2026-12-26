// docs/newdesign4 screen 167 `dots-summary`: under my result card the archive's three rows — rematch, keep talking,
// other tables (Table.tsx).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

// xor.ad#0002: the archive's game chips (s223 phone, tablet, laptop) read «You» on my seat, not my name
test("Table.tsx: my game chip says «You» as in every archive *-turn and *-over sheet that has the players' chips", () => {
  const src = read("./Table.tsx");
  const raw = new URL("../../nd4/raw/", import.meta.url);
  // table-solo-*: the puzzle has no players' chips (the laptop names show in the talk pane only)
  const sheets = readdirSync(raw).filter((f) => /-(turn|over)-(phone|tablet|laptop)\.gen\.tsx$/.test(f) && !f.includes("table-solo"));
  const named = sheets.filter((f) => />(Alex|Nikos)</.test(readFileSync(new URL(f, raw), "utf8")));   // sheets with the players' chips
  assert.ok(named.length >= 72, `only ${named.length} turn/over sheets with chips; the set shrank`);
  const off = named.filter((f) => !readFileSync(new URL(f, raw), "utf8").includes(">You<"));
  assert.deepEqual(off, [], `archive sheets whose chip is not «You»: ${off.join(", ")}`);
  assert.match(src, /<Seat testid="face-left" [^\n]*name=\{left\.seat === view\.seat \? say\("app\.start\.you"\) : left\.name \|\| "\?"\}/, "my game chip shows my name instead of «You»");
});

// xor.ad#0001 (two screens at the round's end, SCREENS_spec.md:653): the three rows stand on the summary only, not on the over banner
// At 1440 a round over leaves the panel no field (footInput), so «Keep talking» stands there too: the sheet it opens has one.
test("Table.tsx: the three rows under my result, on the summary only — rematch proposes, talk opens the sheet, tables goes back", () => {
  const src = read("./Table.tsx");
  const rows = /\{banner && summary && view\.is_playing && <>([\s\S]*?)<\/>\}/.exec(src)?.[1] ?? "";
  assert.match(rows, /<Row [^\n]*title=\{say\("app\.table\.over_rematch"\)\}[^\n]*onClick=\{\(\) => void act\(\(\) => tables\.propose\(tableId, "rematch"\)\)\} data-testid="over-rematch" \/>/, "«Rematch» is not on the summary only, or does not propose the round");
  assert.match(rows, /<Row [^\n]*title=\{say\("app\.table\.over_talk"\)\}[^\n]*onClick=\{\(\) => setTalk\(true\)\} data-testid="over-talk" \/>/, "«Keep talking» is not on the summary only, or does not open the talk");
  assert.match(rows, /<Row [^\n]*title=\{say\("app\.table\.over_tables"\)\}[^\n]*onClick=\{onBack\} data-testid="over-tables" \/>/, "«Other tables» is not on the summary only, or does not go to the list");
  assert.match(src, /\|\| \(banner && summary && view\.is_playing\) \? \(\s*<List>/, "the three rows have no list to stand in");
});

test("the board panel centres safely: a result taller than the panel is not cut at the top (shot 390, 12.11)", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\.k-gp-board \{ justify-content: safe center; overflow: auto; \}/, "the board panel centres unsafely: the result card is cut above");
});
