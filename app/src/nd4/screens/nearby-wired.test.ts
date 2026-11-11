// The nearby screens the generator families of scripts/design/nd4-families/nearby.py make (59 composer, 60 composer-refused) come from the archive's markup:
// the app draws each through its generated component, at the three widths, not through markup of its own.
// The set is read from the generated files' headers, so a family added there without a screen in the app fails here.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const dir = new URL("./", import.meta.url);
const read = (p: string | URL) => readFileSync(p, "utf8");
const NEARBY_SCREENS = new Set([59, 60]);
const APP = ["Composer.tsx"].map((f) => read(new URL(`../../screens/${f}`, import.meta.url)));

// family -> the archive screen it is made from, with its width variants
const files = readdirSync(dir).filter((f) => f.endsWith(".gen.tsx")).flatMap((f) => {
  const m = read(new URL(f, dir)).match(/screen (\d+) \(family ([\w-]+): /);
  return m && NEARBY_SCREENS.has(Number(m[1])) ? [{ file: f, screen: Number(m[1]), family: m[2] }] : [];
});

test("nearby: every wired screen has a family, drawn at the phone, the tablet and the laptop", () => {
  const got = new Set(files.map((f) => f.screen));
  assert.deepEqual([...got].sort(), [...NEARBY_SCREENS].sort(), `families found for ${got.size} of ${NEARBY_SCREENS.size} screens: ${[...got]}`);
  assert.equal(files.length, NEARBY_SCREENS.size * 3, `${files.length} generated files for ${NEARBY_SCREENS.size} screens at 3 widths`);
});

test("nearby: the app draws every generated component of the zone", () => {
  for (const { file, family } of files) {
    const module = file.replace(/\.tsx$/, "");
    const name = [...read(new URL(file, dir)).matchAll(/export function (\w+)/g)].map((m) => m[1])[0];
    const user = APP.find((src) => src.includes(`nd4/screens/${module}"`));
    assert.ok(user, `${family}: no app file imports ${module}`);
    assert.ok(user.includes(`<${name} `) || new RegExp(`=\\s*[^;]*\\b${name}\\b`).test(user), `${family}: ${name} is imported but not drawn`);
  }
});

test("nearby: the composer carries the ids the crowd and the walks click, at every width", () => {
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = read(new URL(`composer${w}.gen.tsx`, dir));
    for (const id of ["composer-back", "composer-where", "text", "counter", "live-left", "send", "mode-alone", "mode-company", "mode-party", "zone-300", "zone-1000", "zone-3000", "zone-10000"])
      assert.ok(gen.includes(`data-testid="${id}"`), `composer${w}: ${id} is gone`);
    const refused = read(new URL(`composer-refused${w}.gen.tsx`, dir));
    for (const id of ["composer-back", "text", "counter", "refused", "send"]) assert.ok(refused.includes(`data-testid="${id}"`), `composer-refused${w}: ${id} is gone`);
  }
});

test("nearby: the composer's modes and circles are the ones the app sends", () => {
  const src = read(new URL("../../screens/Composer.tsx", import.meta.url));
  const modes = [...(src.match(/MODE_IDS = \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]).sort();
  const drawn = [...read(new URL("composer.gen.tsx", dir)).matchAll(/data-testid="mode-(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(modes, [...new Set(drawn)].sort(), "MODE_IDS and the archive's three modes differ");
  const zones = [...(src.match(/ZONES = \{([^}]*)\}/)?.[1] ?? "").matchAll(/: (\d+)/g)].map((m) => m[1]).sort();
  const circles = [...read(new URL("composer.gen.tsx", dir)).matchAll(/data-testid="zone-(\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(zones, [...new Set(circles)].sort(), "ZONES and the archive's four circles differ");
});
