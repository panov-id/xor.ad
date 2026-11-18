// The close codes of protocol §4.4, and the pause before coming back.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { afterClose, nextAttempt, reconnectDelay } from "./reconnect.ts";

Deno.test("each close code gets the protocol's answer", () => {
  assertEquals(afterClose(4003), "over");
  for (const code of [1001, 1011, 1006, 4001]) assertEquals(afterClose(code), "reconnect", `code ${code}`);
  assertEquals(afterClose(4002), "moved", "a move must end every room, not leave it silent");
  assertEquals(afterClose(4004), "update", "an unsupported protocol must call for an update");
  for (const code of [1000, 4005]) assertEquals(afterClose(code), "stay", `code ${code}`);
});

Deno.test("the pause doubles to a ceiling, and never lands everyone at once", () => {
  assertEquals(reconnectDelay(0, () => 0), 500);
  assertEquals(reconnectDelay(0, () => 1), 1000);
  assertEquals(reconnectDelay(3, () => 1), 8000);
  assertEquals(reconnectDelay(40, () => 1), 30_000, "the pause has no ceiling");
  assertEquals(reconnectDelay(40, () => 0), 15_000);
  const spread = new Set(Array.from({ length: 20 }, () => reconnectDelay(2)));
  assert(spread.size > 1, "every room would come back in the same instant");
});

// Security plan row 11 (17.11.2026): 4008 (too many sockets) reconnects, at the
// longest wait, instead of leaving the room silently dead.
Deno.test("4008 reconnects, and at the cap rather than at once", () => {
  assertEquals(afterClose(4008), "reconnect", "a busy close left the room dead");
  assertEquals(nextAttempt(0, 4008), 5, "a busy close was retried at the first step");
  assertEquals(nextAttempt(7, 4008), 7);
  assertEquals(nextAttempt(2, 1006), 2, "an ordinary drop was pushed to the cap");
});
