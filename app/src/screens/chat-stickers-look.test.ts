// chat-stickers (redesign): the chip in a chat opens the sheet of all; the kit's sheet closes on Escape, the dim and the cross; the set is the node's eight.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { STICKER_IDS } from "../../../depth/core/sticker.ts";
import { STICKER_SHEET } from "./chat-logic.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("114: the sheet's grid is the node's STICKER_IDS, eight, each with an icon", () => {
  assert.equal(STICKER_IDS.length, 8);
  assert.deepEqual(STICKER_SHEET.map((s) => s.id), [...STICKER_IDS]);
  for (const s of STICKER_SHEET) assert.ok(s.icon.length > 0);
});

test("114: Chat.tsx opens the sheet from the chip, sends the pick, closes on Escape", () => {
  const src = read("./Chat.tsx");
  assert.match(src, /onPick: \(\) => setStickers\(true\), off: shut, testid: "quick-stickers"/, "no chip opens the sheet, or it opens with the keys not open");
  assert.match(src, /\{menu\}\{sheet\}<\/div>/, "the sheet is not in the overlay");
  assert.match(src, /<Sheet title=\{say\("app\.chat\.stickers"\)\} onClose=\{\(\) => setStickers\(false\)\} closeTestid="stickers-veil">/, "the sheet does not close");
  assert.match(read("../rw/sheet.tsx"), /if \(e\.key === "Escape"\) \{ e\.stopPropagation\(\); onClose\(\); return; \}/, "Escape does not close it");
  assert.match(src, /const sheet = stickers && [^?]*view\.safety === null && view\.keysState === "open" \?/, "the sheet shows over the safety code or with the keys not open");
  assert.match(src, /onClick=\{\(\) => \{ setStickers\(false\); void send\(stickerText\(id\)\); \}\} data-testid=\{`sticker-\$\{id\}`\}/, "a pick is not sent, or has no mark");
  const i18n = read("../i18n.ts");
  assert.equal(i18n.split(`"app.chat.stickers":`).length, 3, "the sheet's title is not in both languages");
});
