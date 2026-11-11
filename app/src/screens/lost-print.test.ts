// newdesign4 68 `lost-print`: the flyer's words, its QR's link and code, the way from 65, the archive's screen at three widths.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { flyerLink, flyerWords, qrModules } from "./flyer-logic.ts";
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

test("68: the archive's screen by width, its sample words and sample QR gone, the photo never sent", () => {
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-print${w}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["flyer", "flyer-head", "flyer-qr", "flyer-photo", "flyer-photo-input", "flyer-pdf", "flyer-print"]) assert.match(gen, new RegExp(`data-testid="${id}"`), `lost-print${w}: no ${id}`);
    const body = gen.split("\n").slice(1).join("\n");
    assert.doesNotMatch(body, /Mitsos|Point your camera|never uploaded|Save PDF|Print A4|<rect x="\d+\.\d\d"/, `lost-print${w}: the archive's sample is written in`);
  }
  const c = readFileSync(new URL("./LostPrint.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(c, /client|fetch\(|FormData|upload/i, "LostPrint.tsx: the photo could leave the device");
  assert.match(c, /URL\.createObjectURL\(f\)/);
});
