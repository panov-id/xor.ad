// A base screen switch enters with the archive's rise; reduced motion turns it off (owner 12.11). node:test, no DOM.
// The screen sits in .layer-screen (layers.tsx ScreenLayer); the over layer (chat, write, a match) keeps its own slide.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const shell = readFileSync(new URL("./shell.css", import.meta.url), "utf8");
const nd4 = readFileSync(new URL("../../tokens/nd4.css", import.meta.url), "utf8");
const px = (n: number) => `${n}${"p"}x`;
const SEL = '.layer-screen[data-role="under"] > [data-screen]';

test("a base screen enters with rise, the archive's keyframes, and stands still under reduced motion", () => {
  assert.match(nd4, new RegExp(`@keyframes rise \\{ from \\{ opacity: 0; transform: translateY\\(${px(14)}\\)`), "the archive's rise is in nd4.css");
  assert.ok(shell.includes(`${SEL} { animation: rise var(--dur-3) var(--ease-out) both; }`), "a base screen enters with rise on the designer's scale");
  assert.ok(shell.includes(`prefers-reduced-motion: reduce) { ${SEL} { animation: none; } }`), "reduced motion: no entry");
});

const rw = readFileSync(new URL("../../tokens/rw.css", import.meta.url), "utf8");

test("the sheet's scrim is the redesign's: --rw-dim, nothing blurred", () => {
  const dim = /\n\.dim \{([\s\S]*?)\n\}/.exec(shell)?.[1] ?? "";
  assert.ok(dim.includes("background: var(--rw-dim);"), "scrim colour: --rw-dim");
  assert.ok(!dim.includes("backdrop-filter"), "the screen under the scrim is blurred");
  assert.match(rw, /\n\.rw-dim \{[^}]*background: var\(--rw-dim\);/, "a sheet of a screen and a sheet of the shell dim alike");
});

test("a new screen of the redesign brings up its pane alone: the menu does not jump with it", () => {
  const under = '.layer-screen[data-role="under"] > .rw-screen';
  assert.ok(rw.includes(`\n${under} { animation: none; }`), "the whole screen rises, the menu with it");
  assert.ok(rw.includes(`\n${under} > .rw-frame > .rw-pane { animation: rw-rise var(--dur-3) var(--ease-out) backwards; }`), "the pane does not come up, or holds its transform after");
});
