// GET /tables/:id gives the table's radius (T-049.1): the invite line says «seen within {r}».
// No database: reads the route source; the live answer is covered by the tests with a DB.
import { assert } from "jsr:@std/assert@1";

const src = await Deno.readTextFile(new URL("../src/routes/tables.ts", import.meta.url));
const start = src.indexOf("async function look(");
const end = src.indexOf("async function sit(");
const look = src.slice(start, end);

Deno.test("the table view puts area_radius in its answer", () => {
  assert(start >= 0 && end > start, "look() not found in routes/tables.ts");
  assert(/area_radius:\s*table\.area_radius/.test(look), "look() answer has no `area_radius: table.area_radius`");
});

Deno.test("the table view keeps the author's place out of its answer", () => {
  const outside = look.replace(/quantise\([^)]*\)/g, "");
  assert(!/\blat:\s*table\.lat/.test(outside), "look() answer gives the exact lat");
  assert(!/\blon:\s*table\.lon/.test(outside), "look() answer gives the exact lon");
});
