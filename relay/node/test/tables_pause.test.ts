// Screens 97/98 (owner 12.11.2026 «Как в архиве»): a pause every player agrees to stops the turn's clock for up to
// thirty minutes; a player resumes it, or the sweep does when the time is out; nobody agreeing in time leaves no
// spectator behind. The board counts lapsed turns by seat (97 «1 of 3 passes»). Harness: tables_gone.test.ts's.

import { assert, assertEquals } from "jsr:@std/assert@1";

if (!Deno.env.get("DATABASE_URL")) {
  throw new Error("DATABASE_URL is not set — run through scripts/run-relay-database-tests.sh");
}

const storageDir = await Deno.makeTempDir();
Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", storageDir);
Deno.env.set("SESSION_SECRET", "tables-pause-secret");
Deno.env.set("NODE_ENV_NAME", "test");
Deno.env.set("MAIL_TRANSPORT", "none");
Deno.env.set("ORIGIN_TOKEN", "tables-pause-origin");
Deno.env.set("VAULT_SHARE_KEY", "tables-pause-vault");
Deno.env.set(
  "BRANDS",
  JSON.stringify([{ key: "alpha", name: "Alpha", domain: "alpha.test", from: "a <a@alpha.test>" }]),
);

const { match } = await import("../src/lib/router.ts");
const database = await import("../src/lib/db.ts");
const auth = await import("../src/lib/identity_auth.ts");
await import("../src/routes/identity.ts");
await import("../src/routes/tables.ts");
await import("../src/routes/blocks.ts");
await import("../src/routes/hidden.ts");
await import("../src/routes/away.ts");
await import("../src/routes/feed.ts");
// The rooms' listeners, once and before any test: started inside one, they
// count as that test's leak (as session_freeze.test.ts does).
await (await import("../src/chat/relay.ts")).listenForRooms();

const KEY_ID = "ak_pub_tablespause000001";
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
        "x-origin-token": "tables-pause-origin",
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

const { resumePaused, applyOverdue } = await import("../src/lib/tables.ts");
type BoardP = { expires_at: number | null; state: { paused?: { by: number; until: number }; passes?: Record<string, number> } };
const boardOf = async (who: Person, id: string) => (await signed(who, "GET", `/tables/${id}`)).body.board as BoardP;
const pendingId = async (who: Person, id: string) => ((await signed(who, "GET", `/tables/${id}`)).body.board as { pending: { id: string } }).pending.id;

Deno.test("screen 98: a pause both agree to stops the clock for thirty minutes, and a player resumes it", async () => {
  const { a, b, id } = await game();
  const before = Math.floor(Date.now() / 1000);
  assertEquals((await signed(a, "POST", `/tables/${id}/proposals`, { kind: "pause" })).status, 200);
  assert((await boardOf(a, id)).state.paused === undefined, "paused before the other agreed");
  const pid = await pendingId(b, id);
  assertEquals((await signed(b, "POST", `/tables/${id}/proposals/${pid}`, { answer: "accept" })).body, { state: "paused" });
  const p = await boardOf(b, id);
  assertEquals(p.state.paused?.by, 1, "the board does not say who paused");
  const u = p.state.paused!.until;
  assert(u >= before + 1795 && u <= before + 1805, `until ${u} is not thirty minutes from ${before}`);
  assertEquals(p.expires_at, null, "the turn's clock still runs while paused");
  assertEquals((await signed(b, "POST", `/tables/${id}/proposals`, { kind: "resume" })).body, { state: "resumed" });
  const r = await boardOf(a, id);
  assertEquals(r.state.paused, undefined, "still paused after resume");
  assert(r.expires_at !== null, "the clock did not start again");
});

Deno.test("screen 98: a pause past its time resumes by the sweep; one nobody agreed to makes no spectator", async () => {
  const { a, b, id } = await game();
  assertEquals((await signed(a, "POST", `/tables/${id}/proposals`, { kind: "pause" })).status, 200);
  await database.queryOrThrow(`UPDATE table_games SET pending = jsonb_set(pending, '{until}', '1') WHERE table_id = $1 AND ended_at IS NULL`, [id]);
  await database.transaction((run) => applyOverdue(run, id));
  const seats = await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL`, [id]);
  assertEquals(seats[0].n, 2, "a pause nobody answered made a spectator");
  assertEquals((await signed(a, "POST", `/tables/${id}/proposals`, { kind: "pause" })).status, 200);
  assertEquals((await signed(b, "POST", `/tables/${id}/proposals/${await pendingId(b, id)}`, { answer: "accept" })).body, { state: "paused" });
  await database.queryOrThrow(`UPDATE table_games SET state = jsonb_set(state, '{paused,until}', '1') WHERE table_id = $1 AND ended_at IS NULL`, [id]);
  assert((await resumePaused()) >= 1, "the sweep resumed nothing");
  assertEquals((await boardOf(a, id)).state.paused, undefined, "still paused past thirty minutes");
});

Deno.test("screen 97: the board counts lapsed turns by seat", async () => {
  const { a, id } = await game();
  await database.queryOrThrow(`UPDATE table_games SET turn_due = now() - interval '1 second' WHERE table_id = $1 AND ended_at IS NULL`, [id]);
  await database.transaction((run) => applyOverdue(run, id));
  const passes = (await boardOf(a, id)).state.passes ?? {};
  assertEquals(Object.values(passes), [1], "the board does not count the lapsed turn");
});
