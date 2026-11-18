// storage.exists on Bunny (review panel 17.11.2026, security plan row 8): only a 404 is "absent".
// A 5xx read as absent let the panel's create (routes/admin.ts) overwrite an operator while the
// storage was unwell. fetch is replaced: nothing leaves the test.
import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { config } from "../src/config.ts";
import { exists } from "../src/lib/storage.ts";

Deno.test("exists: 200 is there, 404 is absent, any other answer is an error, not absent", async () => {
  const saved = { storage: config.storage, fetch: globalThis.fetch };
  (config as { storage: unknown }).storage = { ...config.storage, transport: "bunny", zone: "z", key: "k", host: "storage.invalid" };
  let status = 200;
  globalThis.fetch = (() => Promise.resolve(new Response(null, { status }))) as typeof fetch;
  try {
    assertEquals(await exists("a.json"), true);
    status = 404;
    assertEquals(await exists("a.json"), false);
    for (status of [500, 503, 401]) {
      await assertRejects(() => exists("a.json"), Error, String(status), `a ${status} read as "absent"`);
    }
  } finally {
    (config as { storage: unknown }).storage = saved.storage;
    globalThis.fetch = saved.fetch;
  }
});
