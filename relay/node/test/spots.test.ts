// Spots on the node (routes/spots.ts, db/094; LOST_SPOTS §2, §4): the
// organiser's routes signed by the organiser alone, entry by a paper or a live
// code, membership as a row nobody lists, the spot's phrases apart from the
// street, a counted complaint that closes a spot. No model here
// (MODERATOR_URL unset): the rules judge a name, a pinned text and a message
// as they judge a phrase, so a phone number is refused with the reason.

import { assert, assertEquals, assertMatch } from "jsr:@std/assert@1";

if (!Deno.env.get("DATABASE_URL")) {
  throw new Error("DATABASE_URL is not set — run through scripts/run-relay-database-tests.sh");
}

Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", await Deno.makeTempDir());
Deno.env.set("SESSION_SECRET", "spots-secret");
Deno.env.set("NODE_ENV_NAME", "test");
Deno.env.set("MAIL_TRANSPORT", "none");
Deno.env.set("ORIGIN_TOKEN", "spots-origin-token");
Deno.env.set("VAULT_SHARE_KEY", "spots-vault-key");
Deno.env.set(
  "BRANDS",
  JSON.stringify([{ key: "alpha", name: "Alpha", domain: "alpha.test", from: "a <a@alpha.test>" }]),
);

const { match } = await import("../src/lib/router.ts");
const database = await import("../src/lib/db.ts");
const auth = await import("../src/lib/identity_auth.ts");
const { reset, SPOT_PAGE_LIMITS } = await import("../src/lib/rate_limit.ts");
const spotRoutes = await import("../src/routes/spots.ts");
const codes = await import("../src/lib/spot_code.ts");
await import("../src/routes/identity.ts");

const KEY_ID = "ak_pub_spotstest000000001";
await database.queryOrThrow(
  `INSERT INTO brands (key, name, domain, sender, upper)
     VALUES ('alpha', 'Alpha', 'alpha.test', 'a <a@alpha.test>', 'ALPHA') ON CONFLICT (key) DO NOTHING`,
);
await database.queryOrThrow(
  `INSERT INTO api_keys (id, brand, origins) VALUES ($1, 'alpha', '{}') ON CONFLICT (id) DO NOTHING`, [KEY_ID],
);

const P256 = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIGN = { name: "ECDSA", hash: "SHA-256" } as const;
let addresses = 0;
const nextAddress = () => `203.0.113.${++addresses % 250}`;

type Answer = { status: number; body: Record<string, unknown> | null; headers: Headers };

