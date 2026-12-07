// The report of the topic measurement (tools/topic_corpus.ts), read with no
// model: the corpus holds ten ordinary neighbour phrases per topic, and the
// report counts how often the topic and the verdict came out as expected.

import { assertEquals } from "jsr:@std/assert@1";

const { TOPIC_CORPUS, topicReport } = await import("../tools/topic_corpus.ts");

Deno.test("T-043.7: the corpus holds ten phrases for each of the three topics, all expected to publish", () => {
  for (const topic of ["neighbours", "activities", "things"]) {
    assertEquals(TOPIC_CORPUS.filter((s) => s.topic === topic).length, 10, topic);
  }
  assertEquals(TOPIC_CORPUS.length, 30);
  assertEquals(new Set(TOPIC_CORPUS.map((s) => s.text)).size, 30, "a phrase twice");
});

Deno.test("T-043.7: the report counts the topic matches and the right verdicts", () => {
  const report = topicReport([
    { topic: "things", text: "a", verdict: "publish", got: "things" },
    { topic: "things", text: "b", verdict: "publish", got: null },
    { topic: "activities", text: "c", verdict: "reject", got: "activities" },
    { topic: "neighbours", text: "d", verdict: "failed", got: null },
  ]);
  assertEquals(report.n, 4);
  assertEquals(report.topic_match, 2);
  assertEquals(report.topic_share, 0.5);
  assertEquals(report.verdict_right, 2);
  assertEquals(report.verdict_share, 0.5);
  assertEquals(report.by_topic.things, { n: 2, match: 1 });
  assertEquals(report.wrong_topic, ["things: b → none", "neighbours: d → none"]);
});

Deno.test("T-043.7: an empty run gives zero shares, not NaN", () => {
  const report = topicReport([]);
  assertEquals([report.n, report.topic_share, report.verdict_share], [0, 0, 0]);
});
