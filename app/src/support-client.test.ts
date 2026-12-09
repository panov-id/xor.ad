// T-051.4: the support calls of the depth core (depth/core/support.ts).
// The signed Client cannot be loaded under `node --experimental-strip-types` (client.ts has a constructor parameter
// property), so the calls are written against the one door the Client has, request(method, path, body, signed),
// and a stand-in records what would go to the node; Client.supportSend/List/Seen only hand it over (client.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { supportList, supportSeen, supportSend, type Requester } from "../../depth/core/support.ts";

type Seen = { method: string; path: string; body: Record<string, unknown> | null; signed: boolean };

function door(answer: { status: number; body: unknown; retryAfter?: number }) {
  const seen: Seen[] = [];
  const requester: Requester = {
    request: (async (method: string, path: string, body?: unknown, signed = true) => {
      seen.push({ method, path, body: (body ?? null) as Record<string, unknown> | null, signed });
      return answer;
    }) as Requester["request"],
  };
  return { requester, seen };
}

test("supportSend: POST /support with body, statement and a 16-byte base64url nonce, signed", async () => {
  const { requester, seen } = door({ status: 201, body: { public_no: "ABCDEFGHJK" } });
  const a = await supportSend(requester, { body: "please look again", statement: "11111111-2222-3333-4444-555555555555" });
  assert.equal(a.status, 201);
  assert.equal(a.body.public_no, "ABCDEFGHJK");
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].path, "/support");
  assert.equal(seen[0].signed, true);
  assert.equal(seen[0].body?.body, "please look again");
  assert.equal(seen[0].body?.statement, "11111111-2222-3333-4444-555555555555");
  const nonce = String(seen[0].body?.nonce);
  assert.match(nonce, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(atob(nonce.replaceAll("-", "+").replaceAll("_", "/") + "==").length, 16);
});

test("supportSend without a statement sends none, and each call has its own nonce", async () => {
  const { requester, seen } = door({ status: 201, body: { public_no: "ABCDEFGHJK" } });
  await supportSend(requester, { body: "hello" });
  await supportSend(requester, { body: "hello" });
  assert.equal("statement" in (seen[0].body ?? {}), false);
  assert.notEqual(seen[0].body?.nonce, seen[1].body?.nonce);
});

test("supportSend: the day's limit stays an Answer: 429, retryAfter and the refusal code", async () => {
  const { requester } = door({
    status: 429, retryAfter: 3600,
    body: { error: { code: "rate_limited", message: "too many requests today", until: 1790000000 } },
  });
  const a = await supportSend(requester, { body: "again" });
  assert.equal(a.status, 429);
  assert.equal(a.retryAfter, 3600);
  assert.equal(a.body.error?.code, "rate_limited");
  assert.equal(a.body.error?.until, 1790000000);
});

test("supportList: GET /support, the array as the node gives it", async () => {
  const rows = [{ public_no: "ABCDEFGHJK", created_at: 1, body: "b", answer: "a", answered_at: 2, answer_seen: false }];
  const { requester, seen } = door({ status: 200, body: rows });
  const a = await supportList(requester);
  assert.equal(seen[0].method, "GET");
  assert.equal(seen[0].path, "/support");
  assert.equal(seen[0].body, null);
  assert.equal(seen[0].signed, true);
  assert.deepEqual(a.body, rows);
});

test("supportSeen: POST /support/:no/seen, the number encoded, signed", async () => {
  const { requester, seen } = door({ status: 204, body: null });
  const a = await supportSeen(requester, "ABCDEFGHJK");
  assert.equal(a.status, 204);
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].path, "/support/ABCDEFGHJK/seen");
  assert.equal(seen[0].signed, true);
  await supportSeen(requester, "a/b");
  assert.equal(seen[1].path, "/support/a%2Fb/seen");
});