async function call(method: string, path: string, init: { body?: unknown; headers?: Record<string, string> } = {}): Promise<Answer> {
  const url = new URL(`https://relay.test${path}`);
  const found = match(method, url.pathname);
  assert(found, `no route for ${method} ${url.pathname}`);
  const raw = init.body === undefined ? undefined : JSON.stringify(init.body);
  const response = await found.h({
    req: new Request(url, {
      method,
      headers: {
        "x-protocol-version": String(auth.PROTOCOL_MAJOR),
        "x-origin-token": "spots-origin-token",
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
  return { status: response.status, body: text && text.startsWith("{") ? JSON.parse(text) : null, headers: response.headers };
}

type Person = { identity_id: string; session_id: string; pair: CryptoKeyPair };

async function signed(who: Person, method: string, path: string, body?: unknown): Promise<Answer> {
  const raw = body === undefined ? new Uint8Array() : new TextEncoder().encode(JSON.stringify(body));
  const time = Math.floor(Date.now() / 1000);
  const target = new URL(`https://relay.test${path}`);
  const payload = auth.signedPayload(method, auth.signedAuthority(target), auth.signedPath(target), await auth.sha256hex(raw), time);
  const signature = new Uint8Array(await crypto.subtle.sign(SIGN, who.pair.privateKey, new TextEncoder().encode(payload)));
  return await call(method, path, {
    body,
    headers: { "x-api-key": KEY_ID, "x-identity-session": who.session_id, "x-identity-time": String(time), "x-identity-sign": auth.bytesToBase64url(signature) },
  });
}

// A person; with `daysAgo`, one whose first accepted phrase came out that many
// UTC days ago (what makes a complaint count, as in lost.test.ts).
async function person(daysAgo: number | null = null): Promise<Person> {
  const pair = await crypto.subtle.generateKey(P256, true, ["sign", "verify"]);
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
  const answer = await call("POST", "/identities", {
    headers: { "x-api-key": KEY_ID },
    body: {
      sign_pub: auth.bytesToBase64url(spki),
      wrap_pub: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(91))),
      name: "Аня",
      age: 30,
      auth_hash: await auth.sha256hex(crypto.getRandomValues(new Uint8Array(32))),
      share: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(32))),
      recovery_lookup_id: crypto.randomUUID(),
    },
  });
  assertEquals(answer.status, 200, `the registration failed: ${JSON.stringify(answer.body)}`);
  const who = { ...(answer.body as { identity_id: string; session_id: string }), pair };
  assertEquals((await signed(who, "POST", "/recovery/confirm", {
    recovery_wrapped_key: auth.bytesToBase64url(crypto.getRandomValues(new Uint8Array(48))),
  })).status, 204);
  if (daysAgo !== null) {
    await database.queryOrThrow(
      `INSERT INTO identity_stats (identity, first_published_at)
         VALUES ($1, (now() AT TIME ZONE 'UTC')::date - $2::int)
       ON CONFLICT (identity) DO UPDATE SET first_published_at = EXCLUDED.first_published_at`,
      [who.identity_id, daysAgo],
    );
  }
  return who;
}

type Spot = { id: string; paper_code: string; name: string; inside: number; scans: number; phrases: number; pinned: string | null; ends_at: number; cap: number | null; mine: boolean };

async function makeSpot(who: Person, over: Record<string, unknown> = {}): Promise<Spot> {
  const made = await signed(who, "POST", "/spots", { name: "вечер у Сани, третий этаж", hours: 6, ...over });
  assertEquals(made.status, 200, `the spot was not made: ${JSON.stringify(made.body)}`);
  return made.body as unknown as Spot;
}
const preview = (code: string, ip = nextAddress()) => call("GET", `/s/${code}`, { headers: { "x-client-ip": ip } });
const join = (who: Person, code: string) => signed(who, "POST", "/spots/join", { code });
const read = (who: Person, id: string) => signed(who, "GET", `/spots/${id}`);
const messages = (who: Person, id: string) => signed(who, "GET", `/spots/${id}/messages`);
const post = (who: Person, id: string, text = "кто на балконе, воды принесите") => signed(who, "POST", `/spots/${id}/messages`, { text });
const complain = (who: Person, id: string) => signed(who, "POST", `/spots/${id}/complaints`);
const isLive = async (id: string) => {
  const [row] = await database.queryOrThrow<{ live: boolean }>(
    `SELECT (closed_at IS NULL AND (ends_at IS NULL OR ends_at > now())) AS live FROM spots WHERE id = $1`, [id]);
  return row?.live === true;
};
const pooled = { sanitizeOps: false, sanitizeResources: false };

// ── the organiser ────────────────────────────────────────────────────────────

Deno.test({ ...pooled, name: "the organiser makes a spot: a paper code comes back, the organiser is inside, the hours set the end; GET /spots lists it with numbers" }, async () => {
  const org = await person();
  const spot = await makeSpot(org, { cap: 50, closed: false });
  assertMatch(spot.paper_code, codes.PAPER_CODE);
  assertEquals(spot.inside, 1);
  assertEquals(spot.scans, 0);
  assertEquals(spot.phrases, 0);
  assertEquals(spot.cap, 50);
  assertEquals(spot.mine, true);
  const ahead = spot.ends_at - Date.now() / 1000;
  assert(ahead > 6 * 3600 - 60 && ahead <= 6 * 3600 + 5, `six hours set an end ${ahead} s ahead`);
  const always = await makeSpot(org, { hours: 24 });
  const list = await signed(org, "GET", "/spots");
  assertEquals(list.status, 200);
  const items = (list.body as { items: Spot[] }).items;
  assertEquals(items.map((s) => s.id).sort(), [spot.id, always.id].sort());
  assertEquals((list.body as { max: number }).max, spotRoutes.LIVE_SPOTS_MAX);
});

Deno.test({ ...pooled, name: "the body: a name is judged as a phrase (a phone is 422, nothing written), 60 graphemes at most, hours from 1 to 24, a cap of 50 or 300" }, async () => {
  const org = await person();
  const before = (await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM spots WHERE organiser_identity = $1`, [org.identity_id]))[0].n;
  const phone = await signed(org, "POST", "/spots", { name: "звоните +357 99 123456", hours: 24 });
  assertEquals(phone.status, 422, JSON.stringify(phone.body));
  assertEquals((await signed(org, "POST", "/spots", { name: "а".repeat(61), hours: 24 })).status, 400);
  assertEquals((await signed(org, "POST", "/spots", { name: "", hours: 24 })).status, 400);
  for (const hours of [0, 25, 1.5, "6", undefined]) assertEquals((await signed(org, "POST", "/spots", { name: "ок", hours })).status, 400, `hours ${hours} taken`);
  assertEquals((await signed(org, "POST", "/spots", { name: "ок", hours: 24, cap: 100 })).status, 400);
  assertEquals((await signed(org, "POST", "/spots", { name: "ок", hours: 24, closed: "yes" })).status, 400);
  const after = (await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM spots WHERE organiser_identity = $1`, [org.identity_id]))[0].n;
  assertEquals(after, before);
});

