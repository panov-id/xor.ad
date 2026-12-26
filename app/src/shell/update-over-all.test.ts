// Screen 15 (owner 29.11, question 3): the «Update» window is over everything — the menu and the navigation stay shut until
// «Later» or «Update» (× is «Later»). Read from the sources where React is in the way.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const sections = readdirSync(new URL("../screens/", import.meta.url)).filter((f) => /^rw-.*\.css$/.test(f)).map((f) => `../screens/${f}`);
const css = ["../../tokens/nd4-kit.css", "../../tokens/layout.css", "../../tokens/rw.css", "./shell.css", ...sections].map(read).join("\n");

test("update 15: its layer is above every other layer of the app (tour, sheets, navigation); only the tap ripple is above", () => {
  const own = /\.rw-entry-over \{[^}]*z-index: (\d+)/.exec(css);
  assert.ok(own, "the update's layer has no z-index");
  const others = [...css.matchAll(/([^{}]+)\{[^}]*?z-index: (\d+)/g)].filter((m) => !m[1].includes(".rw-entry-over") && !m[1].includes(".tap-ripple")).map((m) => ({ rule: m[1].trim(), z: Number(m[2]) }));
  for (const o of others) assert.ok(Number(own[1]) > o.z, `update z-index ${own[1]} is not above ${o.rule} (${o.z})`);
  const dir = new URL("../nd4/screens/", import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".gen.tsx") && !n.startsWith("update")))
    for (const m of readFileSync(new URL(f, dir), "utf8").matchAll(/"zIndex": '(\d+)'/g)) assert.ok(Number(own[1]) > Number(m[1]), `${f}: zIndex ${m[1]} reaches the update`);
});

test("update 15: only «Later» (× and the button) and «Update» do anything; nothing else closes it", () => {
  const screen = read("../screens/Update.tsx");
  assert.deepEqual([...screen.matchAll(/\bon[A-Z]\w*=\{([^}]*)\}/g)].map((m) => m[1]).sort(), ["() => location.reload()", "onLater", "onLater"], "Update.tsx: a press other than Later / Update");
  assert.match(screen, /className="rw-screen rw-entry-over"/);
  assert.match(read("../../tokens/rw.css"), /\.rw-screen \{[^}]*background: var\(--kit-scr-bg\);/, "the window is not opaque, the menu shows through");
  assert.doesNotMatch(screen, /onKeyDown|keydown|popstate|onPointer/, "Update.tsx: another way to close it");
  assert.match(screen, /aria-modal="true"/, "the rest is not hidden from assistive tech");
});
