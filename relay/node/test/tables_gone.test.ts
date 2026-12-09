// Screen 96 (owner 12.11.2026 «Таймер на узле»): one of two players stands up mid-game; the game waits two minutes,
// the board says who stepped away and until when; back in time they sit on their own seat and play on, not back —
// the one who stayed wins. Harness: tables_confirm.test.ts's.

import { assert, assertEquals } from "jsr:@std/assert@1";

if (!Deno.env.get("DATABASE_URL")) {
  throw new Error("DATABASE_URL is not set — run through scripts/run-relay-database-tests.sh");
}

const storageDir = await Deno.makeTempDir();
Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", storageDir);
Deno.env.set("SESSION_SECRET", "tables-gone-secret");
Deno.env.set("NODE_ENV_NAME", "test");
Deno.env.set("MAIL_TRANSPORT", "none");
Deno.env.set("ORIGIN_TOKEN", "tables-gone-origin");
Deno.env.set("VAULT_SHARE_KEY", "tables-gone-vault");
Deno.env.set(
  "BRANDS",
  JSON.stringify([{ key: "alpha", name: "Alpha", domain: "alpha.test", from: "a <a@alpha.test>" }]),
);

const { match } = await import("../src/lib/router.ts");
const database = await import("../src/lib/db.ts");
const auth = await import("../src/lib/identity_auth.ts");
await import("../src/routes/identity.ts");
await import("../src/routes/tables.ts");
// The first mover is drawn (T-048); this suite expects seat 1 first (order [1, 2]), so the draw is pinned to index 0.
(await import("../src/lib/tables_engine.ts")).setPick(() => 0);
await import("../src/routes/blocks.ts");
await import("../src/routes/hidden.ts");
await import("../src/routes/away.ts");
await import("../src/routes/feed.ts");
// The rooms' listeners, once and before any test: started inside one, they
// count as that test's leak (as session_freeze.test.ts does).
await (await import("../src/chat/relay.ts")).listenForRooms();

const KEY_ID = "ak_pub_tablesgone0000001";
await database.queryOrThrow(
  `INSERT INTO brands (key, name, domain, sender, upper)
     VALUES ('alpha', 'Alpha', 'alpha.test', 'a <a@alpha.test>', 'ALPHA')
     ON CONFLICT (key) DO NOTHING`,
);
await database.queryOrThrow(
  `INSERT INTO api_keys (id, brand, origins) VALUES ($1, 'alpha', '{}') ON CONFLICT (id) DO NOTHING`,
  [KEY_ID],
);

const P256 = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIGN = { name: "ECDSA", hash: "SHA-256" } as const;
let addresses = 0;
const nextAddress = () => `198.51.100.${++addresses % 250}`;

async function call(method: string, path: string, init: { body?: unknown; headers?: Record<string, string> } = {}) {
  const url = new URL(`https://relay.test${path}`);
  const found = match(method, url.pathname);
  assert(found, `no route for ${method} ${url.pathname}`);
  const raw = init.body === undefined ? undefined : JSON.stringify(init.body);
  const response = await found.h({
    req: new Request(url, {
      method,
      headers: {
        "x-protocol-version": String(auth.PROTOCOL_MAJOR),
        "x-origin-token": "tables-gone-origin",
        "x-client-ip": nextAddress(),
        ...(raw === undefined ? {} : { "content-type": "application/json" }),
        ...(init.headers ?? {}),
      },
      body: raw,
    }),
    params: found.params,
    url,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

type Person = { identity_id: string; session_id: string; pair: CryptoKeyPair };

async function signed(who: Person, method: string, path: string, body?: unknown) {
  const raw = body === undefined ? new Uint8Array() : new TextEncoder().encode(JSON.stringify(body));
  const time = Math.floor(Date.now() / 1000);
  const target = new URL(`https://relay.test${path}`);
  const payload = auth.signedPayload(method, auth.signedAuthority(target), auth.signedPath(target), await auth.sha256hex(raw), time);
  const signature = new Uint8Array(await crypto.subtle.sign(SIGN, who.pair.privateKey, new TextEncoder().encode(payload)));
  return await call(method, path, {
    body,
    headers: {
      "x-identity-session": who.session_id,
      "x-identity-time": String(time),
      "x-identity-sign": auth.bytesToBase64url(signature),
    },
  });
}

async function person(age = 30): Promise<Person> {
  const pair = await crypto.subtle.generateKey(P256, true, ["sign", "verify"]);
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
  const answer = await call("POST", "/identities", {
    headers: { "x-api-key": KEY_ID },
    body: {
      sign_pub: auth.bytesToBase64url(spki),
      wrap_pub: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(91))),
      name: "Аня",
      age,
      auth_hash: await auth.sha256hex(crypto.getRandomValues(new Uint8Array(32))),
      share: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(32))),
      recovery_lookup_id: crypto.randomUUID(),
    },
  });
  assertEquals(answer.status, 200, `the registration failed: ${JSON.stringify(answer.body)}`);
  const created = answer.body as { identity_id: string; session_id: string };
  const confirmed = await signed({ ...created, pair }, "POST", "/recovery/confirm", {
    recovery_wrapped_key: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(48))),
  });
  assertEquals(confirmed.status, 204);
  return { ...created, pair };
}

