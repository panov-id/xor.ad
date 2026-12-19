// A log line copied into storage is fire-and-forget in production, but a test
// must not leave that write running into the next one: Deno's leak sanitizer
// reports it there as "An async operation to write a file was started before the
// test, but completed during the test", on a test that did nothing. The suite()
// wrapper waits for storage writes after each body (test/support/config_env.ts).
//
// The suites run shuffled (deno.json), so no test can count on who follows it.
// Every test here therefore does both jobs: it spends time first, which is where
// a write left by the test before it would complete, and then logs and returns at
// once, leaving its own writes for the test after it. Whichever order is drawn,
// all but the first test fail if the wrapper does not wait.
import { recordAuditEvent } from "../src/lib/audit.ts";
import { log } from "../src/lib/log.ts";
import { scopedForBrand } from "../src/lib/scoped_storage.ts";
import { suite } from "./support/config_env.ts";

const dir = Deno.makeTempDirSync({ prefix: "log-persist-settle-" });
const configured = suite({ STORAGE_TRANSPORT: "fs", STORAGE_DIR: dir });

globalThis.addEventListener("unload", () => Deno.removeSync(dir, { recursive: true }));

async function spendTimeThenLog(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 50));
  const original = console.error;
  console.error = () => {};
  try {
    // Up to the in-flight ceiling, so writes are still running when the body
    // returns, however fast the disk is.
    for (let i = 0; i < 32; i++) log("error", "persist settle probe", { i });
  } finally {
    console.error = original;
  }
}

for (const n of [1, 2, 3]) {
  configured(`a test that logs an error ends with the copy written (${n})`, spendTimeThenLog);
}

// Writes that are not log copies: the audit trail and the public sinks (pageview,
// csp_report, client_error) all put to storage without awaiting it. The wrapper
// waits on storage itself, not on the log's own list, so these end inside their
// own test too.
async function spendTimeThenWriteUnawaited(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 50));
  for (let i = 0; i < 32; i++) {
    recordAuditEvent({ action: "settle.probe", actor: { email: "a@b.c", role: "admin", brand: null } });
    scopedForBrand(null).put(`settle-probe/${crypto.randomUUID()}.json`, { i }).catch(() => {});
  }
}

for (const n of [1, 2, 3]) {
  configured(`a test that writes to storage without awaiting ends with the write done (${n})`, spendTimeThenWriteUnawaited);
}
