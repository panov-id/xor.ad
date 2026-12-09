// T-054.2: ads (venue offer cards) only for regulars, owner decision 07.12: more than 10 conversations ever opened.
// No database: a pure function, plus the sources read. The rows (10 → no offer card, 11 → a card) are in offer_report.test.ts.

import { assert, assertEquals, assertMatch, assertStringIncludes } from "jsr:@std/assert@1";
import { ADS_REGULAR_CHATS, seesAds } from "../src/lib/feed_ads.ts";

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));

Deno.test("T-054.2: seesAds — strictly more than ten conversations", () => {
  assertEquals(seesAds(0), false);
  assertEquals(seesAds(10), false);
  assertEquals(seesAds(11), true);
  assertEquals(seesAds(500), true);
  assertEquals(seesAds(-1), false);
  assertEquals(seesAds(Number.NaN), false);
});

Deno.test("T-054.2: the constant is the number in docs/facts/limits.tsv", async () => {
  const tsv = await read("../../../docs/facts/limits.tsv");
  const row = tsv.split("\n").find((l) => l.startsWith("ads.regular.chats\t"));
  assert(row, "no ads.regular.chats row in limits.tsv");
  assertEquals(Number(row.split("\t")[1]), ADS_REGULAR_CHATS);
  assertEquals(ADS_REGULAR_CHATS, 10);
});

Deno.test("T-054.2: the feed asks for offers only when the viewer seesAds, and does not hand the count out", async () => {
  const src = await read("../src/routes/feed.ts");
  assertStringIncludes(src, "seesAds(");
  assertMatch(src, /seesAds\([^)]*\)[\s\S]{0,200}venueOffers\(/);
  assertMatch(src, /SELECT chats_opened FROM identity_stats WHERE identity = \$1/);
  assertEquals(/chats_opened/.test(src.split("\n").filter((l) => /json\(|items:/.test(l)).join("\n")), false);
});
