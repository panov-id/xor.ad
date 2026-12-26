// The composer (screens/Composer.tsx, the redesign's composer and composer-refused): the ids the crowd and the walks click, the modes and the circles.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = readFileSync(new URL("../../screens/Composer.tsx", import.meta.url), "utf8");
const phrase = src.slice(src.indexOf('<RwScreen name="composer"'), src.indexOf("/** The composer held for the screen"));

test("nearby: the composer carries the ids the crowd and the walks click, in one markup for every width", () => {
  assert.ok(phrase.length > 0, "Composer.tsx: the phrase's composer is not found");
  assert.match(phrase, /backTestid="composer-back"/, "composer-back is gone");
  for (const id of ["composer-where", "composer-place", "text", "counter", "life", "live-left", "refused", "send"]) assert.ok(phrase.includes(`data-testid="${id}"`), `${id} is gone`);
  for (const id of ["mode-${id}", "zone-${z}", "lost-kind-${k.value}"]) assert.ok(phrase.includes(`testid: \`${id}\``), `${id} is gone`);
  assert.doesNotMatch(src, /nd4\/screens\/composer/, "Composer.tsx: the archive's composer is drawn again");
});

test("nearby: the composer offers the three modes and the four circles, and a press sets them", () => {
  const modes = [...(src.match(/MODE_IDS = \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(modes, ["alone", "company", "party"]);
  const zones = [...(src.match(/ZONES = \{([^}]*)\}/)?.[1] ?? "").matchAll(/: (\d+)/g)].map((m) => m[1]);
  assert.deepEqual(zones, ["300", "1000", "3000", "10000"]);
  assert.match(phrase, /MODE_IDS\.map\([^\n]*onPick=\{actions\.onMode\}/, "a mode sets nothing");
  assert.match(phrase, /Object\.values\(ZONES\)\.map\([^\n]*onPick=\{actions\.onZone\}/, "a circle sets nothing");
});