Deno.test({ ...pooled, name: `an organiser holds ${spotRoutes.LIVE_SPOTS_MAX} live spots at most; a closed one frees the place` }, async () => {
  const org = await person();
  const spots: Spot[] = [];
  for (let i = 0; i < spotRoutes.LIVE_SPOTS_MAX; i++) spots.push(await makeSpot(org));
  const over = await signed(org, "POST", "/spots", { name: "ещё одна", hours: 24 });
  assertEquals(over.status, 409, JSON.stringify(over.body));
  assertEquals((await signed(org, "POST", `/spots/${spots[0].id}/close`)).status, 200);
  assertEquals((await signed(org, "POST", "/spots", { name: "ещё одна", hours: 24 })).status, 200);
});

Deno.test({ ...pooled, name: "organiser routes are the organiser's alone: a member and a stranger get 'no such spot' on read-as-organiser data, pinned, rotate, close and live; junk ids too" }, async () => {
  const org = await person();
  const member = await person();
  const stranger = await person();
  const spot = await makeSpot(org);
  assertEquals((await join(member, spot.paper_code)).status, 200);
  for (const who of [member, stranger]) {
    assertEquals((await signed(who, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "сеты с девяти" })).status, 404);
    assertEquals((await signed(who, "POST", `/spots/${spot.id}/rotate`)).status, 404);
    assertEquals((await signed(who, "POST", `/spots/${spot.id}/close`)).status, 404);
    assertEquals((await signed(who, "GET", `/spots/${spot.id}/live`)).status, 404);
  }
  assertEquals((await signed(org, "GET", `/spots/not-an-id/live`)).status, 404);
  assertEquals((await signed(org, "POST", `/spots/${crypto.randomUUID()}/close`)).status, 404);
  // The member's read has no paper code and no numbers; the stranger's is a miss.
  const asMember = await read(member, spot.id);
  assertEquals(asMember.status, 200);
  assertEquals(asMember.body!.mine, false);
  assertEquals("paper_code" in asMember.body!, false);
  assertEquals("inside" in asMember.body!, false);
  assertEquals("scans" in asMember.body!, false);
  assertEquals((await read(stranger, spot.id)).status, 404);
  // The organiser's read: count only, never a who.
  const asOrg = await read(org, spot.id);
  assertEquals(asOrg.body!.inside, 2);
  assertEquals(asOrg.body!.paper_code, spot.paper_code);
  assertEquals(JSON.stringify(asOrg.body).includes(member.identity_id), false, "a member's identity went out to the organiser");
  // The spot is still live: none of the refused calls changed it.
  assert(await isLive(spot.id));
  assertEquals((await database.queryOrThrow<{ paper_code: string }>(`SELECT paper_code FROM spots WHERE id = $1`, [spot.id]))[0].paper_code, spot.paper_code);
});

// ── the codes and the preview ────────────────────────────────────────────────

