// docs/newdesign4 screen 57 `notice`: the report is the archive's own screen (its frame and head: back, the title, ?),
// generated whole (nd4/screens/notice-frame*.gen.tsx), not the old bottom sheet with a k-sheet-title (owner 12.11 «старые артефакты»).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const card = read("./feed-card.tsx");
const kit = read("../../tokens/kit.css");

test("57: the report draws the archive's screen at three widths around its body, the sheet steps aside", () => {
  for (const f of ["notice-frame", "notice-frame-tablet", "notice-frame-laptop"]) {
    const gen = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(gen.split("\n")[0], /screen 57 \(family notice-frame/, `${f} is cut from archive screen 57`);
    assert.ok(gen.includes('data-testid="notice-back"') && gen.includes("{p.body}"), `${f}: the back and the body`);
  }
  const notice = card.slice(card.indexOf('if (panel === "notice")'), card.indexOf('if (panel === "menu")'));
  assert.ok(notice.includes("<Frame ") && notice.includes('className="nd-full"'), "the report is the archive's screen filling the layer");
  assert.ok(!notice.includes("k-sheet-title"), "no old sheet title");
  assert.ok(kit.includes(".layer-sheet:has(> .nd-full) { inset: 0;"), "the sheet steps aside for it");
});

// screen 58 `notice-sent`: the taken report fills the layer as the form did; bare, it sat in the bottom sheet below the
// 390 viewport under the scrim (walk NR, 19.11)
test("58: the sent screen fills the layer like the report", () => {
  const sent = card.slice(card.indexOf('if (panel === "noticed")'), card.indexOf('if (panel === "notice")'));
  assert.ok(sent.includes('<div className="nd-full" data-panel="noticed"><Sent '), "the sent screen is wrapped in nd-full");
});
