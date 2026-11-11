// The core against a live node — scripts/run-depth-tests.sh starts one.
//
// Registration, the paper code's confirmation, one's own profile, a phrase sent
// (202: it waits for a verdict nobody gives yet — §8.3) and the feed read back:
// every call signed by the core and accepted by a node that does not share its
// code. This is the first path a person walks, done without a browser.
import { assert, assertEquals } from "jsr:@std/assert@1";
import postgres from "npm:postgres@3.4.4";
import { Client } from "./client.ts";
import { newPaperCode } from "./paper.ts";

const node = Deno.env.get("DEPTH_NODE_URL");
const apiKey = Deno.env.get("DEPTH_API_KEY");
const databaseUrl = Deno.env.get("DEPTH_DATABASE_URL");

// One row, on a connection of its own, closed after.
async function rowOf(text: string, args: string[]): Promise<Record<string, unknown>> {
  const sql = postgres(databaseUrl!, { max: 1 });
  try {
    return (await sql.unsafe(text, args))[0];
  } finally {
    await sql.end();
  }
}

// Two people whose phrases are already past the queue. A phrase sent through
// the client waits for a verdict nobody gives on a bare stand (§8.3), so the
// rows go in the way the socket suite does it — the subject here is hiding,
// not moderation.
async function twoWithPhrases(sql: postgres.Sql) {
  const person = async (name: string) => {
    const c = new Client(node!, apiKey!);
    await c.register({ name, age: 30 }, { pin: "123456", paperCode: newPaperCode() });
    await c.confirmPaperCode();
    return c;
  };
  const a = await person("Женя");
  const b = await person("Аня");
  const put = async (who: string, text: string) => {
    const id = crypto.randomUUID();
    await sql.unsafe(
      `INSERT INTO feed_messages (id, brand, author_identity, text, mode, lang, lat, lon, area_radius,
         lat_published, lon_published, visible_at, expires_at)
       VALUES ($1, 'sosed', $2, $3, 'alone', 'und', 59.93, 30.33, 1000, 59.93, 30.33, now(), now() + interval '3 hours')`,
      [id, who, text],
    );
    return id;
  };
  await put(a.identityId, "кто на набережную?");
  const phraseOfB = await put(b.identityId, "гуляю у реки");
  return { a, b, phraseOfB };
}

Deno.test({
  name: "a person registers, confirms the paper code, and reads their own profile",
  ignore: !node,
  async fn() {
    const client = new Client(node!, apiKey!);
    const me = await client.register({ name: "Женя", age: 30 }, { pin: "123456", paperCode: newPaperCode() });
    assert(me.identityId && me.sessionId, "registration did not return an identity and a session");
    await client.confirmPaperCode();
    const profile = await client.profile();
    assertEquals(profile.name, "Женя");
    assertEquals(profile.age, 30);
  },
});

Deno.test({
  name: "a phrase is sent — published by the rules or waiting for its verdict — and the feed reads back",
  ignore: !node,
  async fn() {
    const client = new Client(node!, apiKey!);
    await client.register({ name: "Аня", age: 28 }, { pin: "123456", paperCode: newPaperCode() });
    await client.confirmPaperCode();
    const sent = await client.say({ text: "гуляю у реки, если кто рядом", mode: "alone", lat: 41.9, lon: 12.5, radius: 1000 });
    // 200: the first tier of §8.3 found nothing and published it in the
    // request; 202: it waits for a person (FEED_VERDICT=queue, or a phrase the
    // rules flagged). Either is "accepted"; anything else is a refusal.
    assert(sent.status === 200 || sent.status === 202, `a phrase was not accepted: ${sent.status}`);
    assertEquals((sent.body as { state: string }).state, sent.status === 200 ? "published" : "checking");
    const feed = await client.feed({ lat: 41.9, lon: 12.5, radius: 1000 });
    assert(Array.isArray(feed.items), "the feed did not come back as a list");
  },
});

