// A table opened for a time (screen 85, owner 12.11.2026 «Срок на узле»): POST /tables `open_for`,
// the view gives `open_until`, the sweeper stands everyone up and closes it.
// (harness from tables_solo.test.ts) Playing alone while waiting (chat spec §6.2, owner's decision 2026-10-25):
// the table's player marks "playing alone", neighbours see `solo` in the list,
// a neighbour sits down and applies, and the round that starts clears the mark.
// The node keeps the moment only — no puzzle, no position. The harness is
// tables_confirm.test.ts's: people through the routes.

import { assert, assertEquals } from "jsr:@std/assert@1";

if (!Deno.env.get("DATABASE_URL")) {
  throw new Error("DATABASE_URL is not set — run through scripts/run-relay-database-tests.sh");
}

const storageDir = await Deno.makeTempDir();
Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", storageDir);
Deno.env.set("SESSION_SECRET", "tables-open-secret");
Deno.env.set("NODE_ENV_NAME", "test");
Deno.env.set("MAIL_TRANSPORT", "none");
Deno.env.set("ORIGIN_TOKEN", "tables-open-origin");
Deno.env.set("VAULT_SHARE_KEY", "tables-open-vault");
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
await (await import("../src/chat/relay.ts")).listenForRooms();

const KEY_ID = "ak_pub_tablesopen000001";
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
        "x-origin-token": "tables-open-origin",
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
// A lat of its own per test, so another test's tables do not crowd the list.
let spot = 0;
async function table(who: Person, extra: Record<string, unknown> = {}): Promise<{ id: string; lat: number }> {
  const lat = 40 + (++spot) / 10 + Math.random() / 100;
  const made = await signed(who, "POST", "/tables", { class: "grid", set: "checkers", seats: 2, lat, lon: 13.4, area_radius: 1000, nonce: nonce(), ...extra });
  assertEquals(made.status, 201, JSON.stringify(made.body));
  return { id: made.body.id as string, lat };
}
const listed = async (who: Person, lat: number, id: string) => {
  const page = await signed(who, "GET", `/tables?lat=${lat}&lon=13.4&radius=1000`);
  assertEquals(page.status, 200, JSON.stringify(page.body));
  return (page.body.items as { id: string; solo: boolean }[]).find((c) => c.id === id);
};

const { sweepExpiredTables } = await import("../src/lib/table_sweeper.ts");

Deno.test("open_for: only 30, 60, 120, 240 are taken; the view says when the table closes", async () => {
  const a = await person();
  for (const bad of [0, 45, 241, "60", -30]) {
    const made = await signed(a, "POST", "/tables", { class: "grid", set: "checkers", seats: 2, lat: 41, lon: 13.4, area_radius: 1000, nonce: nonce(), open_for: bad });
    assertEquals(made.status, 400, `open_for ${JSON.stringify(bad)} was taken`);
  }
  const before = Math.floor(Date.now() / 1000);
  const { id } = await table(a, { open_for: 60 });
  const view = await signed(a, "GET", `/tables/${id}`);
  assertEquals(view.status, 200, JSON.stringify(view.body));
  const until = view.body.open_until as number;
  assert(until >= before + 3600 - 5 && until <= before + 3600 + 60, `open_until ${until} is not an hour from ${before}`);
  // screen 80 «Mine»: the same end on the person's own row, so «1 h 40 min left» is drawn from the node
  const list = await signed(a, "GET", "/tables?lat=41&lon=13.4&radius=1000");
  const mine = (list.body.mine ?? []) as Array<{ id: string; open_until: number | null }>;
  assertEquals(mine.find((r) => r.id === id)?.open_until, until, "«Mine» does not say when the table closes");
  const { id: plain } = await table(a);
  assertEquals((await signed(a, "GET", `/tables/${plain}`)).body.open_until, null, "a table with no time has an end");
  const later = ((await signed(a, "GET", "/tables?lat=41&lon=13.4&radius=1000")).body.mine ?? []) as Array<{ id: string; open_until: number | null }>;
  assertEquals(later.find((r) => r.id === plain)?.open_until, null, "«Mine» gives an end to a table with no time");
});

Deno.test("a table whose time ran out: everyone stands up, it is gone from the list, one not run out stays", async () => {
  const a = await person();
  const b = await person();
  const { id, lat } = await table(a, { open_for: 30 });
  assertEquals((await signed(b, "POST", `/tables/${id}/seat`)).status, 200);
  const { id: other } = await table(b, { open_for: 30 });
  await database.queryOrThrow(`UPDATE tables SET open_until = now() - interval '1 second' WHERE id = $1`, [id]);
  assert((await sweepExpiredTables()) >= 1, "the sweeper closed nothing");
  const [row] = await database.queryOrThrow<{ closed: boolean; seated: number }>(
    `SELECT closed_at IS NOT NULL AS closed, (SELECT count(*)::int FROM table_seats WHERE table_id = $1 AND left_at IS NULL) AS seated FROM tables WHERE id = $1`, [id]);
  assertEquals(row.closed, true, "the table run out is not closed");
  assertEquals(row.seated, 0, "someone still sits at a table run out");
  assertEquals(await listed(a, lat, id), undefined, "a table run out is still listed");
  const [kept] = await database.queryOrThrow<{ closed: boolean }>(`SELECT closed_at IS NOT NULL AS closed FROM tables WHERE id = $1`, [other]);
  assertEquals(kept.closed, false, "a table not run out was closed");
});
