// back-walk.mjs G12_OPEN is a copy of the node's opening boards (comment: "generated from relay/node/src/lib newGrid/newPhysics").
// The chapayev copy must equal newPhysics([1, 2]) of relay/node/src/lib/tables_physics.ts, so a change of the deal
// (owner 18.10.2026: «8 фишек, как лист (узел менять)») cannot leave the walk shooting the old board.
// Run: node --experimental-strip-types --test scripts/design/back-walk-open.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { newPhysics } from "../../relay/node/src/lib/tables_physics.ts";

test("back-walk's chapayev opening is the node's newPhysics for two seats", () => {
  const src = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const line = src.split("\n").find((l) => l.startsWith("const G12_OPEN = "));
  assert.ok(line, "back-walk.mjs: no G12_OPEN line");
  const open = JSON.parse(line.slice("const G12_OPEN = ".length).replace(/;\s*$/, ""));
  assert.deepEqual(open.chapayev.physics.cells, newPhysics([1, 2]).cells, "back-walk.mjs G12_OPEN.chapayev differs from relay newPhysics([1, 2])");
});

// back-walk.mjs archiveFeed reads the phrases a feed sheet draws (legs HF, FH); a cut error shows up here, not only in a walk.
test("back-walk's archiveFeed reads sheet 35 and sheet 47 phrases and their likes", () => {
  const src = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("const archiveFeed = "), src.indexOf("const ARCHIVE_FEED = "));
  assert.ok(body.length > 100, "back-walk.mjs: no archiveFeed");
  const archiveFeed = new Function("readFileSync", "base", body.replace("const archiveFeed = ", "return ").replace("import.meta.url", "base"))(readFileSync, new URL("./back-walk.mjs", import.meta.url));
  const help = archiveFeed("s035-help-feed-2-phone.gen.tsx", "A phrase");
  assert.equal(help.length, 8, `sheet 35: ${help.length} phrases, want 8`);
  assert.equal(help[0].text, "Swim at 7? Bring goggles.");
  assert.equal(help.map((p) => p.like_count).join(","), "2,3,0,6,0,1,4,0", "sheet 35 like counts");
  assert.ok(help.every((p, i) => p.id === `ph-${i + 1}`), "ids are ph-<n> (tile(page, n))");
  assert.ok(!help.some((p) => /A phrase|Neighbours|Activities/.test(p.text)), "tour or tab text got into the feed");
  assert.equal(archiveFeed("s047-feed-blocked-laptop.gen.tsx", "Blocked.").length, 16, "sheet 47: want 16 phrases");
});