// The paper code is the whole of "I lost my phone" (§8.2), so the test is the
// way back itself: a clean device with nothing but the sixteen characters asks
// the node, gets the wrapped long key, opens it, and the key it opens signs
// what the identity's public key verifies. Written as the terminal types it
// back — lower case, dashes, an O for a zero — to hold the reading too.
Deno.test({
  name: "the paper code finds the identity on a clean device and opens its long key",
  ignore: !node,
  async fn() {
    const { derivePaperCode, unwrapLongKey, paperGroups } = await import("./paper.ts");
    const code = newPaperCode();
    const client = new Client(node!, apiKey!);
    await client.register({ name: "Аня", age: 30 }, { pin: "482913", paperCode: code });
    await client.confirmPaperCode();

    const typed = paperGroups(code).join("-").toLowerCase().replaceAll("0", "o");
    const { lookupId, wrapKey } = await derivePaperCode(typed);
    const fresh = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) as CryptoKeyPair;
    const wrapPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]) as CryptoKeyPair;
    const spki = async (k: CryptoKey) => {
      const bytes = new Uint8Array(await crypto.subtle.exportKey("spki", k));
      return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    };
    const claimed = await fetch(new URL("/recovery/claim", node!), {
      method: "POST",
      headers: { "content-type": "application/json", "x-protocol-version": "1", "x-api-key": apiKey! },
      body: JSON.stringify({ lookup_id: lookupId, sign_pub: await spki(fresh.publicKey), wrap_pub: await spki(wrapPair.publicKey) }),
    });
    const body = await claimed.json() as { identity_id?: string; recovery_wrapped_key?: string };
    assertEquals(claimed.status, 200, `the node did not find the identity by its paper code: ${JSON.stringify(body)}`);
    assertEquals(body.identity_id, client.identityId, "the code raised somebody else");

    const wrapped = Uint8Array.from(atob(body.recovery_wrapped_key!.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const longKey = await unwrapLongKey(wrapped, wrapKey);
    const row = await rowOf(`SELECT identity_public_key FROM identities WHERE id = $1`, [client.identityId]);
    const pub = Uint8Array.from(atob(String(row.identity_public_key).replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const verifier = await crypto.subtle.importKey("spki", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const said = new TextEncoder().encode("the same person");
    const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, longKey, said);
    assert(
      await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, verifier, signature, said),
      "the key under the paper code is not the identity's long key",
    );
  },
});

// The key the client signs with is the unwrapped copy, not the extractable one
// it was born as — the whole reason for the round trip in paper.ts. Nothing
// else shows it: a client signing with the extractable key passed every other
// test (verifier, 2026-09-26, break G). So the requests are caught on their way
// out and every key that signs one is looked at.
Deno.test("every request is signed with a key that cannot be exported", async () => {
  const subtle = crypto.subtle as SubtleCrypto & { sign: SubtleCrypto["sign"] };
  const realSign = subtle.sign.bind(subtle);
  const realFetch = globalThis.fetch;
  const seen: boolean[] = [];
  subtle.sign = ((algorithm: AlgorithmIdentifier, key: CryptoKey, data: BufferSource) => {
    if (key.algorithm.name === "ECDSA") seen.push(key.extractable);
    return realSign(algorithm, key, data);
  }) as SubtleCrypto["sign"];
  globalThis.fetch = ((input: string | URL | Request) => {
    const path = new URL(String(input)).pathname;
    if (path === "/identities") {
      return Promise.resolve(new Response(JSON.stringify({ identity_id: "i", session_id: "s" }), { status: 200 }));
    }
    return Promise.resolve(new Response(null, { status: path === "/recovery/confirm" ? 204 : 200 }));
  }) as typeof fetch;
  try {
    const client = new Client("http://stub.invalid", "key");
    await client.register({ name: "Аня", age: 30 }, { pin: "123456", paperCode: newPaperCode() });
    await client.confirmPaperCode();
    await client.changePin("123456", "654321");
  } finally {
    subtle.sign = realSign;
    globalThis.fetch = realFetch;
  }
  assert(seen.length >= 2, `the signed requests were not seen: ${seen.length}`);
  assertEquals(seen.filter((x) => x), [], "a request was signed with a key that can be exported");
});

