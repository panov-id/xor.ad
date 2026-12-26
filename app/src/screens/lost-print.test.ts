// newdesign4 68 `lost-print`: the flyer's words, its QR's link and code, the way from 65, the redesign's screen (T-090.9).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FLYER_PX, flyerLink, flyerWords, flyerZoom, qrModules } from "./flyer-logic.ts";
import { seatScreen } from "../router.ts";

test("68: the first sentence is the head, the rest under it", () => {
  assert.deepEqual(flyerWords("Grey cat, Mitsos. Shy, white paw. Last seen: Molos"), { head: "Grey cat, Mitsos", rest: "Shy, white paw. Last seen: Molos" });
  assert.deepEqual(flyerWords("  Рыжий пёс  "), { head: "Рыжий пёс", rest: "" });
  assert.deepEqual(flyerWords("Кот! Белая лапа."), { head: "Кот!", rest: "Белая лапа." });
});

test("68: the QR leads to the notice's page on the node, and the code is a real QR of it", () => {
  assert.equal(flyerLink("https://sosed.place/", "a b/c"), "https://sosed.place/l/a%20b%2Fc");
  const dark = new Set(["0,0", "1,2"]);
  assert.deepEqual(qrModules({ getModuleCount: () => 3, isDark: (r, c) => dark.has(`${r},${c}`) }), { size: 3, d: "M0 0h1v1h-1zM2 1h1v1h-1z" }, "a module at row r, column c is drawn at x=c, y=r");
  const c = readFileSync(new URL("./LostPrint.tsx", import.meta.url), "utf8");
  assert.match(c, /c\.addData\(flyerLink\(location\.origin, id\)\)/, "LostPrint.tsx: the QR does not carry the notice's link");
});

test("68: a flyer rides in its history entry; a typed /flyer is the feed", () => {
  assert.deepEqual(seatScreen("/flyer", { id: "x1", text: "Cat." }), { at: "flyer", id: "x1", text: "Cat." });
  assert.deepEqual(seatScreen("/flyer", null), { at: "feed" });
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  assert.match(app, /if \(screen\.lost && result\.state === "published"\) \{[^\n]*setScreen\(\{ at: "flyer"/, "App.tsx: a posted lost notice does not go on to its flyer");
  assert.match(app, /case "flyer": return seated \? <LostPrint /, "App.tsx: the flyer is not drawn");
});

test("68: the redesign's screen: the flyer prints at the A4 width from each drawing, the photo is never sent", () => {
  const c = readFileSync(new URL("./LostPrint.tsx", import.meta.url), "utf8"), parts = readFileSync(new URL("./print-parts.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(c, /\.gen"/, "LostPrint.tsx: the archive's drawing is back");
  assert.match(c, /<RwScreen name="lost-print"[^>]* tab="feed" sub/, "LostPrint.tsx: not the redesign's screen");
  for (const id of ["composer-back", "flyer", "flyer-head", "flyer-text", "flyer-qr", "flyer-photo-img", "flyer-pdf", "flyer-print"]) assert.ok(c.includes(`estid="${id}"`), `LostPrint.tsx: no ${id}`);
  for (const id of ["photo", "photo-input", "photo-note"]) assert.ok(parts.includes("data-testid={`${testid}-" + id + "`}"), `print-parts.tsx: no ${id}`);
  assert.equal(c.split("window.print()").length - 1, 2, "LostPrint.tsx: «Save PDF» or «Print A4» does nothing");
  assert.match(c, /<Paper testid="flyer" width=\{FLYER_PX\[wide\]\} zoom=\{flyerZoom\(wide\)\}/, "LostPrint.tsx: the sheet is not as wide as FLYER_PX says");
  for (const wide of ["phone", "tablet", "laptop"] as const) assert.ok(Math.abs(flyerZoom(wide) * FLYER_PX[wide] - 794) < 1, `the flyer from ${wide} is not 210 mm wide`);
  for (const [name, src] of [["LostPrint.tsx", c], ["print-parts.tsx", parts]]) assert.doesNotMatch(src, /client|fetch\(|FormData|upload/i, `${name}: the photo could leave the device`);
  assert.match(parts, /URL\.createObjectURL\(f\)/);
});
