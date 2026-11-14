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

test("the sheet's scrim is the archive's: the theme's --bg at 45% over the archive's blur, not the old dark --dim", () => {
  const dim = /\n\.dim \{([\s\S]*?)\n\}/.exec(shell)?.[1] ?? "";
  assert.ok(dim.includes("background: color-mix(in srgb, var(--bg) 45%, transparent);"), "scrim colour: --bg at 45%");
  assert.ok(dim.includes("backdrop-filter: blur(var(--scrim-blur));"), "scrim blur from the token");
  assert.ok(nd4.includes(`--scrim-blur: ${px(6)};`), "the archive's 6 in nd4.css");
  assert.ok(!dim.includes("var(--dim)"), "no old --dim");
});
