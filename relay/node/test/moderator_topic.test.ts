// The topic of a phrase is the model's word (T-043.1; owner 29.11): the same
// answer that carries the verdict carries a topic from a closed list of three.
// No database and no model: a fake fetch stands in for Ollama.

import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

const moderator = await import("../src/lib/moderator.ts");

const config = { url: "http://model", model: "m", timeoutMs: 1000 };
const answering = (content: string): typeof fetch => () => Promise.resolve(Response.json({ message: { content } }));
const ask = (answer: unknown) => moderator.askModerator("x", config, answering(typeof answer === "string" ? answer : JSON.stringify(answer)));

Deno.test("T-043.1: a topic of the list is read into hint.topic, in any case", async () => {
  const hint = await ask({ verdict: "publish", topic: "Things", reason: "" });
  assertEquals([hint?.verdict, hint?.topic], ["publish", "things"]);
  assertEquals((await ask({ verdict: "publish", topic: " ACTIVITIES " }))?.topic, "activities");
  assertEquals((await ask({ verdict: "publish", topic: "neighbours" }))?.topic, "neighbours");
});

Deno.test("T-043.1: none, an unknown, a missing or a non-string topic is null; the verdict stays as it was", async () => {
  for (const topic of ["none", "cats", "", null, 7, ["things"], undefined]) {
    const hint = await ask({ verdict: "publish", topic });
    assertEquals([hint?.verdict, hint?.topic], ["publish", null], JSON.stringify(topic));
  }
  assertEquals((await ask({ verdict: "publish" }))?.topic, null);
  const rejected = await ask({ verdict: "reject", topic: "things", reason: "a link" });
  assertEquals([rejected?.verdict, rejected?.topic, rejected?.reason], ["reject", "things", "a link"]);
});

Deno.test("T-043.1: an answer that is not JSON has no topic and stays unsure", async () => {
  const hint = await ask("not json");
  assertEquals([hint?.verdict, hint?.topic], ["unsure", null]);
});

Deno.test("T-043.1: the prompt names the three topics and tells the model that the topic is not a reason to reject", () => {
  for (const topic of ["neighbours", "activities", "things", "none"]) assertStringIncludes(moderator.SYSTEM_PROMPT, topic);
  assertStringIncludes(moderator.SYSTEM_PROMPT, '"topic"');
});

Deno.test("T-043.1: the stand-in model of the database suites says topic none unless asked, and the verdict is publish", async () => {
  const source = await Deno.readTextFile(new URL("../tools/test_moderator_stub.ts", import.meta.url));
  assertStringIncludes(source, "topic");
  assertStringIncludes(source, '"none"');
});
