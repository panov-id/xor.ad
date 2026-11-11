// The two codes of a spot (lib/spot_code.ts): the paper one is random letters
// from an alphabet with no look-alikes; the live one is an HMAC over the spot
// id and a 45-second window, good for its own window and the one before it,
// nothing stored. No database here.

import { assert, assertEquals, assertMatch } from "jsr:@std/assert@1";

Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", await Deno.makeTempDir());
Deno.env.set("SESSION_SECRET", "spot-code-secret");
Deno.env.set("NODE_ENV_NAME", "test");
Deno.env.set("MAIL_TRANSPORT", "none");
Deno.env.set("VAULT_SHARE_KEY", "spot-code-vault-key");

const codes = await import("../src/lib/spot_code.ts");
const { liveCode, newPaperCode, parseCode, PAPER_CODE, PAPER_CODE_LENGTH, WINDOW_SECONDS, windowOf } = codes;

const SPOT = "0f0e0d0c-0b0a-4908-8706-050403020100";
const at = (offsetSeconds: number, from = new Date()) => new Date(from.getTime() + offsetSeconds * 1000);

Deno.test("a paper code is ten letters from the alphabet with no 0/O, 1/I/L, and two draws differ", () => {
  const a = newPaperCode();
  const b = newPaperCode();
  assertEquals(a.length, PAPER_CODE_LENGTH);
  assertMatch(a, PAPER_CODE);
  assertMatch(b, PAPER_CODE);
  assert(!/[0oO1iIlL]/.test(a + b), `look-alikes drawn: ${a} ${b}`);
  assert(a !== b);
});

Deno.test("a paper code parses as paper, trimmed; one letter short or outside the alphabet is bad", async () => {
  const code = newPaperCode();
  assertEquals(await parseCode(`  ${code}\n`), { kind: "paper", code });
  assertEquals(await parseCode(code.slice(1)), { kind: "bad" });
  assertEquals(await parseCode(code.slice(1) + "0"), { kind: "bad" });
  assertEquals(await parseCode(""), { kind: "bad" });
});

Deno.test("the live code of this window and of the one before pass; two windows back and the next one do not", async () => {
  const now = new Date();
  const current = await liveCode(SPOT, now);
  assert(current, "the node has a key, a code must come out");
  assertEquals(current.expires_at, (windowOf(now) + 1) * WINDOW_SECONDS);
  assert(current.expires_at * 1000 > now.getTime());
  assertEquals(await parseCode(current.code, now), { kind: "live", spotId: SPOT });

  const previous = await liveCode(SPOT, at(-WINDOW_SECONDS, now));
  assertEquals(await parseCode(previous!.code, now), { kind: "live", spotId: SPOT });

  const older = await liveCode(SPOT, at(-2 * WINDOW_SECONDS, now));
  assertEquals(await parseCode(older!.code, now), { kind: "bad" });

  const future = await liveCode(SPOT, at(WINDOW_SECONDS, now));
  assertEquals(await parseCode(future!.code, now), { kind: "bad" });
});

Deno.test("a tampered live code is bad: a flipped digest, another spot id with the same digest, a window moved by one", async () => {
  const now = new Date();
  const good = (await liveCode(SPOT, now))!.code;
  const [, id, window, mac] = /^L-(.{36})-(\d+)-([0-9a-f]{32})$/.exec(good)!;
  const flipped = mac.slice(0, -1) + (mac.endsWith("0") ? "1" : "0");
  assertEquals(await parseCode(`L-${id}-${window}-${flipped}`, now), { kind: "bad" });
  const otherSpot = "ffffffff-ffff-4fff-8fff-ffffffffffff";
  assertEquals(await parseCode(`L-${otherSpot}-${window}-${mac}`, now), { kind: "bad" });
  assertEquals(await parseCode(`L-${id}-${Number(window) - 1}-${mac}`, now), { kind: "bad" });
  assertEquals(await parseCode(`L-${id}-${window}-${mac.toUpperCase()}`, now), { kind: "bad" });
});

Deno.test("two spots in one window get different codes, and one spot's code changes with the window", async () => {
  const now = new Date();
  const a = (await liveCode(SPOT, now))!.code;
  const b = (await liveCode("ffffffff-ffff-4fff-8fff-ffffffffffff", now))!.code;
  const later = (await liveCode(SPOT, at(WINDOW_SECONDS, now)))!.code;
  assert(a !== b);
  assert(a !== later);
});
