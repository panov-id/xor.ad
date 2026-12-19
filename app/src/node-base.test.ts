// The node the page calls: VITE_NODE_URL when the build has one, else the page's own origin.
import assert from "node:assert/strict";
import { test } from "node:test";
import { nodeBaseOf } from "./node-base.ts";

test("node base: VITE_NODE_URL is the base, with one trailing slash", () => {
  assert.equal(nodeBaseOf("https://n1-dev.relay.panov.id", "https://dev.sosed.panov.id"), "https://n1-dev.relay.panov.id/");
  assert.equal(nodeBaseOf("https://n1-dev.relay.panov.id//", "https://dev.sosed.panov.id"), "https://n1-dev.relay.panov.id/");
});

test("node base: without the variable the page's own origin, as before", () => {
  assert.equal(nodeBaseOf(undefined, "http://localhost:5174"), "http://localhost:5174/");
  assert.equal(nodeBaseOf("  ", "http://localhost:5174"), "http://localhost:5174/");
});
