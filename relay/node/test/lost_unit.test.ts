// The parts of routes/lost.ts that are a function of two numbers: the four
// steps of "when", the three-day dim, the ceilings the owner named (LOST_SPOTS
// §2, §4, §5). No database.
import { assert, assertEquals, assertMatch } from "jsr:@std/assert@1";
import { suite } from "./support/config_env.ts";

const configured = suite({});

configured("when is four steps, in the order the screen shows them", async () => {
  const { WHEN_STEPS } = await import("../src/routes/lost.ts");
  assertEquals([...WHEN_STEPS], ["now", "15m", "1h", "earlier"]);
});

configured("a mark dims after three days, not before", async () => {
  const { isDim, DIM_AFTER_DAYS } = await import("../src/routes/lost.ts");
  assertEquals(DIM_AFTER_DAYS, 3);
  const now = new Date("2026-11-02T12:00:00Z");
  const day = 24 * 60 * 60 * 1000;
  assertEquals(isDim(new Date(now.getTime() - 3 * day + 1000), now), false, "dim a second short of three days");
  assertEquals(isDim(new Date(now.getTime() - 3 * day - 1000), now), true, "bright a second past three days");
  assertEquals(isDim(now, now), false);
});

configured("the ceilings are the owner's: three complaints as offers, a handful of marks a person", async () => {
  const lost = await import("../src/routes/lost.ts");
  const offers = await import("../src/routes/offer_complaints.ts");
  assertEquals(lost.TAKEDOWN_COMPLAINTS, offers.AUTOHIDE_COMPLAINTS, "a lost is not taken down by the offers' count");
  assert(lost.MARKS_PER_PERSON >= 1 && lost.MARKS_PER_PERSON <= 5);
  assertEquals(lost.WHERE_MAX_GRAPHEMES, 140);
});

configured("the public page and the signed routes are registered on the router", async () => {
  const { match } = await import("../src/lib/router.ts");
  await import("../src/routes/lost.ts");
  const id = crypto.randomUUID();
  for (const [method, path] of [["GET", `/l/${id}`], ["POST", `/feed/${id}/seen`], ["GET", `/feed/${id}/seen`], ["POST", `/feed/${id}/complaints`]]) {
    assert(match(method, path), `no route for ${method} ${path}`);
  }
});

