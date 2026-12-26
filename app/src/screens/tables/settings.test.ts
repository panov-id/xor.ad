// Game settings (settings.tsx, the redesign's one page for every game, marked `<game>-settings`) and the fleet's pill and line: opened from
// the table. The set of games is read from the node's list (depth/core/new_table.ts GAMES), so a game added there with no settings
// name fails here. scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  test(`${g.id}: its settings are named, marked with that name and opened from the table`, () => {
    assert.ok(name, `${g.id} has no settings screen (settings-logic.ts)`);
    assert.equal(Object.values(SETTINGS_SCREEN).filter((x) => x === name).length, 1, `${name}-settings is the page of two games`);
    const mark = /<Stack [^\n]*data-testid=\{`\$\{screen\}(-[\w-]+)`\}>/.exec(host)?.[1];
    assert.equal(`${name}${mark}`, `${name}-settings`, `${name}-settings lost its testid`);
  });
}

test("the settings page shows the table's variant, locked, and two switches that flip what the device keeps", () => {
  assert.match(table, /<GameSettings [^\n]*variant=\{label\(variantWord\(game\.id, view\.set\)\)\} confirmOn=\{confirmOn\} onConfirm=\{flipConfirm\} floatOn=\{floatOn\} onFloat=\{flipFloat\} \/>/, "Table gives the page other values than the table's");
  assert.match(host, /<Chip on data-testid="setting-variant">\{variant\}<\/Chip>/, "the variant is not shown, or can be pressed");
  assert.match(host, /<Notice [^\n]*>\{say\("app\.settings\.lock"\)\}<\/Notice>/, "nothing says why the variant cannot be changed");
  assert.match(host, /<Row [^\n]*title=\{say\("app\.settings\.confirm"\)\}[^\n]* on=\{confirmOn\} onClick=\{onConfirm\} data-testid="switch-confirm" \/>/, "«Confirm moves» does not flip");
  assert.match(host, /<Row [^\n]*title=\{say\("app\.settings\.float"\)\}[^\n]* on=\{floatOn\} onClick=\{onFloat\} data-testid="switch-float" \/>/, "«Messages on the board» does not flip");
  assert.match(read("../../rw/blocks.tsx"), /on === undefined \? \{\} : \{ role: "switch", "aria-checked": on \}/, "a row with `on` is not a switch to a reader");
});

test("the archive's names that differ from the node's are the only differences", () => {
  const same = GAMES.filter((g) => SETTINGS_SCREEN[g.id] === g.id).length;
  assert.equal(GAMES.length, Object.keys(SETTINGS_SCREEN).length, "a game of the node has no entry, or an entry has no game");
  assert.equal(same, GAMES.length - 2, "tavli and domino are the only renamed games");
});

test("battleship-fleet: the sea board has the pill with the ships left, which turns to my sea, and the line over it", () => {
  const sea = read("./boards-sea.tsx");
  assert.match(sea, /\{fleet && <Button [^\n]*aria-pressed=\{mine\} onClick=\{\(\) => setMine\(!mine\)\} data-testid="fleet-pill">\{say\("app\.sea\.fleet_pill", \{ n: fleet\.left \}\)\}<\/Button>\}/, "the sea board lost the fleet pill");
  assert.match(sea, /\{fleet && mine && <p [^\n]*role="status" data-testid="fleet-line">\{say\("app\.sea\.fleet_line", \{ hits: fleet\.hits, total: fleet\.total \}\)\}<\/p>\}/, "the sea board lost the fleet line");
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