// One counter for every proof of the PIN (§8.2): a wrong old PIN in "change the
// PIN" costs an attempt, the new PIN is what "start again" is then confirmed
// with, and the old one no longer is.
Deno.test({
  name: "the PIN is changed with the old one and then confirms the close, the old one no longer does",
  ignore: !node,
  async fn() {
    const client = new Client(node!, apiKey!);
    await client.register({ name: "Женя", age: 30 }, { pin: "111111", paperCode: newPaperCode() });
    await client.confirmPaperCode();

    const wrong = await client.changePin("999999", "222222");
    assertEquals(wrong.status, 409, JSON.stringify(wrong.body));
    assertEquals(wrong.body.error?.code, "pin_mismatch");
    assertEquals(wrong.body.error?.attempts_left, 9, "a wrong old PIN did not cost an attempt");

    const changed = await client.changePin("111111", "222222");
    assertEquals(changed.status, 200, `the PIN was not changed: ${JSON.stringify(changed.body)}`);

    // The counter after a wrong PIN waits before the next try (§8.2); the
    // change put it back to ten, so the close below is not held by it.
    const stale = await client.closeIdentity("111111");
    assertEquals(stale.status, 409, `the old PIN still confirmed something: ${JSON.stringify(stale.body)}`);
    assertEquals(stale.body.error?.code, "pin_mismatch");

    const closed = await client.closeIdentity("222222");
    assertEquals(closed.status, 200, `the close was refused: ${JSON.stringify(closed.body)}`);
    const row = await rowOf(`SELECT closed_at FROM identities WHERE id = $1`, [client.identityId]);
    assert(row.closed_at !== null, "the identity is not closed");
  },
});

Deno.test("the two shapes of 409 are told apart", async () => {
  // Protocol §6: a new edition of the documents answers 409 with no
  // error.code; every other conflict carries one (depth-core panel, 2026-09-21).
  const { conflictOf } = await import("./client.ts");
  assertEquals(conflictOf({ status: 409, body: { error: "legal_reacceptance_required", documents: ["terms"] } }), "reacceptance");
  assertEquals(conflictOf({ status: 409, body: { error: { code: "stepped_away" } } }), "stepped_away");
  assertEquals(conflictOf({ status: 200, body: {} }), null);
});

Deno.test({
  // Until 09.10.2026 a new name waited for the queue (202) and the old one stood.
  // The owner's decision of that day (relay routes/profile.ts, WP-4): the model,
  // or with none the rules of §8.3, decides a name at once. A clean one is the
  // name as the answer comes (200, accepted); a flagged one is refused with
  // name_refused (422) and the old one stands. Nothing waits.
  name: "a new name is decided at once: a clean one stands, a flagged one is refused and the old stays",
  ignore: !node,
  async fn() {
    const client = new Client(node!, apiKey!);
    await client.register({ name: "Аня", age: 30 }, { pin: "123456", paperCode: newPaperCode() });
    await client.confirmPaperCode();
    const refused = await client.editProfile({ name: "https://spam.example" });
    assertEquals(refused.status, 422, JSON.stringify(refused.body));
    assertEquals((refused.body as { error?: { code?: string } }).error?.code, "name_refused");
    assertEquals((await client.profile()).name, "Аня", "a refused name must leave the old one standing");
    const asked = await client.editProfile({ name: "Анна", languages: ["ru"] });
    assertEquals(asked.status, 200, JSON.stringify(asked.body));
    const body = asked.body as { name: string; name_state?: string; name_pending?: string; languages: string[] };
    assertEquals(body.name, "Анна");
    assertEquals(body.name_state, "accepted");
    assertEquals(body.name_pending, undefined, "a name decided at once waits for no queue");
    assertEquals(body.languages, ["ru"]);
    assertEquals((await client.profile()).name, "Анна");
  },
});

