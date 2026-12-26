// newdesign4 76 spot-gone: the redesign's screen (T-090.9), its words from i18n in both languages, «Open my street» wired.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("76: the redesign's screen, its words from i18n, «Open my street» goes there from the pane and from the panel", () => {
  const f = read("./SpotGone.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotGone.tsx: the archive's drawing is back");
  assert.match(f, /<RwScreen name="spot-gone"[^>]* data-state="gone" tab="feed" sub/, "SpotGone.tsx: not the redesign's screen");
  for (const id of ["spot-gone-head", "spot-gone-hint", "spot-gone-street"]) assert.ok(f.includes(`data-testid="${id}"`), `SpotGone.tsx: no ${id}`);
  for (const k of ["title", "line_a", "line_b", "hint", "street"]) assert.ok(f.includes(`say("app.spot_gone.${k}")`), `SpotGone.tsx: app.spot_gone.${k} is not said`);
  assert.equal(f.split("onClick={onStreet}").length - 1, 2, "SpotGone.tsx: «Open my street» goes nowhere");
});

test("76: a link that did not load says so and asks again", () => {
  const f = read("./SpotLinkPage.tsx");
  assert.match(f, /link\?\.state === "failed"\) return \(\s*<SpotDoor screen="spot-gone" state="failed"/, "SpotLinkPage.tsx: no connection is called an old code");
  assert.match(f, /const again = \(\) => \{ setLink\(null\); setTries\(\(n\) => n \+ 1\); \};/, "SpotLinkPage.tsx: «Again» asks for nothing");
  assert.match(f, /\}, \[code, fetcher, tries\]\);/, "SpotLinkPage.tsx: a new try does not read the link again");
  assert.match(f, /onClick=\{again\} data-testid="retry"/, "SpotLinkPage.tsx: no «Again»");
});

test("76: every spot_gone text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "line_a", "line_b", "hint", "street"]) {
    assert.equal(i.split(`"app.spot_gone.${k}":`).length - 1, 2, `i18n.ts: app.spot_gone.${k} is not in both languages`);
  }
});

test("76: /s/<code> is a spot's link only for the node's two code shapes, and the shell opens it before any unlock", async () => {
  const { spotCodeOfPath, spotLinkOf } = await import("./spot-logic.ts");
  const live = `L-${"0123abcd-0000-4000-8000-00000000abcd"}-39113021-${"ab".repeat(16)}`;
  assert.equal(spotCodeOfPath("/s/abcdefghjk"), "abcdefghjk");
  assert.equal(spotCodeOfPath(`/s/${live}/`), live);
  for (const bad of ["/s/", "/s/short", "/s/abcdefghjk/x", "/l/abcdefghjk", "/s/%E0%A4%A", "/s/abcdefghj!k"]) assert.equal(spotCodeOfPath(bad), null, `${bad} taken as a spot's code`);
  assert.deepEqual(spotLinkOf(200, { state: "live", name: "Warehouse", ends_at: 1 }), { state: "live", name: "Warehouse", endsAt: 1 });
  assert.deepEqual(spotLinkOf(200, { state: "gone" }), { state: "gone" });
  assert.deepEqual(spotLinkOf(404, null), { state: "gone" });
  assert.deepEqual(spotLinkOf(500, { state: "live" }), { state: "failed" });
  const app = read("../shell/App.tsx");
  assert.ok(app.indexOf("spotCodeOfPath(here())") > 0 && app.indexOf("spotCodeOfPath(here())") < app.indexOf("gateScreen(here()"), "App.tsx: /s/<code> is not opened before the gate");
  assert.match(app, /case "spot-link": return <SpotLinkPage/, "App.tsx: the spot-link screen draws nothing");
  assert.match(read("../../vite.config.ts"), /"\^\/s\/":/, "vite.config.ts: /s/ is not proxied to the node");
  assert.match(read("./SpotLinkPage.tsx"), /state !== "live"\) return <SpotGone/, "SpotLinkPage.tsx: a gone code does not show 76");
  assert.match(read("./SpotLinkPage.tsx"), /<SpotScan /, "SpotLinkPage.tsx: a live code does not show 74");
});
