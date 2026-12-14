// T-067.2: on the tablet (820) the spot's and the lost's sub-screens draw the archive's narrow nav (RailTablet) on the left, as the
// tablet sheets do (docs/newdesign4/kit/.../tablet-kypros-day 063, 069-078). Checked on the source: scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const SCREENS = ["SpotLive", "SpotNew", "SpotScan", "SpotFeed", "SpotPin", "SpotGone", "SpotMine", "LostScan", "LostFound", "Offer"];

for (const name of SCREENS) {
  test(`${name}: on the tablet the screen draws RailTablet (active: the place tab, as on the sheet)`, () => {
    const src = readFileSync(new URL(`./${name}.tsx`, import.meta.url), "utf8");
    assert.match(src, /import \{[^}]*\bRailTablet\b[^}]*\} from "\.\.\/shell\/TabBar"/, `${name}.tsx does not import RailTablet from shell/TabBar`);
    assert.match(src, /\{wide === "tablet" && <RailTablet active="feed" \/>\}/, `${name}.tsx draws no RailTablet on the tablet: 820 would lose the nav the tablet sheet has`);
    // inside the screen's own <main>, before the drawing, and only the tablet's: the phone and the laptop keep theirs
    const main = src.search(/<main [^>]*className="k-screen nd-screen"/);
    const rail = src.search(/<RailTablet /);
    assert.ok(main >= 0 && rail > main, `${name}.tsx: RailTablet must sit inside the screen's <main className="k-screen nd-screen">`);
    assert.doesNotMatch(src, /<Rail active=/, `${name}.tsx must not draw the laptop's Rail: only 820 changes`);
  });
}
