// The place in depth lives in the address (owner 07.11.2026): a tail parses back, a step deeper is a new entry,
// a step up to where the entry came from is the browser's Back (so Back and the screen's «back» are one entry).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tailOf, deepPath, goDeep } from "./deep-path.ts";

type St = Record<string, unknown> | null;
function fakeHistory(start: string) {
  const stack: { path: string; state: St }[] = [{ path: start, state: null }];
  let at = 0;
  const g = globalThis as unknown as Record<string, unknown>;
  g.location = { get pathname() { return stack[at].path; } };
  g.history = {
    get state() { return stack[at].state; },
    pushState(s: St, _t: string, p: string) { stack.splice(at + 1); stack.push({ path: p, state: s }); at++; },
    replaceState(s: St, _t: string, p: string) { stack[at] = { path: p, state: s }; },
    back() { if (at > 0) at--; },
  };
  return { stack, get at() { return at; }, get path() { return stack[at].path; } };
}

const KNOWN = ["theme", "hub-security", "place-qr"] as const;

test("deep: a known tail parses back, an unknown one or another base is the front", () => {
  for (const t of KNOWN) assert.equal(tailOf(deepPath("/me", t), "/me", KNOWN), t, `tail ${t} did not parse back`);
  assert.equal(tailOf("/me/nonsense", "/me", KNOWN), null);
  assert.equal(tailOf("/me", "/me", KNOWN), null);
  assert.equal(tailOf("/meadow/theme", "/me", KNOWN), null);
  assert.equal(tailOf("/me/theme/", "/me", KNOWN), "theme");
});

test("deep: deeper pushes an entry, up to where it came from is Back, not another entry", () => {
  const h = fakeHistory("/me");
  goDeep("/me", "hub-security");
  goDeep("/me", "theme");
  assert.equal(h.path, "/me/theme");
  assert.equal(h.stack.length, 3, "each step deeper is its own entry");
  goDeep("/me", "hub-security");
  assert.equal(h.path, "/me/hub-security", "up lands on the parent");
  assert.equal(h.stack.length, 3, "up is Back: no new entry piled on");
  assert.equal(h.at, 1);
  goDeep("/me", "hub-security");
  assert.equal(h.at, 1, "the same place is no step");
});

test("deep: up after a reload (an entry with no «from») replaces, so Back does not loop into the place left", () => {
  const h = fakeHistory("/feed");
  (globalThis as unknown as { history: { pushState: (s: unknown, t: string, p: string) => void } }).history.pushState({ gate: "me", i: 0 }, "", "/me/theme");
  const below = h.at;
  goDeep("/me", "hub-security", true);
  assert.equal(h.path, "/me/hub-security");
  assert.equal(h.at, below, "up from a reloaded place piled an entry: Back would return to /me/theme");
  goDeep("/me", null, true);
  assert.equal(h.at, below, "up again piled an entry");
  assert.equal(h.path, "/me");
});
