// GET /feed?topic= (T-043.3): the viewer's filter by the topic the node's model set. No database:
// readTopic is a function of the URL, and the route's SQL and card are read as sources. The rows are
// in feed_publish.test.ts (the database suite).

import { assertEquals, assertMatch, assertStringIncludes, assertThrows } from "jsr:@std/assert@1";

const { readTopic, TOPICS } = await import("../src/lib/feed_topic.ts");

const at = (query: string) => new URL(`http://node/feed${query}`);

Deno.test("T-043.3: no topic parameter is no filter", () => {
  assertEquals(readTopic(at("?lat=1&lon=2&radius=500")), null);
});

Deno.test("T-043.3: each topic of the list is read as itself", () => {
  assertEquals([...TOPICS], ["neighbours", "activities", "things"]);
  for (const topic of TOPICS) assertEquals(readTopic(at(`?topic=${topic}`)), topic);
  assertEquals(readTopic(at("?topic=things")), "things");
});

Deno.test("T-043.3: an unknown, empty or differently cased topic is refused, not ignored", () => {
  for (const bad of ["cat", "", "Things", "all", "none", "things,activities"]) {
    assertThrows(() => readTopic(at(`?topic=${encodeURIComponent(bad)}`)), Error, "topic must be one of", bad);
  }
});

Deno.test("T-043.3: the route refuses with 400, filters on f.topic, shows the topic, and keeps tables and offers out of a topic", async () => {
  const route = await Deno.readTextFile(new URL("../src/routes/feed.ts", import.meta.url));
  assertStringIncludes(route, "readTopic(url)");
  assertStringIncludes(route, 'refuse("invalid_body", (error as Error).message, 400)');
  assertMatch(route, /\(\$16::text IS NULL OR f\.topic = \$16\)/);
  assertMatch(route, /f\.kind,\s*f\.topic/);
  assertMatch(route, /\.\.\.\(row\.topic \? \{ topic: row\.topic \} : \{\}\)/);
  assertMatch(route, /cursorAt \|\| topic \|\| !caller\.brand \? \[\]/);
  assertMatch(route, /cursorAt \|\| topic \? \[\] : await tablesForFeed/);
});
