// newdesign4 58 notice-sent: a complaint taken, at 3 widths from the archive, its sample words gone; MoreSheet shows it after a 202
// with the reference; every text in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("58: the archive's screen at 3 widths, sample words gone, MoreSheet shows it with the reference", () => {
  for (const [f, src] of [["notice-sent", "phone"], ["notice-sent-tablet", "tablet"], ["notice-sent-laptop", "laptop"]]) {
    const g = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(g, new RegExp(`^// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-${src}\\.html screen 58`), `${f}: not taken from the archive`);
    assert.doesNotMatch(g, /Thanks, we|A moderator|Back to phrases/, `${f}: the archive's words are written in`);
    for (const id of ["noticed", "noticed-lines", "noticed-back"]) assert.ok(g.includes(`data-testid="${id}"`), `${f}: no ${id}`);
  }
  const f = read("./feed-card.tsx");
  assert.match(f, /if \(panel === "noticed"\) \{/, "feed-card.tsx: a taken complaint does not show screen 58");
  assert.ok(f.includes('lineA={say("app.card.noticed_ref", { ref })}'), "feed-card.tsx: the reference is not shown");
  assert.ok(f.includes("setRef(answer.body.id);\n      setPanel(\"noticed\");"), "feed-card.tsx: screen 58 is not reached after the node takes the complaint");
  const i = read("../i18n.ts");
  for (const k of ["noticed_head", "noticed_ref", "noticed_next", "noticed_back"])
    assert.equal(i.split(`"app.card.${k}":`).length - 1, 2, `i18n.ts: app.card.${k} is not in both languages`);
});
