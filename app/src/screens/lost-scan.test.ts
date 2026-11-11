// newdesign4 69 lost-scan: a lost notice's page at /l/<id> for whoever scanned the flyer — no seat, the node's page answer, an anonymous mark.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lostIdOfPath, lostPageOf, markAnonymously, readLostPage } from "./lost-logic.ts";

const ID = "0193c1aa-0000-7000-8000-00000000abcd";

test("69: /l/<uuid> is a lost page, anything else is not", () => {
  assert.equal(lostIdOfPath(`/l/${ID}`), ID);
  assert.equal(lostIdOfPath(`/l/${ID}/`), ID);
  for (const p of ["/l/", "/l/abc", `/l/${ID}/seen`, `/o/${ID}`, `/l/${ID}x`]) assert.equal(lostIdOfPath(p), null, p);
});

test("69: the node's page answers, as relay/node/src/routes/lost.ts page() sends them", () => {
  assert.deepEqual(lostPageOf(200, { id: ID, state: "live", text: "Grey cat. Answers to Mitsos.", expires_at: 1, marks: 3 }), { state: "live", text: "Grey cat. Answers to Mitsos.", marks: 3 });
  assert.deepEqual(lostPageOf(200, { id: ID, state: "found" }), { state: "found" });
  assert.deepEqual(lostPageOf(200, { id: ID, state: "gone" }), { state: "gone" });
  assert.deepEqual(lostPageOf(404, { error: { code: "not_found", message: "no such page" } }), { state: "gone" });
  assert.deepEqual(lostPageOf(503, { error: { code: "unavailable" } }), { state: "failed" });
  assert.deepEqual(lostPageOf(429, null), { state: "failed" });
  assert.deepEqual(lostPageOf(200, { state: "live" }), { state: "failed" }, "a live page without its text is not shown");
});

test("69: the page and the mark go to the node's /l/ routes, unsigned", async () => {
  const seen: { url: string; init?: RequestInit }[] = [];
  const f = (async (url: string, init?: RequestInit) => { seen.push({ url, init }); return new Response(JSON.stringify({ ok: true }), { status: 200 }); }) as unknown as typeof fetch;
  await readLostPage("http://n/", ID, f);
  const a = await markAnonymously("http://n", ID, { where: "by the kiosk", when: "15m" }, f);
  assert.equal(seen[0].url, `http://n/l/${ID}`);
  assert.equal(seen[1].url, `http://n/l/${ID}/seen`);
  assert.equal(seen[1].init?.method, "POST");
  assert.deepEqual(JSON.parse(String(seen[1].init?.body)), { where: "by the kiosk", when: "15m" });
  assert.ok(!JSON.stringify(seen[1].init?.headers ?? {}).toLowerCase().includes("authorization"), "the anonymous mark carries no signature");
  assert.equal(a.status, 200);
});

test("69: the shell opens /l/<id> before any unlock, the dev proxy serves it, the archive's sample is gone", () => {
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  const lost = app.indexOf("lostIdOfPath(location.pathname)"), grace = app.indexOf("unlockByGrace(record)"), gate = app.indexOf("const to = gateScreen(location.pathname");
  assert.ok(lost > grace && lost < gate, "App.tsx: /l/<id> is not opened before the gate");
  assert.match(app, /case "lost-page": return <LostScan /);
  assert.match(readFileSync(new URL("../../vite.config.ts", import.meta.url), "utf8"), /"\^\/l\/": \{/, "vite.config.ts: no /l/ proxy to the node");
  for (const w of ["", "-tablet", "-laptop"]) {
    const g = readFileSync(new URL(`../nd4/screens/lost-scan${w}.gen.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(g, /Mitsos|Molos|seen by neighbours · 3|>9:40</, `lost-scan${w}: the archive's sample is written in`);
    for (const id of ["scan-head", "scan-seen-here", "scan-open", "scan-seen-count"]) assert.ok(g.includes(`data-testid="${id}"`), `lost-scan${w}: no ${id}`);
  }
});

test("69: a bad escape in /l/<id> is no notice's link, it does not throw in the boot (review-panel 09.11)", async () => {
  const { lostIdOfPath } = await import("./lost-logic.ts");
  assert.equal(lostIdOfPath("/l/%E0%A4%A"), null);
  assert.equal(lostIdOfPath("/l/0123abcd-0000-4000-8000-00000000abcd"), "0123abcd-0000-4000-8000-00000000abcd");
});