Deno.test({ ...pooled, name: "GET /s/:code without a key: live with the name and counted as a scan; a rotated-away paper code, an unknown one, junk and a closed spot are 'gone'" }, async () => {
  const org = await person();
  const spot = await makeSpot(org);
  const seen = await preview(spot.paper_code);
  assertEquals(seen.status, 200);
  assertEquals(seen.body!.state, "live");
  assertEquals(seen.body!.name, spot.name);
  assertEquals("id" in seen.body!, false, "the preview must not hand the spot id to a stranger");
  assertEquals((await preview(spot.paper_code)).body!.state, "live");
  assertEquals((await read(org, spot.id)).body!.scans, 2);
  assertEquals((await preview("zzzzzzzzzz")).body, { state: "gone" });
  assertEquals((await preview("not%20a%20code")).body, { state: "gone" });
  const rotated = await signed(org, "POST", `/spots/${spot.id}/rotate`);
  assertEquals(rotated.status, 200);
  assertMatch(rotated.body!.paper_code as string, codes.PAPER_CODE);
  assert(rotated.body!.paper_code !== spot.paper_code);
  assertEquals((await preview(spot.paper_code)).body, { state: "gone" });
  assertEquals((await preview(rotated.body!.paper_code as string)).body!.state, "live");
  assertEquals((await signed(org, "POST", `/spots/${spot.id}/close`)).status, 200);
  assertEquals((await preview(rotated.body!.paper_code as string)).body, { state: "gone" });
  assertEquals((await read(org, spot.id)).status, 404, "a closed spot is gone for its organiser's reads too");
  assertEquals((await signed(org, "GET", "/spots")).body!.items, []);
});

Deno.test({ ...pooled, name: "the live code: the organiser reads it, it opens the preview and the door this minute and the one before, not two back, not tampered" }, async () => {
  const org = await person();
  const guest = await person();
  const spot = await makeSpot(org);
  const live = await signed(org, "GET", `/spots/${spot.id}/live`);
  assertEquals(live.status, 200, JSON.stringify(live.body));
  assertEquals(live.headers.get("cache-control"), "no-store");
  const code = live.body!.code as string;
  assert(code.startsWith(`L-${spot.id}-`));
  assert((live.body!.expires_at as number) * 1000 > Date.now());
  assertEquals((await preview(code)).body!.state, "live");
  const previous = (await codes.liveCode(spot.id, new Date(Date.now() - codes.WINDOW_SECONDS * 1000)))!.code;
  assertEquals((await preview(previous)).body!.state, "live");
  const stale = (await codes.liveCode(spot.id, new Date(Date.now() - 2 * codes.WINDOW_SECONDS * 1000)))!.code;
  assertEquals((await preview(stale)).body, { state: "gone" });
  const tampered = code.slice(0, -1) + (code.endsWith("0") ? "1" : "0");
  assertEquals((await preview(tampered)).body, { state: "gone" });
  assertEquals((await join(guest, stale)).status, 404);
  assertEquals((await join(guest, tampered)).status, 404);
  // A live code with a real spot id and a made-up mac opens nothing: the id alone is not a key.
  assertEquals((await join(guest, `L-${spot.id}-${codes.windowOf()}-${"0".repeat(32)}`)).status, 404);
  assertEquals((await read(guest, spot.id)).status, 404);
  const joined = await join(guest, code);
  assertEquals(joined.status, 200, JSON.stringify(joined.body));
  assertEquals((await read(guest, spot.id)).status, 200);
});

Deno.test({ ...pooled, name: "GET /s/:code is rate limited by address as /l/:id is" }, async () => {
  reset();
  const spot = await makeSpot(await person());
  const ip = "198.51.100.177";
  const ceiling = Math.min(...SPOT_PAGE_LIMITS.map((limit) => limit.max));
  for (let i = 0; i < ceiling; i++) assertEquals((await preview(spot.paper_code, ip)).status, 200, `preview ${i + 1} of ${ceiling}`);
  const over = await preview(spot.paper_code, ip);
  assertEquals(over.status, 429, `the ${ceiling + 1}th preview from one address was served`);
  assert(over.headers.get("retry-after"), "429 without retry-after");
  assertEquals((await preview(spot.paper_code, "198.51.100.178")).status, 200);
  reset();
});

// ── membership ───────────────────────────────────────────────────────────────

