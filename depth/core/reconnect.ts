// What a closed conversation socket means for the client (protocol §4.4).
//
// Until 2026-09-24 depth acted on 4003 alone, and every other close left the
// room silently dead: the node closes every room with 1001 when it stops
// (relay/node/src/main.ts), so a restart of the node ended every open
// conversation on the screen without a word.
//
// 1006 is not in the protocol's table: it is what a client sees when the line
// dropped with no close frame at all — the network, not the node, and the
// same answer as 1001.

// "moved": 4002, the identity left this device (a move) — the room is dead for
// good and so is every other; "update": 4004, the node no longer speaks this
// protocol version. Each has a screen of its own (depth/ink/screens/closed.ts).
export type CloseAction = "over" | "reconnect" | "stay" | "moved" | "update";

export const BUSY = 4008;
// The attempt after a close: a busy node is met at the cap, never at once, and a
// room that opened but closed before its first frame does not start over at one
// second — the node's 4008 comes right after the open (review panel 17.11.2026).
export function nextAttempt(attempt: number, code: number): number {
  return code === BUSY ? Math.max(attempt, 5) : attempt;
}

export function afterClose(code: number): CloseAction {
  if (code === 4003) return "over";
  // 4001: the ticket went stale; a new one is taken on the way back in.
  if (code === 1001 || code === 1011 || code === 1006 || code === 4001) return "reconnect";
  // 4008: the identity holds too many sockets (security plan row 11, 17.11.2026).
  // Not "stay": that left the room silently dead. Back in after the longest wait.
  if (code === BUSY) return "reconnect";
  if (code === 4002) return "moved";
  if (code === 4004) return "update";
  // 1000 is one's own close; 4005 (a seat) has no table to lose yet.
  return "stay";
}

// A second, doubling to half a minute, each drawn between half and all of it:
// a node back from a restart is not met by every room in the same instant.
const BASE_MS = 1000;
const CAP_MS = 30_000;

export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const full = Math.min(CAP_MS, BASE_MS * 2 ** Math.max(0, attempt));
  return Math.round(full / 2 + (full / 2) * random());
}
