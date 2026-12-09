// Every screen in depth has its address (owner 07.11.2026: «роуты привязаны к экранам»): a reload or a typed path
// opens that screen, and the shell's Back keeps the tail. The set of Me's places is read from Me.tsx.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ownsPath, pathOf, seatScreen } from "./router.ts";
import { deepPath, tailOf } from "./shell/deep-path.ts";

const ME = readFileSync(new URL("./screens/me/Me.tsx", import.meta.url), "utf8");
const SUBS = [...(ME.match(/export const SUBS = \[([^\]]+)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);

test("routes: every place Me opens is in SUBS, and each one's address opens Me there (N of M)", () => {
  const opened = new Set([...ME.matchAll(/setSub\("([^"]+)"\)/g)].map((m) => m[1]));
  assert.ok(SUBS.length >= 19, `read ${SUBS.length} places from Me.tsx`);
  for (const o of opened) assert.ok(SUBS.includes(o), `Me opens «${o}» but it has no address in SUBS`);
  let ok = 0;
  for (const s of SUBS) {
    const path = deepPath("/me", s);
    assert.equal(seatScreen(path).at, "me", `${path} does not open Me`);
    assert.equal(tailOf(path, "/me", SUBS), s, `${path} does not land on «${s}»`);
    assert.ok(ownsPath(path, { at: "me" }), `Back would wipe the tail of ${path}`);
    ok++;
  }
  assert.equal(ok, SUBS.length, `${ok} of ${SUBS.length}`);
});

test("routes: a table's address carries its id, the wizard and the list keep their tails apart", () => {
  assert.equal(pathOf({ at: "table", id: "t 1" }), "/table/t%201");
  assert.deepEqual(seatScreen("/table/t%201"), { at: "table", id: "t 1" });
  assert.equal(seatScreen("/tables/new").at, "new-table");
  assert.equal(seatScreen("/tables/new/2").at, "new-table");
  assert.equal(seatScreen("/tables/mine").at, "tables");
  assert.ok(!ownsPath("/tables/new", { at: "tables" }), "the wizard is not a place of the list");
  assert.ok(!ownsPath("/meadow", { at: "me" }));
  assert.equal(seatScreen("/nowhere").at, "feed");
});

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("routes: every cabinet view but the sign-in has its address (N of M read from Cabinet.tsx)", () => {
  const c = src("./screens/cabinet/Cabinet.tsx");
  const places = [...(c.match(/CABINET_PLACES = \[([^\]]+)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const views = [...(c.match(/type View = "loading" \| "sign-in" \| Place/) ? [] : ["?"])];
  assert.deepEqual(views, [], "View is no longer loading | sign-in | Place");
  const opened = new Set([...c.matchAll(/setView\("([^"]+)"\)/g)].map((m) => m[1]).filter((v) => v !== "sign-in"));
  for (const o of opened) assert.ok(places.includes(o), `the cabinet opens «${o}» with no address`);
  assert.match(c, /useDeep<Place>\(base, CABINET_PLACES\)/, "the cabinet's view is not read from its address");
  // the letter's link lands on venues or expired by its own address
  for (const m of c.matchAll(/ok \? "([a-z-]+)" : "([a-z-]+)"/g)) { opened.add(m[1]); opened.add(m[2]); }
  assert.equal(opened.size, places.length, `${opened.size} of ${places.length} places opened by the cabinet`);
});

test("routes: the list's «Mine», the wizard's steps and the open phrase write the address", () => {
  assert.match(src("./screens/tables/Tables.tsx"), /useDeep\("\/tables", TABLES_TABS\)/, "«Mine» is not /tables/mine");
  // the router lets in the list's places by name: each of TABLES_TABS must open the list
  const tabs = [...(src("./screens/tables/Tables.tsx").match(/TABLES_TABS = \[([^\]]+)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(tabs.length > 0, "TABLES_TABS read: 0");
  for (const t of tabs) assert.equal(seatScreen(`/tables/${t}`).at, "tables", `/tables/${t} does not open the list`);
  const nt = src("./screens/tables/NewTable.tsx");
  assert.match(nt, /history\.pushState\(.*, "", stepPath\(w\.step\)\)/, "a wizard step forward pushes no address");
  assert.match(nt, /addEventListener\("popstate"/, "Back does not step the wizard back");
  assert.match(src("./screens/Feed.tsx"), /pushState\(cardEntry\(history\.state, id\), "", cardPath\(id\)\)/, "an open phrase has no /feed/<id>");
});

test("routes: a broken %-escape in the address is no screen of its own, it does not throw (security panel 07.11)", () => {
  for (const p of ["/table/%zz", "/table/%", "/table/%E0"]) assert.doesNotThrow(() => seatScreen(p), `${p} threw`);
  assert.equal(seatScreen("/table/%zz").at, "tables", "a broken table id is the list");
  for (const p of ["/me/%", "/me/%E0", "/me/%zz"]) assert.doesNotThrow(() => tailOf(p, "/me", SUBS), `${p} threw`);
  assert.equal(tailOf("/me/%", "/me", SUBS), null);
  // owner 18.11.2026: the old profile hub is gone; an old bookmark /me/hub-profile opens the front of Me, not the old tiles
  assert.equal(tailOf("/me/hub-profile", "/me", SUBS), null, "/me/hub-profile still opens the old profile hub");
});

// T-049.5.1: a talk opens with words ready in the field (the table's invitation): the route carries `draft`, Chat starts from it
test("chat route: the entry's draft rides on the route; none, none", () => {
  const row = { kind: "chat", id: "c1" };
  assert.deepEqual(seatScreen("/chat", { row, draft: "hello" } as never), { at: "chat", row, draft: "hello" });
  const bare = seatScreen("/chat", { row } as never);
  assert.equal(bare.at, "chat");
  assert.equal((bare as { draft?: string }).draft, undefined);
  const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(src("./router.ts"), /\{ at: "chat"; row: InboxChatRow; draft\?: string \}/, "router.ts: the chat route has no draft");
  assert.match(src("./screens/Chat.tsx"), /useState\(draft \?\? ""\)/, "Chat.tsx: the field does not start from the draft");
  assert.match(src("./shell/App.tsx"), /<Chat key=\{screen\.row\.id\}[^>]*draft=\{screen\.draft\}/, "App.tsx does not hand the draft to Chat");
});
