// Screen 147 `reset`, the redesign's me-reset (T-090.10, docs/design/canvas/redesign/src/me.html): the mark and the question, what goes in
// three rows with the paper code tinted, the PIN prompt over the PIN, «Close it for good» in sight.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("Reset.tsx: the question and what cannot be undone, three rows from the counts, the paper code tinted", () => {
  const src = read("./Reset.tsx");
  assert.match(src, /data-testid="reset-warning"/, "screen 147 lost reset-warning");
  assert.equal(src.match(/<Row icon=/g)?.length, 3, "not three rows of what goes");
  assert.match(src, /tone="danger" title=\{say\("app\.reset\.paper"\)\} value=\{<Goes word=\{say\("app\.reset\.stops"\)\} aloud=\{say\("app\.reset\.code"\)\} \/>\} data-testid="reset-code"/, "the paper code row is not the tinted one");
  assert.match(src, /counts\.phrases/, "the phrases row lost its count"); assert.match(src, /counts\.chats/, "the talks row lost its count");
});

test("Reset.tsx: the PIN in its own card under the prompt, the button shut until it can send", () => {
  const src = read("./Reset.tsx");
  assert.match(src, /<div className="rw-me-pad"[^>]*>\s*<p [^>]*>\{say\("app\.reset\.prompt"\)\}<\/p>\s*<PinDots /, "the prompt is not above the PIN in the PIN's card");
  assert.match(src, /data-testid="reset-pin"/, "the PIN is gone");
  assert.match(src, /<Button kind="danger" wait=\{busy\} off=\{!ready\} onClick=\{\(\) => void send\(pin\)\} data-testid="reset-go">/, "«Close it for good» is not wired, or open before the PIN is whole");
});
