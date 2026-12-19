// The page under a prefix (APP_BASE=/app/): the router reads the address without it and writes it back with it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { baseOf, installBase, stripBase, withBase } from "./base.ts";
import { tailOf } from "./shell/deep-path.ts";

test("base: vite's /app/ is the prefix /app, no base is none", () => {
  assert.equal(baseOf("/app/"), "/app");
  assert.equal(baseOf("/"), "");
  assert.equal(baseOf(undefined), "");
});

test("base: the prefix is taken off the address: /app/feed is the feed, /app/ the front", () => {
  assert.equal(stripBase("/app/feed", "/app"), "/feed");
  assert.equal(stripBase("/app/", "/app"), "/");
  assert.equal(stripBase("/app", "/app"), "/");
  assert.equal(stripBase("/application", "/app"), "/application", "only a whole segment is the prefix");
  assert.equal(stripBase("/feed", ""), "/feed", "no prefix: the address is the router's own");
  assert.equal(tailOf(stripBase("/app/me/theme", "/app"), "/me", ["theme"]), "theme", "a deep place is read under the prefix");
});

test("base: a path written to history gets the prefix once", () => {
  assert.equal(withBase("/feed", "/app"), "/app/feed");
  assert.equal(withBase("/", "/app"), "/app/");
  assert.equal(withBase("/app/feed", "/app"), "/app/feed");
  assert.equal(withBase("https://x.test/feed", "/app"), "https://x.test/feed");
  assert.equal(withBase("/feed", ""), "/feed");
});

test("base: installBase puts the prefix on pushState and replaceState, and leaves a call without a url alone", () => {
  const seen: Array<[string, unknown]> = [];
  const h = {
    pushState: (_d: unknown, _u: string, url?: string | URL | null) => { seen.push(["push", url]); },
    replaceState: (_d: unknown, _u: string, url?: string | URL | null) => { seen.push(["replace", url]); },
  };
  installBase(h, "/app");
  h.pushState(null, "", "/feed/42");
  h.replaceState(null, "", "/");
  h.replaceState({ row: 1 }, "");
  assert.deepEqual(seen, [["push", "/app/feed/42"], ["replace", "/app/"], ["replace", undefined]]);
});

test("base: without a prefix installBase changes nothing", () => {
  const push = () => {};
  const h = { pushState: push, replaceState: push };
  installBase(h, "");
  assert.equal(h.pushState, push);
});

// The wiring, read from the sources (the plain node here has no vite): the prefix, the node and the policy come from the build's variables.
import { readFileSync } from "node:fs";
const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

test("base: main.tsx installs the history wrapper before anything else; vite.config and config.ts take the build's variables", () => {
  assert.match(read("./main.tsx"), /^import "\.\/base-install\.ts";/, "main.tsx: base-install is not the first import");
  assert.match(read("./base-install.ts"), /installBase\(history\)/);
  assert.match(read("../vite.config.ts"), /base: process\.env\.APP_BASE \?\? "\/"/, "vite.config.ts: base is not APP_BASE");
  assert.match(read("../vite.config.ts"), /cspPage\(process\.env\.VITE_NODE_URL\)/, "vite.config.ts: the CSP does not take VITE_NODE_URL");
  assert.match(read("./config.ts"), /nodeBaseOf\(import\.meta\.env\.VITE_NODE_URL/, "config.ts: NODE_BASE is not from VITE_NODE_URL");
});

test("base: the router reads the address through here(), not location.pathname", () => {
  for (const f of ["./shell/App.tsx", "./shell/deep.ts", "./shell/deep-path.ts", "./shell/layers.tsx", "./screens/Feed.tsx", "./screens/tables/NewTable.tsx", "./screens/cabinet/Cabinet.tsx"])
    assert.doesNotMatch(read(f), /location\.pathname/, `${f} reads location.pathname`);
});