configured("the anonymous key: an IPv6 by its /64, an IPv4 whole, a mapped IPv4 as the IPv4, junk untouched", async () => {
  const { addressKey } = await import("../src/routes/lost.ts");
  assertEquals(addressKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
  assertEquals(addressKey("2001:0db8:0001:0002::1"), "2001:db8:1:2::/64");
  assertEquals(addressKey("[2001:db8:1:2::1]"), "2001:db8:1:2::/64");
  assertEquals(addressKey("fe80::1%eth0"), "fe80:0:0:0::/64");
  assertEquals(addressKey("::1"), "0:0:0:0::/64");
  assertEquals(addressKey("203.0.113.7"), "203.0.113.7");
  assertEquals(addressKey("::ffff:203.0.113.7"), "203.0.113.7");
  assertEquals(addressKey("2001:db8::1::2"), "2001:db8::1::2");
  assertEquals(addressKey("unknown"), "unknown");
});

configured("the anonymous key is the same for one visitor in a day, differs by address, browser, language and day, and holds none of them", async () => {
  const { anonKey, dailySalt, utcDay } = await import("../src/routes/lost.ts");
  const req = (ip: string, ua = "Mozilla/5.0 Firefox/130", lang = "ru") =>
    new Request("https://relay.test/l/x/seen", { headers: { "x-forwarded-for": ip, "user-agent": ua, "accept-language": lang } });
  const today = new Date("2026-11-02T10:00:00Z");
  const a = await anonKey(req("2001:db8:1:2::1"), today);
  assert(/^[0-9a-f]{64}$/.test(a));
  assertEquals(await anonKey(req("2001:db8:1:2:ffff::9"), today), a, "another interface id in the /64 is another key");
  assert(await anonKey(req("2001:db8:1:3::1"), today) !== a, "another /64 is the same key");
  assert(await anonKey(req("2001:db8:1:2::1", "Chrome/130"), today) !== a, "another browser is the same key");
  assert(await anonKey(req("2001:db8:1:2::1", undefined, "en"), today) !== a, "another language is the same key");
  const tomorrow = new Date("2026-11-03T10:00:00Z");
  assert(await anonKey(req("2001:db8:1:2::1"), tomorrow) !== a, "the key did not change with the day");
  // The salt of the day gone is gone: yesterday's key cannot be made again.
  assertEquals(dailySalt(utcDay(tomorrow)), dailySalt(utcDay(tomorrow)));
  assert(dailySalt(utcDay(today)) !== undefined);
  assert(await anonKey(req("2001:db8:1:2::1"), today) !== a, "yesterday's salt was kept past the day");
  for (const raw of ["2001:db8", "Firefox", "ru"]) assert(!a.includes(raw));
});

// ── T-045: the point put by hand on the map (owner 07.12: rounded to 100 m, only the owner sees it) ──

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));
const markRequest = (body: unknown) =>
  new Request("https://relay.test/feed/x/seen", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

configured("T-045.1: migration 100 gives lost_seen_marks a lat/lon pair, where optional, one of them needed", async () => {
  const sql = await read("../db/100_lost_seen_point.sql");
  assertMatch(sql, /ALTER TABLE lost_seen_marks\s+ADD COLUMN IF NOT EXISTS lat double precision/i);
  assertMatch(sql, /ADD COLUMN IF NOT EXISTS lon double precision/i);
  assertEquals(/(lat|lon) double precision[^,;]*NOT NULL/i.test(sql), false, "a mark with no point must stay possible");
  assertMatch(sql, /ALTER COLUMN where_text DROP NOT NULL/i);
  assertMatch(sql, /CHECK \(\(lat IS NULL\) = \(lon IS NULL\)\) NOT VALID/);
  assertMatch(sql, /CHECK \(where_text IS NOT NULL OR lat IS NOT NULL\) NOT VALID/);
});

configured("T-045.1: 100 is above every migration before it", () => {
  const names = [...Deno.readDirSync(new URL("../db/", import.meta.url))].map((e) => e.name).filter((n) => n.endsWith(".sql")).sort();
  assert(names.includes("100_lost_seen_point.sql"), "no migration 100");
  assert(names.at(-1)! >= "100_lost_seen_point.sql", "100 is not at the top");
});

configured("T-045.2: a point outside the latitude or longitude range is 400, so is a half point or junk", async () => {
  const { readMark } = await import("../src/routes/lost.ts");
  for (const point of [
    { lat: 90.5, lon: 10 }, { lat: -91, lon: 10 }, { lat: 10, lon: 180.5 }, { lat: 10, lon: -181 },
    { lat: "41.9", lon: 12.5 }, { lat: 41.9 }, { lat: null, lon: null }, "41.9,12.5", [41.9, 12.5],
  ]) {
    const answer = await readMark(markRequest({ point, when: "now" }));
    assert(answer instanceof Response, `point ${JSON.stringify(point)} was taken`);
    assertEquals(answer.status, 400, `point ${JSON.stringify(point)}`);
  }
});

configured("T-045.2: neither where nor a point is 400; an empty where with no point too", async () => {
  const { readMark } = await import("../src/routes/lost.ts");
  for (const sent of [{ when: "now" }, { where: "", when: "now" }, { where: "   ", when: "now" }, { where: 5, point: { lat: 1, lon: 1 }, when: "now" }]) {
    const answer = await readMark(markRequest(sent));
    assert(answer instanceof Response, `${JSON.stringify(sent)} was taken`);
    assertEquals(answer.status, 400, JSON.stringify(sent));
  }
});

configured("T-045.2: a point alone is a mark; it is stored as quantise(point, 100), with or without words", async () => {
  const { readMark } = await import("../src/routes/lost.ts");
  const { quantise } = await import("../src/lib/feed_geo.ts");
  const point = { lat: 34.67891234, lon: 33.04112345 };
  const alone = await readMark(markRequest({ point, when: "1h" }));
  assert(!(alone instanceof Response), "a point alone was refused");
  assertEquals(alone.where, null);
  assertEquals(alone.point, quantise(point, 100));
  assert(alone.point!.lat !== point.lat, "the exact point was kept");
  const both = await readMark(markRequest({ where: "у ларька", point, when: "now" }));
  assert(!(both instanceof Response));
  assertEquals(both.where, "у ларька");
  assertEquals(both.point, quantise(point, 100));
  const words = await readMark(markRequest({ where: "у ларька", when: "now" }));
  assert(!(words instanceof Response));
  assertEquals(words.point, null);
});

configured("T-045.2: the view gives the point to the owner and never to a neighbour", async () => {
  const { viewMark } = await import("../src/routes/lost.ts");
  const row = { id: "m1", where_text: "у ларька", lat: 34.6789, lon: 33.0411, when_step: "now" as const, created_at: new Date("2026-12-08T10:00:00Z") };
  const now = new Date("2026-12-08T11:00:00Z");
  const own = viewMark(row, true, now);
  assertEquals(own.point, { lat: 34.6789, lon: 33.0411 });
  assertEquals(own.where, "у ларька");
  const other = viewMark(row, false, now);
  assert(!("point" in other) && !("where" in other), `a neighbour reads ${JSON.stringify(other)}`);
  assert(!JSON.stringify(other).includes("34.67"), "the point leaked to a neighbour");
  assertEquals(other.when, "now");
  assertEquals(viewMark({ ...row, lat: null, lon: null }, true, now).point, null);
  assertEquals(viewMark({ ...row, where_text: null }, true, now).where, null);
});
