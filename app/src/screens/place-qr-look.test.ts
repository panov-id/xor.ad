// place-qr by its sheet (the owner's word, 28.10): a place QR opened lands on the feed with a question sheet over it
// («look here?», «later», «yes»), not on the place screen. Read from the source: an app that routes the QR elsewhere fails here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");

test("place-qr: the seat with a QR keeps the feed and asks over it", () => {
  assert.match(app, /setQrAsk\(/, "App.tsx: a QR does not raise the question over the feed");
  assert.doesNotMatch(app, /if \(to\.at === "place"\) qrUsed\.current = true;/, "App.tsx: a QR still opens the place screen");
});

test("screen 30: the question is the archive's sheet — Not now, Switch shut until the place is named, no archive text", () => {
  const g = readFileSync(new URL("../nd4/screens/place-qr-ask.gen.tsx", import.meta.url), "utf8"), body = g.split("\n").slice(1).join("\n");
  for (const id of ["place-qr-ask", "place-qr-later", "place-qr-yes"]) assert.ok(g.includes(`"${id}"`), `screen 30 has no ${id}`);
  assert.match(g, /data-testid="place-qr-yes" disabled=\{p\.putOff\}/, "Switch is not held shut");
  assert.doesNotMatch(body, /Kafeneio|Molos|See phrases|Not now|>Switch/, "archive text left in screen 30");
  const ask = app.split("function QrAsk(")[1] ?? "";
  assert.match(ask, /<QrAsk30 wide=\{wide\}/, "App.tsx: the QR question is not the archive's sheet");
  assert.match(ask, /putOff=\{!near\}/, "App.tsx: Switch opens before the place has a name");
});
