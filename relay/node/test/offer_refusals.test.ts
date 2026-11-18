// Owner 17.11.2026 (security plan row 16): a link or a phone is refused wherever people write, and the
// refusal offers a venue offer (offer: true). The set is read from the code: every route that asks
// judge() or judgeWord() must pass offerOf(...) into its refusal, so a new writing route without it fails.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { judge, offerOf } from "../src/lib/moderator.ts";

const SRC = new URL("../src/", import.meta.url);

async function routeFiles(): Promise<string[]> {
  const out: string[] = [];
  for await (const e of Deno.readDir(new URL("routes/", SRC))) if (e.name.endsWith(".ts")) out.push(`routes/${e.name}`);
  return out.sort();
}

Deno.test("every route that judges written text gives its refusal offerOf", async () => {
  const judging: string[] = [];
  for (const f of await routeFiles()) {
    const text = await Deno.readTextFile(new URL(f, SRC));
    // One verdict per line: chat_games.ts asks judgeWord on either branch of one expression.
    const asks = text.split("\n").filter((l) => /await judge(Word)?\(/.test(l)).length;
    if (asks === 0) continue;
    judging.push(f);
    // The import line names offerOf too; only calls are counted.
    const given = text.split("\n").filter((l) => !/^\s*import\b/.test(l)).join("\n").match(/offerOf\(/g)?.length ?? 0;
    assert(given >= asks, `${f}: ${asks} verdicts asked, ${given} refusals carry offerOf`);
  }
  assert(judging.length >= 6, `the judging routes were not found: ${judging.join(", ")}`);
});

Deno.test("a link or a contact is refused before the model, with the offer; no model refuses everything", async () => {
  let asked = 0;
  const fetcher = (() => { asked++; return Promise.resolve(new Response('{"message":{"content":"{\\"verdict\\":\\"publish\\"}"}}')); }) as typeof fetch;
  const config = { url: "http://model.invalid", model: "m", timeoutMs: 1000 } as never;
  for (const flags of [["link"], ["contact"], ["contact", "offer"]]) {
    const j = await judge({ kind: "phrase", text: "x", flags }, { config, fetcher });
    assertEquals([j.publish, j.offer, offerOf(j)], [false, true, { offer: true }], `flags ${flags}`);
  }
  assertEquals(asked, 0, "a link or a contact reached the model");
  const none = await judge({ kind: "phrase", text: "кто на каток?", flags: [] }, { config: null });
  assertEquals([none.publish, none.offer], [false, undefined], "with no model a phrase was published");
  const offerOnly = await judge({ kind: "phrase", text: "скидка", flags: ["offer"] }, { config: null });
  assertEquals(offerOnly.offer, undefined, "the offer flag alone suggested an offer");
});