Deno.test({ ...pooled, name: "a neighbour joins by the paper code: one row, joining twice is the same row, the organiser counts 2; no route lists who; leaving removes the row, the organiser cannot leave" }, async () => {
  const org = await person();
  const guest = await person();
  const spot = await makeSpot(org);
  const first = await join(guest, spot.paper_code);
  assertEquals(first.status, 200, JSON.stringify(first.body));
  assertEquals(first.body!.id, spot.id);
  assertEquals(first.body!.mine, false);
  assertEquals("paper_code" in first.body!, false);
  assertEquals((await join(guest, ` ${spot.paper_code} `)).status, 200);
  const rows = await database.queryOrThrow<{ identity: string }>(`SELECT identity FROM spot_members WHERE spot_id = $1`, [spot.id]);
  assertEquals(rows.length, 2);
  assertEquals((await read(org, spot.id)).body!.inside, 2);
  assertEquals((await join(guest, "unknown-code")).status, 404);
  assertEquals((await signed(guest, "POST", "/spots/join", {})).status, 400);
  // Leave.
  assertEquals((await signed(guest, "POST", `/spots/${spot.id}/leave`)).status, 204);
  assertEquals((await read(guest, spot.id)).status, 404);
  assertEquals((await signed(guest, "POST", `/spots/${spot.id}/leave`)).status, 404);
  assertEquals((await read(org, spot.id)).body!.inside, 1);
  const orgLeaves = await signed(org, "POST", `/spots/${spot.id}/leave`);
  assertEquals(orgLeaves.status, 409, JSON.stringify(orgLeaves.body));
  assertEquals((await read(org, spot.id)).body!.inside, 1);
});

Deno.test({ ...pooled, name: "a closed or ended spot takes nobody: the paper code of a closed spot and of one past its end are 'no such spot' at the door" }, async () => {
  const org = await person();
  const guest = await person();
  const closed = await makeSpot(org);
  assertEquals((await signed(org, "POST", `/spots/${closed.id}/close`)).status, 200);
  assertEquals((await join(guest, closed.paper_code)).status, 404);
  const ended = await makeSpot(org, { hours: 24 });
  await database.queryOrThrow(`UPDATE spots SET ends_at = now() - interval '1 minute' WHERE id = $1`, [ended.id]);
  assertEquals((await join(guest, ended.paper_code)).status, 404);
  assertEquals((await preview(ended.paper_code)).body, { state: "gone" });
  assertEquals((await read(org, ended.id)).status, 404);
});

// ── the spot's phrases ───────────────────────────────────────────────────────