Deno.test({
  name: "a hidden phrase leaves my feed, comes back by its handle, and never touches the other person's",
  ignore: !node || !databaseUrl,
  sanitizeResources: false,
  sanitizeOps: false,
  async fn() {
    const sql = postgres(databaseUrl!, { max: 1 });
    try {
      const { a, b, phraseOfB } = await twoWithPhrases(sql);
      const seen = async (who: typeof a) =>
        (await who.feed({ lat: 59.93, lon: 30.33, radius: 1000 })).items
          .map((item) => (item as { id: string }).id);

      assert((await seen(a)).includes(phraseOfB), "the feed did not carry the phrase to begin with");
      const handle = await a.hide(phraseOfB);
      assertEquals((await seen(a)).includes(phraseOfB), false, "a hidden phrase stayed in my own feed");
      // The other side is untouched: hiding is one-sided (§8.9).
      assertEquals((await b.hidden()).length, 0, "hiding leaked to the other person");

      const list = await a.hidden();
      assertEquals(list.length, 1);
      assertEquals(list[0].id, handle, "the list does not hand back the handle that hid it");

      assertEquals((await a.unhide(handle)).status, 204);
      assert((await seen(a)).includes(phraseOfB), "the phrase did not come back");
      assertEquals((await a.hidden()).length, 0);
    } finally {
      await sql.end();
    }
  },
});

// W11-B · taking one's own phrase down: the row is gone and the feed of the
// other person no longer carries it; somebody else's phrase answers 404 and
// stays — the node tells "not yours" from "never existed" by nothing.
Deno.test({
  name: "my own phrase is taken down and leaves the other person's feed; somebody else's stays and answers not found",
  ignore: !node || !databaseUrl,
  sanitizeResources: false,
  sanitizeOps: false,
  async fn() {
    const sql = postgres(databaseUrl!, { max: 1 });
    try {
      const { a, b, phraseOfB } = await twoWithPhrases(sql);
      const mine = (await sql.unsafe(`SELECT id FROM feed_messages WHERE author_identity = $1`, [a.identityId]))[0].id as string;
      const seen = async (who: typeof a) =>
        (await who.feed({ lat: 59.93, lon: 30.33, radius: 1000 })).items
          .map((item) => (item as { id: string }).id);
      assert((await seen(b)).includes(mine), "the other person's feed did not carry my phrase to begin with");

      const theirs = await a.takeDown(phraseOfB);
      assertEquals(theirs.status, 404, `somebody else's phrase did not answer not found: ${JSON.stringify(theirs.body)}`);
      assertEquals((await sql.unsafe(`SELECT id FROM feed_messages WHERE id = $1`, [phraseOfB])).length, 1, "somebody else's phrase was taken down");

      const gone = await a.takeDown(mine);
      assertEquals(gone.status, 204, `my own phrase was not taken down: ${JSON.stringify(gone.body)}`);
      assertEquals((await sql.unsafe(`SELECT id FROM feed_messages WHERE id = $1`, [mine])).length, 0, "the row is still there");
      assertEquals((await seen(b)).includes(mine), false, "the phrase is still in the other person's feed");

      const again = await a.takeDown(mine);
      assertEquals(again.status, 404, "a phrase already gone did not answer not found");
    } finally {
      await sql.end();
    }
  },
});

// A lost notice end to end (routes/lost.ts, feed.ts found): the author posts one, a neighbour marks where it was seen,
// the author reads the mark whole, the neighbour sees no words, then the author marks it found.
Deno.test({
  name: "a lost notice: seen by a neighbour, read whole by its author, then found",
  ignore: !node,
  async fn() {
    const owner = new Client(node!, apiKey!);
    await owner.register({ name: "Мария", age: 40 }, { pin: "123456", paperCode: newPaperCode() });
    await owner.confirmPaperCode();
    const sent = await owner.say({ text: "Пропал серый кот Митсос, белая лапа", mode: "alone", lat: 41.9, lon: 12.5, radius: 1000, kind: "lost" });
    assert(sent.status === 200 || sent.status === 202, `a lost was not accepted: ${sent.status} ${JSON.stringify(sent.body)}`);
    const id = (sent.body as { id?: string }).id;
    assert(typeof id === "string", `the node gave no id: ${JSON.stringify(sent.body)}`);
    const second = await owner.say({ text: "Пропал второй кот", mode: "alone", lat: 41.9, lon: 12.5, radius: 1000, kind: "lost" });
    assertEquals(second.status, 409, "a second live lost was taken");
    if (sent.status !== 200) return;   // still checked: a mark needs a live notice
    const neighbour = new Client(node!, apiKey!);
    await neighbour.register({ name: "Костас", age: 35 }, { pin: "123456", paperCode: newPaperCode() });
    await neighbour.confirmPaperCode();
    const mark = await neighbour.seen(id, { where: "у киоска на Молосе", when: "15m" });
    assert(mark.status === 200 || mark.status === 201 || mark.status === 202, `the mark was not taken: ${mark.status} ${JSON.stringify(mark.body)}`);
    const mine = JSON.stringify((await owner.seenMarks(id)).body);
    const theirs = JSON.stringify((await neighbour.seenMarks(id)).body);
    if (mark.status !== 202) assert(mine.includes("киоска"), `the author does not read the mark: ${mine}`);
    assert(!theirs.includes("киоска"), `a neighbour reads where: ${theirs}`);
    const done = await owner.found(id);
    assertEquals(done.status, 200, `found refused: ${JSON.stringify(done.body)}`);
  },
});

