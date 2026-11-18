// A room whose socket closes before it opens: protocol() must reject, so a table's room tries again
// (depth/web-platform/table_room.ts awaits it before its retry). No node: a stand-in socket.
import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { Room } from "./client.ts";

class FakeSocket extends EventTarget {
  readyState = 0; protocol = "";
  onmessage: ((e: MessageEvent) => void) | null = null;
  onclose: ((e: CloseEvent) => void) | null = null;
  shut(code: number) { this.readyState = 3; this.onclose?.({ code } as CloseEvent); }
  open(proto: string) { this.readyState = 1; this.protocol = proto; this.dispatchEvent(new Event("open")); }
}

Deno.test("protocol() rejects when the socket closes before it opens", async () => {
  const s = new FakeSocket();
  const room = new Room(s as unknown as WebSocket);
  const wait = room.protocol();
  s.shut(4001);
  await assertRejects(() => wait, Error, "closed before it opened: 4001");
});

Deno.test("protocol() still answers the node's protocol once open", async () => {
  const s = new FakeSocket();
  const room = new Room(s as unknown as WebSocket);
  const wait = room.protocol();
  s.open("xor.p1");
  assertEquals(await wait, "xor.p1");
});
