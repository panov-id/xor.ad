// T-049.7: a talk's line that holds a link to a table is drawn as the table's card with «Sit down». Read from the sources.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("Chat.tsx: a line with a table link is a card with «Sit down»; the other lines stay bubbles", () => {
  const src = read("./Chat.tsx");
  assert.match(src, /tableIdOf\(l\.text, location\.origin\)/, "the line is not tested for a table link");
  assert.match(src, /data-testid="talk-table-card"/, "no card");
  assert.match(src, /data-testid="talk-table-sit"/, "no «Sit down»");
  assert.match(src, /onTable\?\.\(tableId\)/, "«Sit down» does not go to the table");
  assert.match(src, /data-testid=\{testid\}>\{words\}<\/p>/, "the plain bubble changed");
  assert.match(src, /app\.table\.card_sit/, "no word on the button");
  assert.match(read("../shell/App.tsx"), /onTable=\{toTable\}/, "App does not give Chat the way to a table");
});
