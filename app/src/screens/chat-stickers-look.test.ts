// newdesign4 screen 114 chat-stickers: the chip in a chat opens the sheet in the overlay, Escape or the veil closes it; the set is the node's eight.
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

test("114: Chat.tsx opens the sheet from the chip, draws it in the overlay, sends the pick, closes on Escape", () => {
  const src = read("./Chat.tsx");
  assert.match(src, /data-testid="quick-stickers"/, "no chip opens the sheet");
  assert.match(src, /onClick=\{\(\) => setStickers\(true\)\}/, "the chip does not open it");
  assert.match(src, /\{menu\}\{sheet\}<\/div>/, "the sheet is not in the overlay");
  assert.match(src, /e\.key === "Escape"\) setStickers\(false\)/, "Escape does not close it");
  assert.match(src, /const sheet = stickers && [^?]*view\.safety === null && view\.keysState === "open" \?/, "the sheet shows over the safety code or with the keys not open");
  assert.match(src, /onPick=\{\(\) => \{ setStickers\(false\); void send\(stickerText\(id\)\); \}\}/, "a pick is not sent");
  for (const f of ["chat-stickers", "chat-stickers-tablet", "chat-stickers-laptop"]) assert.match(read(`../nd4/screens/${f}.gen.tsx`), /data-nd4-n="114"/);
  const i18n = read("../i18n.ts");
  assert.equal(i18n.split(`"app.chat.stickers":`).length, 3, "the sheet's title is not in both languages");
});
