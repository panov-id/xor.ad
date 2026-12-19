// The page's CSP: connect-src is 'self' alone, or 'self' and the node (https and its wss twin) when the build calls one.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cspPage } from "./csp.ts";

const connect = (csp: string) => csp.split("; ").find((d) => d.startsWith("connect-src "));

test("csp: without a node connect-src is 'self' only", () => {
  assert.equal(connect(cspPage()), "connect-src 'self'");
});

test("csp: with VITE_NODE_URL connect-src has the node's origin and its wss: twin", () => {
  assert.equal(connect(cspPage("https://n1-dev.relay.panov.id")), "connect-src 'self' https://n1-dev.relay.panov.id wss://n1-dev.relay.panov.id");
  assert.equal(connect(cspPage("https://n1-dev.relay.panov.id/")), "connect-src 'self' https://n1-dev.relay.panov.id wss://n1-dev.relay.panov.id", "a path or slash is not part of an origin");
});

test("csp: the rest of the policy stays shut", () => {
  const csp = cspPage("https://n1-dev.relay.panov.id");
  assert.match(csp, /^default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; /);
  assert.match(csp, /object-src 'none'; base-uri 'none'; form-action 'self'$/);
});