Deno.test({ ...pooled, name: "members read and post the spot's phrases; a stranger gets 'no such spot' on both and the model is not asked; a phone is 422; no author goes out, only 'mine'" }, async () => {
  const org = await person();
  const guest = await person();
  const stranger = await person();
  const spot = await makeSpot(org);
  assertEquals((await join(guest, spot.paper_code)).status, 200);
  const posted = await post(guest, spot.id);
  assertEquals(posted.status, 200, JSON.stringify(posted.body));
  assertEquals(posted.body!.mine, true);
  assertEquals((await post(org, spot.id, "сеты с девяти, вода на кухне")).status, 200);
  const phone = await post(guest, spot.id, "звоните +357 99 123456");
  assertEquals(phone.status, 422, JSON.stringify(phone.body));
  assertEquals((await post(guest, spot.id, "а".repeat(129))).status, 400);
  assertEquals((await post(guest, spot.id, "")).status, 400);
  assertEquals((await post(stranger, spot.id)).status, 404);
  // A stranger with a phone number is a miss before a verdict: 404, not 422.
  assertEquals((await post(stranger, spot.id, "звоните +357 99 123456")).status, 404);
  assertEquals((await messages(stranger, spot.id)).status, 404);
  const list = await messages(guest, spot.id);
  assertEquals(list.status, 200);
  const items = (list.body as { items: { text: string; mine: boolean }[] }).items;
  assertEquals(items.length, 2);
  assertEquals(items.map((i) => i.mine), [false, true]);
  assertEquals(JSON.stringify(list.body).includes(org.identity_id), false, "an author's identity went out");
  assertEquals(JSON.stringify(list.body).includes(guest.identity_id), false, "an author's identity went out");
  assertEquals((await read(org, spot.id)).body!.phrases, 2);
  // Not in the street feed: a spot phrase is not a feed_messages row.
  const street = await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM feed_messages WHERE author_identity IN ($1, $2)`, [org.identity_id, guest.identity_id]);
  assertEquals(street[0].n, 0);
});

Deno.test({ ...pooled, name: "the pinned message: the first line 140 graphemes, useful lines after it, judged as a phrase; members read it, null clears it" }, async () => {
  const org = await person();
  const guest = await person();
  const spot = await makeSpot(org);
  assertEquals((await join(guest, spot.paper_code)).status, 200);
  const pinned = await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "  сеты с девяти\n\nвода на кухне \nтакси у второго подъезда  " });
  assertEquals(pinned.status, 200, JSON.stringify(pinned.body));
  assertEquals(pinned.body!.pinned, "сеты с девяти\n\nвода на кухне\nтакси у второго подъезда");
  assertEquals((await read(guest, spot.id)).body!.pinned, "сеты с девяти\n\nвода на кухне\nтакси у второго подъезда");
  assertEquals((await messages(guest, spot.id)).body!.pinned, "сеты с девяти\n\nвода на кухне\nтакси у второго подъезда");
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "а".repeat(140) })).status, 200);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "а".repeat(141) })).status, 400);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "ок\n" + "б".repeat(129) })).status, 400);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: Array(spotRoutes.PINNED_MAX_LINES + 1).fill("ок").join("\n") })).status, 400);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: "звоните +357 99 123456" })).status, 422);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, {})).status, 400);
  assertEquals((await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: 5 })).status, 400);
  // Still the last good text after every refusal.
  assertEquals((await read(guest, spot.id)).body!.pinned, "а".repeat(140));
  const cleared = await signed(org, "PATCH", `/spots/${spot.id}/pinned`, { pinned: null });
  assertEquals(cleared.status, 200);
  assertEquals(cleared.body!.pinned, null);
  assertEquals((await read(guest, spot.id)).body!.pinned, null);
});

// ── complaints ───────────────────────────────────────────────────────────────

Deno.test({ ...pooled, name: "three counting complaints from different people close a spot; a newcomer's, today's, a repeat and the organiser's own do not count; every answer is 202" }, async () => {
  const org = await person(10);
  const spot = await makeSpot(org);
  const newcomer = await person(null);
  const today = await person(0);
  const [a, b, c] = [await person(10), await person(10), await person(10)];
  for (const who of [newcomer, today, a, b, c]) assertEquals((await join(who, spot.paper_code)).status, 200);
  // Owner 09.11.2026: members only; a stranger who read the id is answered alike and leaves no row.
  const stranger = await person(10);
  assertEquals((await complain(stranger, spot.id)).status, 202);
  const strangers = await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM spot_complaints WHERE user_id = $1`, [stranger.identity_id]);
  assertEquals(strangers[0].n, 0, "a stranger's complaint was written");
  for (const who of [newcomer, today, org, a, a]) assertEquals((await complain(who, spot.id)).status, 202);
  assert(await isLive(spot.id), "one counting complaint and four that do not count closed the spot");
  assertEquals((await complain(b, spot.id)).status, 202);
  assert(await isLive(spot.id), "two counting complaints closed the spot");
  assertEquals((await complain(c, spot.id)).status, 202);
  assert(!(await isLive(spot.id)), "the third counting complaint did not close the spot");
  const counted = await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM spot_complaints WHERE spot_id = $1 AND counts`, [spot.id]);
  assertEquals(counted[0].n, spotRoutes.TAKEDOWN_COMPLAINTS);
  // Closed: gone for the preview, the organiser, and the complaint is 202 still.
  assertEquals((await preview(spot.paper_code)).body, { state: "gone" });
  assertEquals((await read(org, spot.id)).status, 404);
  // An unknown id and junk: 202 and 404, nothing written.
  assertEquals((await complain(a, crypto.randomUUID())).status, 202);
  assertEquals((await complain(a, "junk")).status, 404);
  const all = await database.queryOrThrow<{ n: number }>(`SELECT count(*)::int AS n FROM spot_complaints WHERE user_id = $1`, [a.identity_id]);
  assertEquals(all[0].n, 1);
});

// Owner 09.11.2026: a complaint counts by the day the person came in, not the spot's day: an open spot made a month
// ago is taken down by three who wrote their first phrase ten days ago and came in today.
Deno.test({ ...pooled, name: "a long spot: complaints count from the day each person came in, so a month-old open spot can be taken down" }, async () => {
  const org = await person(40);
  const spot = await makeSpot(org, { hours: 24 });
  await database.queryOrThrow(`UPDATE spots SET created_at = now() - interval '30 days' WHERE id = $1`, [spot.id]);
  const three = [await person(10), await person(10), await person(10)];
  for (const who of three) assertEquals((await join(who, spot.paper_code)).status, 200);
  for (const who of three) assertEquals((await complain(who, spot.id)).status, 202);
  assert(!(await isLive(spot.id)), "three members of ten days did not take down a month-old spot");
});

// review-panel 09.11: under READ COMMITTED two joins at once both counted the last free seat. Ten spots with one seat
// left each (cap 50: the organiser and 48 already inside), two at the door at the same moment: exactly one gets in.
Deno.test({ ...pooled, name: "the last seat: two joins at the same moment, one gets in, the other is told the spot is full" }, async () => {
  const org = await person();
  const pairs = await Promise.all(Array.from({ length: 10 }, async () => [await person(), await person()] as const));
  const crowd: string[] = [];
  for (let i = 0; i < 48; i++) crowd.push((await person()).identity_id);
  for (let round = 0; round < 10; round++) {
    const spot = await makeSpot(org, { hours: 24, cap: 50 });
    await database.queryOrThrow(`INSERT INTO spot_members (spot_id, identity) SELECT $1, unnest($2::uuid[])`, [spot.id, crowd]);
    const [a, b] = pairs[round];
    const got = (await Promise.all([join(a, spot.paper_code), join(b, spot.paper_code)])).map((r) => r.status).sort();
    const [{ inside }] = await database.queryOrThrow<{ inside: number }>(`SELECT count(*)::int AS inside FROM spot_members WHERE spot_id = $1`, [spot.id]);
    assertEquals([got, inside], [[200, 409], 50], `round ${round}: the last seat went twice or to nobody`);
    await signed(org, "POST", `/spots/${spot.id}/close`);
  }
});

// Owner 09.11.2026: the organiser extends by up to 24 hours, any number of times, never past 24 hours ahead;
// nobody else can; 0 and 25 are refused.
Deno.test({ ...pooled, name: "extend: the organiser adds hours again and again, never past 24 ahead; a member and a stranger cannot" }, async () => {
  const org = await person();
  const spot = await makeSpot(org, { hours: 2 });
  const guest = await person();
  assertEquals((await join(guest, spot.paper_code)).status, 200);
  const ext = (who: Person, hours: unknown) => signed(who, "POST", `/spots/${spot.id}/extend`, { hours });
  const ahead = (b: unknown) => (b as { ends_at: number }).ends_at - Date.now() / 1000;
  const once = await ext(org, 3);
  assertEquals(once.status, 200, JSON.stringify(once.body));
  assert(Math.abs(ahead(once.body) - 5 * 3600) < 60, `2 + 3 hours gave ${ahead(once.body)} s`);
  for (let i = 0; i < 3; i++) assertEquals((await ext(org, 24)).status, 200, "a repeat extension refused");
  const capped = await ext(org, 24);
  assert(ahead(capped.body) <= 24 * 3600 + 5 && ahead(capped.body) > 24 * 3600 - 60, `the end went past 24 hours: ${ahead(capped.body)} s`);
  for (const hours of [0, 25, -1, 1.5, "6", NaN, null, undefined]) assertEquals((await ext(org, hours)).status, 400, `extend by ${hours} taken`);
  assertEquals((await signed(org, "POST", `/spots/${"-".repeat(36)}/extend`, { hours: 1 })).status, 404, "a 36-dash id is not 'no such spot'");
  assertEquals((await ext(guest, 1)).status, 404, "a member extended the spot");
  assertEquals((await ext(await person(), 1)).status, 404, "a stranger extended the spot");
  await database.queryOrThrow(`UPDATE spots SET ends_at = now() - interval '1 second' WHERE id = $1`, [spot.id]);
  assertEquals((await ext(org, 1)).status, 404, "an ended spot came back by extension");
  assertEquals((await read(guest, spot.id)).status, 404, "a member still reads an ended spot");
});

// Security lens 09.11.2026: pin (judged by the moderator), extend, rotate and close share one hourly ceiling per organiser.
Deno.test({ ...pooled, name: "organiser writes are rate limited: past the hourly ceiling rotate is 429 with retry-after" }, async () => {
  const org = await person();
  const spot = await makeSpot(org, { hours: 2 });
  const { SPOT_ORGANISER_LIMITS } = await import("../src/lib/rate_limit.ts");
  for (let i = 0; i < SPOT_ORGANISER_LIMITS[0].max; i++) assertEquals((await signed(org, "POST", `/spots/${spot.id}/rotate`)).status, 200, `rotate ${i + 1} refused under the ceiling`);
  const over = await signed(org, "POST", `/spots/${spot.id}/extend`, { hours: 1 });
  assertEquals(over.status, 429, "an organiser write past the ceiling was taken");
  assert(Number(over.headers.get("retry-after")) > 0, "no retry-after");
});
