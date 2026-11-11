// A step in depth must tell the shell (review panel 07.11 #12): Telegram's Back button follows `deep`, App.tsx.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { goDeep } from "./deep-path.ts";

type St = Record<string, unknown> | null;
function fakeBrowser(path: string) {
  const g = globalThis as Record<string, unknown>;
  const told: string[] = [];
  const h = { state: null as St, path,
    pushState(s: St, _t: string, p: string) { h.state = s; h.path = p; },
    replaceState(s: St, _t: string, p: string) { h.state = s; h.path = p; },
    back() { told.push("back"); } };
  g.history = h;
  Object.defineProperty(g, "location", { configurable: true, get: () => ({ pathname: h.path }) });
  g.dispatchEvent = (e: Event) => { told.push(e.type); return true; };
  return { h, told };
}

test("deep: a step deeper pushes an entry with i+1 and says «deep»", () => {
  const { h, told } = fakeBrowser("/me");
  goDeep("/me", "theme");
  assert.equal(h.path, "/me/theme");
  assert.equal((h.state as { i?: number }).i, 1, "the entry has no depth count, Telegram Back would hide");
  assert.deepEqual(told, ["deep"], "a step deeper did not say «deep»");
});

test("deep: up from a reloaded entry replaces it and says «deep»", () => {
  const { h, told } = fakeBrowser("/me/theme");
  goDeep("/me", null, true);
  assert.equal(h.path, "/me");
  assert.deepEqual(told, ["deep"], "a step up did not say «deep»");
});

test("deep: App.tsx makes Telegram Back follow «deep» and popstate", () => {
  const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.match(app, /addEventListener\("deep", follow\)/, "App.tsx does not listen to «deep»");
  assert.match(app, /const follow = \(\) => telegramBack\(/, "the «deep» listener does not move Telegram Back");
});
