// The topic of a phrase is kept in feed_messages.topic (T-043.2, db/099): written in the
// publishing UPDATE, from what the model said. No database: the sources are read.
// The row itself is in feed_publish.test.ts (the database suite).

import { assert, assertEquals, assertMatch, assertStringIncludes } from "jsr:@std/assert@1";

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));

Deno.test("T-043.2: migration 099 adds feed_messages.topic, null or one of the three", async () => {
  const sql = await read("../db/099_feed_topic.sql");
  assertMatch(sql, /ALTER TABLE feed_messages\s+ADD COLUMN (IF NOT EXISTS )?topic text/i);
  assertMatch(sql, /CHECK \(topic IN \('neighbours', ?'activities', ?'things'\)\)/);
  assertEquals(/topic text[^,;]*NOT NULL/i.test(sql), false, "a phrase with no topic must stay possible");
});

Deno.test("T-043.2: 099 is above every migration before it", () => {
  const names = [...Deno.readDirSync(new URL("../db/", import.meta.url))].map((e) => e.name).filter((n) => n.endsWith(".sql")).sort();
  assert(names.includes("099_feed_topic.sql") && names.at(-1)! >= "099_feed_topic.sql", "099 is missing or not below the last file");
});

Deno.test("T-043.2: publishLocked writes the topic in the same UPDATE that makes the phrase visible", async () => {
  const source = await read("../src/lib/feed_verdict.ts");
  const start = source.indexOf("export async function publishLocked");
  const body = source.slice(start, source.indexOf("// Refused. The row is deleted", start));
  assertMatch(body, /topic: Topic \| null/);
  assertMatch(body, /SET visible_at = now\(\), expires_at = now\(\) \+ \$\{SPAN_BY_KIND\},\s*topic = \$2/);
  assertMatch(body, /\[id, topic\]/);
});

Deno.test("T-043.2: publishPhrase takes the topic and the route passes the model's", async () => {
  const verdict = await read("../src/lib/feed_verdict.ts");
  assertMatch(verdict, /export async function publishPhrase\(id: string, topic: Topic \| null = null\)/);
  assertStringIncludes(verdict, "publishLocked(run, id, topic)");
  const route = await read("../src/routes/feed.ts");
  assertStringIncludes(route, "publishPhrase(id, judgement.hint?.topic ?? null)");
});
