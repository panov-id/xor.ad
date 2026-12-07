// A stand-in moderator model for the database suites (scripts/run-relay-database-tests.sh).
// Since owner 17.11.2026 a node with no model publishes nothing, so a suite that
// publishes needs a model. This one answers like Ollama's /api/chat and says
// "publish" to every text. The rules still refuse a link or a contact before the
// model is asked (src/lib/moderator.ts OFFER_FLAGS), and a suite that needs a
// rejecting model starts its own. Never used outside the test network.
const port = Number(Deno.env.get("STUB_PORT") ?? "11434");
Deno.serve({ port, hostname: "0.0.0.0" }, async (req) => {
  const path = new URL(req.url).pathname;
  if (req.method === "POST" && path === "/api/chat") {
    // The topic (T-043): "none", unless the phrase carries a marker "topic:things" (or
    // neighbours, activities), which a suite writes to see a topic reach the row.
    const asked = await req.json().catch(() => ({})) as { messages?: Array<{ content?: string }> };
    const phrase = String(asked.messages?.at(-1)?.content ?? "");
    const topic = /topic:(neighbours|activities|things)/.exec(phrase)?.[1] ?? "none";
    return Response.json({ message: { content: JSON.stringify({ verdict: "publish", topic, reason: "" }) } });
  }
  return new Response("not found", { status: 404 });
});
