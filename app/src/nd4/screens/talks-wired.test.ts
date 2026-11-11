// The talk's screens (113 talk, 116 chat-more, 117 chat-fade, 118 chat-game, 119 chat-offer, 123 chat-end-confirm) come from the archive's markup
// (families in scripts/design/nd4-families/talks.py): the app draws each through its generated component, not through markup of its own.
// The set is read from the generated files' headers, so a family added there without a screen in the app fails here.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const dir = new URL("./", import.meta.url);
const read = (p: string | URL) => readFileSync(p, "utf8");
const TALK_SCREENS = new Set([113, 116, 117, 118, 119, 123]);
const APP = ["Chat.tsx", "chat-menu.tsx", "chat-game.tsx"].map((f) => read(new URL(`../../screens/${f}`, import.meta.url)));

// family -> the archive screen it is made from
const families = readdirSync(dir).filter((f) => f.endsWith(".gen.tsx")).flatMap((f) => {
  const m = read(new URL(f, dir)).match(/screen (\d+) \(family ([\w-]+): /);
  return m && TALK_SCREENS.has(Number(m[1])) ? [{ file: f, screen: Number(m[1]), family: m[2] }] : [];
});

test("talks: every screen of the zone has a family, and its width variants are drawn too", () => {
  const got = new Set(families.map((f) => f.screen));
  assert.deepEqual([...got].sort(), [...TALK_SCREENS].sort(), `families found for ${got.size} of ${TALK_SCREENS.size} screens: ${[...got]}`);
});

test("talks: the app draws every generated component of the zone", () => {
  assert.ok(families.length >= TALK_SCREENS.size, `${families.length} generated files`);
  for (const { file, family } of families) {
    const module = file.replace(/\.tsx$/, "");
    const name = [...read(new URL(file, dir)).matchAll(/export function (\w+)/g)].map((m) => m[1])[0];
    const user = APP.find((src) => src.includes(`nd4/screens/${module}"`));
    assert.ok(user, `${family}: no app file imports ${module}`);
    assert.ok(user.includes(`<${name} `) || user.includes(`{${name}}`) || new RegExp(`=\\s*[^;]*\\b${name}\\b`).test(user), `${family}: ${name} is imported but not drawn`);
  }
});

test("talks: the sheets and the picker carry the ids the crowd clicks", () => {
  const gen = (n: string) => read(new URL(`${n}.gen.tsx`, dir));
  assert.ok(gen("chat-more").includes('data-testid="menu-close"') && gen("chat-more").includes('data-testid="chat-menu"'));
  assert.ok(gen("chat-fade").includes('data-testid="menu-close"'));
  assert.ok(gen("chat-end-confirm").includes('data-testid="menu-back"'));
  for (const id of ["game-propose", "game-hide", "game-pick-chess", "game-pick-backgammon"]) assert.ok(gen("chat-game").includes(`"${id}"`), `${id} is gone from the picker`);
  for (const id of ["game-accept", "game-decline"]) assert.ok(gen("chat-offer").includes(`"${id}"`), `${id} is gone from the card`);
  for (const id of ["chat-back", "chat-ring", "chat-more", "chat-help", "starter-chip"]) assert.ok(gen("talk").includes(`"${id}"`), `${id} is gone from the talk`);
});

test("talks: the picker tiles are the games the app offers, no more, no fewer", () => {
  const src = read(new URL("../../screens/chat-game.tsx", import.meta.url));
  const ids = [...(src.match(/TILE_IDS = \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
  const drawn = [...gen_tiles()].sort();
  assert.deepEqual([...ids].sort(), drawn, "TILE_IDS and the archive's twelve tiles differ");
  const tile = src.slice(src.indexOf("const TILE:"), src.indexOf("const CHAT_GAMES"));
  for (const id of ids) assert.ok(new RegExp(`\\b${id}:`).test(tile), `${id} has no tile look`);
});

function gen_tiles(): Set<string> {
  return new Set([...read(new URL("chat-game.gen.tsx", dir)).matchAll(/data-testid="game-pick-(\w+)"/g)].map((m) => m[1]));
}
