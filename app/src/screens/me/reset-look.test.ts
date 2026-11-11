// docs/newdesign4 screen 147 `reset`: «Start over?» is the archive's generated head and rows (nd4/screens/reset.gen.tsx, made by
// render_reset in scripts/design/nd4-extract.py): the mark and the question, what goes in three rows with the paper code tinted, the PIN prompt.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 147: the generated head keeps reset-warning, the tint slot and no archive text", () => {
  const g = read("../../nd4/screens/reset.gen.tsx"), body = g.split("\n").slice(1).join("\n");
  assert.match(g, /data-testid="reset-warning"/, "screen 147 lost reset-warning");
  assert.match(g, /p\.warn \? '#c2613f'|p\.warn \? 'var\(--accent\)'/, "a row has no tinted name");
  assert.doesNotMatch(body, /Start over\?|Everything on this device|Phrases<|Talks<|Paper code<|>gone<|stops working|Enter your PIN to delete/, "archive text left in screen 147");
});

test("Reset.tsx draws screen 147: three rows from the counts, the paper code tinted, the app's PIN under the prompt", () => {
  const src = read("./Reset.tsx");
  assert.match(src, /from "\.\.\/\.\.\/nd4\/screens\/reset\.gen"/, "«Start over» is not the archive's screen 147");
  assert.equal(src.match(/<ResetRow /g)?.length, 3, "not three rows of what goes");
  assert.match(src, /meta=\{say\("app\.reset\.stops"\)\} aria=\{say\("app\.reset\.code"\)\} warn testid="reset-code"/, "the paper code row is not the tinted one");
  assert.match(src, /counts\.phrases/, "the phrases row lost its count");
  assert.match(src, /testid="reset-pin"/, "the PIN is gone");
  assert.match(src, /<ResetPrompt text=\{say\("app\.reset\.prompt"\)\} \/>\{pinBlock\}/, "on a phone the prompt is not above the PIN");
  assert.match(src, /<div style=\{frame\.card\}><span style=\{frame\.prompt\}>\{say\("app\.reset\.prompt"\)\}<\/span>\{pinBlock\}/, "from 820 the PIN is not in its own card");
});