// A spot end to end (routes/spots.ts): the organiser makes one and reads its paper code, a neighbour joins by it and posts,
// the organiser reads the phrase, a stranger gets 404, the public link says live, the rotated code is gone, close ends it.
Deno.test({
  name: "a spot: made, joined by its paper code, posted in, rotated and closed; a stranger sees nothing",
  ignore: !node,
  async fn() {
    const person = async (name: string) => {
      const c = new Client(node!, apiKey!);
      await c.register({ name, age: 30 }, { pin: "123456", paperCode: newPaperCode() });
      await c.confirmPaperCode();
      return c;
    };
    const [org, guest, stranger] = [await person("Олег"), await person("Вера"), await person("Нина")];
    const made = await org.createSpot({ name: "Склад суббота", closed: true, hours: 6, cap: 50 });
    assertEquals(made.status, 200, `a spot was not made: ${JSON.stringify(made.body)}`);
    const { id, paper_code } = made.body as { id: string; paper_code: string };
    assert(typeof paper_code === "string" && paper_code.length === 10, `no paper code: ${JSON.stringify(made.body)}`);
    assertEquals((await org.mySpots()).body?.items?.some((s) => s.id === id), true, "the organiser's list misses the spot");

    const preview = await fetch(`${node!.replace(/\/+$/, "")}/s/${paper_code}`, { headers: { accept: "application/json" } });
    assertEquals((await preview.json()).state, "live", "the public link does not say live");

    const joined = await guest.joinSpot(paper_code);
    assertEquals(joined.status, 200, `join refused: ${JSON.stringify(joined.body)}`);
    assertEquals("paper_code" in (joined.body as object), false, "a member reads the paper code");
    const said = await guest.saySpot(id, "Где вход?");
    assert(said.status === 200 || said.status === 201, `a member could not post: ${said.status} ${JSON.stringify(said.body)}`);
    const read = await org.spotMessages(id);
    assertEquals(read.body?.items?.some((m) => m.text === "Где вход?"), true, `the organiser does not read the phrase: ${JSON.stringify(read.body)}`);
    assertEquals((await stranger.spotMessages(id)).status, 404, "a stranger reads the spot's phrases");
    assertEquals((await stranger.spot(id)).status, 404, "a stranger reads the spot");

    const ext = await org.extendSpot(id, 24);
    assertEquals(ext.status, 200, `extend refused: ${JSON.stringify(ext.body)}`);
    assert((ext.body as { ends_at: number }).ends_at * 1000 - Date.now() > 23 * 3600 * 1000, "extend did not move the end");
    assertEquals((await guest.extendSpot(id, 1)).status, 404, "a member extended the spot");
    const rotated = await org.rotateSpot(id);
    assertEquals(rotated.status, 200, `rotate refused: ${JSON.stringify(rotated.body)}`);
    const old = await fetch(`${node!.replace(/\/+$/, "")}/s/${paper_code}`, { headers: { accept: "application/json" } });
    assertEquals((await old.json()).state, "gone", "the rotated code still opens the spot");
    assertEquals((await stranger.joinSpot(paper_code)).status, 404, "the rotated code still joins");
    assertEquals((await org.leaveSpot(id)).status, 409, "the organiser left their own spot");
    assertEquals((await org.closeSpot(id)).status, 200, "close refused");
    assertEquals((await guest.spotMessages(id)).status, 404, "a closed spot still reads to its member");
  },
});
