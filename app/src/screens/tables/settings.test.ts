// Game settings, screens 163 … 255 `<game>-settings`, and 249 `battleship-fleet`: each is the archive's generated screen and
// each is opened from the table. The set of games is read from the node's list (depth/core/new_table.ts GAMES), so a game added
// there with no settings screen fails here. scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "../../../../depth/core/new_table.ts";
import { parseFleet, seaOf, seaView } from "../../../../depth/core/tables_sea.ts";
import { fleetStatus } from "./sea-logic.ts";
import { SETTINGS_SCREEN, settingsScreen } from "./settings-logic.ts";

const here = (f: string) => new URL(f, import.meta.url);
const read = (f: string) => readFileSync(here(f), "utf8");
const table = read("./Table.tsx"), host = read("./settings.tsx");

test("«Settings» in the table's «…» opens the settings page, which draws the game's screen", () => {
  assert.match(table, /tile\("menu-settings"/, "no «Settings» tile in the table's menu");
  assert.match(table, /settingsScreen\(game\.id\)/, "the menu does not look the game up");
  assert.match(table, /<GameSettings screen=\{settingsScreen\(game\.id\)!\}/, "Table does not draw GameSettings");
  assert.match(table, /data-testid="table-settings"/, "the page lost its testid");
});

for (const g of GAMES) {
  const name = SETTINGS_SCREEN[g.id];
  test(`${g.id}: its settings screen is generated, hosted and opened from the table`, () => {
    assert.ok(name, `${g.id} has no settings screen (settings-logic.ts)`);
    const file = `../../nd4/screens/${name}-settings.gen.tsx`;
    assert.ok(existsSync(here(file)), `${name}-settings.gen.tsx is not generated`);
    assert.match(read(file), new RegExp(`data-testid="${name}-settings"`), `${name}-settings lost its testid`);
    assert.match(read(file), /^\/\/ generated from docs\/newdesign4\//, `${name}-settings is not marked generated`);
    const comp = name[0]!.toUpperCase() + name.slice(1) + "SettingsScreen";
    assert.match(host, new RegExp(`import \\{ ${comp} \\} from "\\.\\./\\.\\./nd4/screens/${name}-settings\\.gen"`), `${comp} is not imported`);
    assert.match(host, new RegExp(`\\b${name}: ${comp}\\b`), `${comp} is not in the host's table`);
  });
}

test("the archive's names that differ from the node's are the only differences", () => {
  const same = GAMES.filter((g) => SETTINGS_SCREEN[g.id] === g.id).length;
  assert.equal(GAMES.length, Object.keys(SETTINGS_SCREEN).length, "a game of the node has no entry, or an entry has no game");
  assert.equal(same, GAMES.length - 2, "tavli and domino are the only renamed games");
});

test("battleship-fleet: the pill and the line are the archive's, in the sea board", () => {
  const sea = read("./boards-sea.tsx");
  assert.match(sea, /BattleshipFleetScreen icon=/, "the sea board lost the fleet pill");
  assert.match(sea, /BattleshipFleetLineScreen line=/, "the sea board lost the fleet line");
  assert.match(read("../../nd4/screens/battleship-fleet.gen.tsx"), /data-testid="fleet-pill"/);
  assert.match(read("../../nd4/screens/battleship-fleet-line.gen.tsx"), /data-testid="fleet-line"/);
});

test("battleship-fleet: ships left and what the other's shots found, counted from the view", () => {
  const sea = seaOf({ sea: { phase: "shoot", fleets: { "1": parseFleet("a1 a2; c1")!, "2": { placed: true } }, shots: { "1": {}, "2": { a1: "hit", a2: "sunk", b6: "miss" } } } });
  const v = sea && seaView(sea, 1, true);
  assert.ok(v, "the view was not read");
  assert.deepEqual(fleetStatus(v), { left: 1, hits: 2, total: 3 });
});

test("settingsScreen: every game of the node's list has its screen, and an Object.prototype name opens none", () => {
  for (const g of GAMES) assert.equal(settingsScreen(g.id), SETTINGS_SCREEN[g.id], `no settings for ${g.id}`);
  for (const id of ["constructor", "toString", "__proto__", "hasOwnProperty"]) assert.equal(settingsScreen(id), undefined, `${id} opens a settings page`);
});
