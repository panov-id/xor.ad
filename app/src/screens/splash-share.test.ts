// The splash's «share» gives the app's address (origin + base), not the landing's root.
import { test } from "node:test";
import assert from "node:assert/strict";
import { shareSplash } from "./splash-logic.ts";

const origin = "https://xor.ad", base = "/app";

test("a share sheet gets origin + base + /", async () => {
  const seen: { title?: string; url: string }[] = [];
  const r = await shareSplash({ origin, base, title: "sosed", share: async (d) => { seen.push(d); } });
  assert.deepEqual(seen, [{ title: "sosed", url: "https://xor.ad/app/" }]);
  assert.deepEqual(r, { kind: "shared", url: "https://xor.ad/app/" });
});

test("a closed share sheet is not an error", async () => {
  const r = await shareSplash({ origin, base, share: async () => { throw new Error("AbortError"); } });
  assert.equal(r.kind, "shared");
});

test("no share sheet: the clipboard gets origin + base + /, kind copied", async () => {
  const got: string[] = [];
  const r = await shareSplash({ origin, base, clipboard: { writeText: async (s) => { got.push(s); } } });
  assert.deepEqual(got, ["https://xor.ad/app/"]);
  assert.deepEqual(r, { kind: "copied", url: "https://xor.ad/app/" });
});

test("no clipboard, or a refusal: manual, with the address", async () => {
  assert.deepEqual(await shareSplash({ origin, base }), { kind: "manual", url: "https://xor.ad/app/" });
  const r = await shareSplash({ origin, base, clipboard: { writeText: async () => { throw new Error("denied"); } } });
  assert.deepEqual(r, { kind: "manual", url: "https://xor.ad/app/" });
});

test("empty base: one slash, no doubling", async () => {
  const r = await shareSplash({ origin: "https://xor.ad/", base: "" });
  assert.equal(r.url, "https://xor.ad/");
});
