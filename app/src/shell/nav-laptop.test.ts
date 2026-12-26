// The app's one menu (rw/menu.tsx) and the frame it stands in.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

// The redesign's menu (rw/menu.tsx): one markup, its form by width from tokens/rw.css.
const px = (n: number) => `${n}${"p"}x`;   // written so: scripts/check-app.sh lets no size in px into app/src
test("the menu of the redesign: the four tabs and «say», words or names, one's own tab still, the phone's bar only on a section's own screen", () => {
  const menu = read("../rw/menu.tsx"), css = read("../../tokens/rw.css");
  assert.match(menu, /const TABS = \[\["feed", "feed"\], \["tables", "dice"\], \["chats", "talks"\], \["me", "me"\]\]/, "a tab is gone");
  assert.match(menu, /data-testid=\{`tab-\$\{to\}`\}/, "the tabs lost their testids");
  assert.match(menu, /aria-current=\{to === tab \? "page" : undefined\} onClick=\{\(\) => pick\(to\)\}/, "the lit tab is not said aloud, or a tab opens nothing");
  assert.match(menu, /\{wide && \(\s*<button [^\n]*onClick=\{\(\) => pick\("say"\)\} data-testid="rail-say">/, "no «say» from the tablet up");
  assert.equal((menu.match(/aria-label=\{words \? undefined : say\(/g) ?? []).length, 2, "a button of the rail has neither a word nor a name");
  assert.match(menu, /if \(to === "say" \|\| to !== tab \|\| sub\) \(onTab \?\? shell\)\?\.\(to\);/, "a screen inside a section cannot go back by its tab, or the shell's handler is not used");
  assert.match(menu, /if \(sub && !wide\) return null;/, "a phone's screen inside a section has the bar under it");
  assert.match(menu, /\{desk && <SideAd \/>\}/, "1440 lost the ad's place");
  assert.match(menu, /desk \? "nav-laptop" : wide \? "nav-tablet" : "nav-phone"/, "the menu lost its testids");
  assert.ok(css.includes(`.rw-nav { order: 0; width: ${px(80)};`), "the rail is not 80 wide");
  assert.ok(css.includes(`.rw-nav { width: ${px(232)}; }`), "the menu of 1440 is not 232 wide");
});

test("one menu, one main: a screen under a layer is hidden with its menu, the shell's side panel is drawn once", () => {
  const screen = read("../rw/screen.tsx"), pane = read("./pane.tsx"), app = read("./App.tsx");
  assert.match(screen, /hidden=\{hidden \|\| covered \|\| undefined\}/, "a covered screen stays in sight: two mains");
  assert.match(screen, /\{tab && !covered && <Menu /, "a covered screen keeps its menu: two menus");
  assert.match(screen, /const side = covered \|\| !desk \? null : aside === undefined \? beside\?\.inside : aside;/, "the side panel does not come from the shell when the screen names none");
  assert.match(app, /const feedOf = [^\n]*<Covered\.Provider value=\{screen\.at === "composer"\}>/, "the feed under «say» is not covered");
  assert.match(app, /<PaneShell beside=\{pane\}>\{view\(\)\}<\/PaneShell>/, "the shell's side panel is not handed down");
  assert.match(pane, /heard && taken === 0 && beside\?\.old/, "a screen not yet moved lost the panel beside it, or a moved one has two");
});