const nonce = () => auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(16)));
const setUp = (who: Person, n = nonce()) =>
  signed(who, "POST", "/tables", { class: "grid", set: "checkers", seats: 2, lat: 52.52, lon: 13.4, area_radius: 1000, nonce: n });

// Two playing at a fresh table: A sets it up, B sits and applies, A opens the
// first round alone and B takes the free place.
async function game(): Promise<{ a: Person; b: Person; id: string }> {
  const a = await person();
  const b = await person();
  const made = await setUp(a);
  assertEquals(made.status, 201, JSON.stringify(made.body));
  const id = made.body.id as string;
  assertEquals((await signed(b, "POST", `/tables/${id}/seat`)).body, { seat: 2 });
  assertEquals((await signed(b, "POST", `/tables/${id}/lines`, { kind: "application", text: "возьмите" })).status, 200);
  const round = await signed(a, "POST", `/tables/${id}/proposals`, { kind: "rematch" });
  assertEquals(round.status, 200, JSON.stringify(round.body));
  return { a, b, id };
}

const { settleGone } = await import("../src/lib/tables.ts");
type BoardG = { over: boolean; winners: number[] | null; state: { order: number[]; gone?: { seat: number; until: number } } };
const boardG = async (who: Person, id: string) => (await signed(who, "GET", `/tables/${id}`)).body.board as BoardG;

Deno.test("screen 96: a player of two stands up, the board says so with two minutes, and back in time they play on their seat", async () => {
  const { a, b, id } = await game();
  const before = Math.floor(Date.now() / 1000);
  assertEquals((await signed(b, "DELETE", `/tables/${id}/seat`)).status, 204);
  const left = await boardG(a, id);
  assertEquals(left.over, false, "the game ended at once, there was no waiting");
  assertEquals(left.state.gone?.seat, 2, "the board does not say seat 2 stepped away");
  const u = left.state.gone!.until;
  assert(u >= before + 115 && u <= before + 125, `until ${u} is not two minutes from ${before}`);
  assert(!JSON.stringify(left).includes(b.identity_id), "the board names the identity of the one who stepped away");
  assertEquals((await signed(b, "POST", `/tables/${id}/seat`)).body, { seat: 2 }, "back in time, not on their own seat");
  const back = await boardG(a, id);
  assertEquals(back.state.gone, undefined, "still marked gone after coming back");
  assertEquals(back.state.order, [1, 2], "the one back is not in the game");
});

Deno.test("screen 96: not back in two minutes — the game is over and the one who stayed won", async () => {
  const { a, b, id } = await game();
  assertEquals((await signed(b, "DELETE", `/tables/${id}/seat`)).status, 204);
  await database.queryOrThrow(`UPDATE table_games SET state = jsonb_set(state, '{gone,until}', '1') WHERE table_id = $1 AND ended_at IS NULL`, [id]);
  assert((await settleGone()) >= 1, "nothing was settled");
  const end = await boardG(a, id);
  assertEquals(end.over, true, "the game is not over");
  assertEquals(end.winners, [1], "the one who stayed did not win");
  const late = await signed(b, "POST", `/tables/${id}/seat`);
  assertEquals(late.status, 200);
  assert(late.body.seat !== 2, "late, yet back on the old seat");
});
