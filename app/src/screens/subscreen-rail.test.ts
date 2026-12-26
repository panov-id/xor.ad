// T-067.2: on the tablet (820) the spot's and the lost's sub-screens draw the archive's narrow nav (RailTablet) on the left, as the
// tablet sheets do (docs/newdesign4/kit/.../tablet-kypros-day 063, 069-078). Checked on the source: scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// T-090: a flyer's page (LostScan) opens with no seat, so it has no menu.
// T-090.9: the spots' screens are the redesign's; their menu (the bar's place empty on a phone, the rail at 820, the column at 1440) is RwScreen's
for (const name of ["SpotLive", "SpotNew", "SpotFeed", "SpotPin", "SpotGone", "SpotMine", "SpotPoster", "LostPrint", "LostOpen", "LostFound", "Offer"]) {
  test(`${name}: the redesign's menu with the street lit, inside the section`, () => {
    const src = readFileSync(new URL(`./${name}.tsx`, import.meta.url), "utf8");
    assert.match(src, /<RwScreen name="[a-z-]+"[^>]* tab="feed" sub\b/, `${name}.tsx: no menu, 820 and 1440 would lose the way to the sections`);
    assert.doesNotMatch(src, /<Rail(Tablet)? /, `${name}.tsx draws the old rail beside the new menu`);
  });
}
