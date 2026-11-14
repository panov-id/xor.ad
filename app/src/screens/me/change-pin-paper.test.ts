// 134 «Forgot it? Use your paper code» (owner 12.11b «Сделать путь»): the archive's row under the current PIN opens the
// paper-code restore over Me (App.tsx gate «restore», Gate.tsx Restore: a clean-device raise, the new PIN seals the vault).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("134: the paper-code row shows on the current-PIN step and leads to the restore by the code", () => {
  const pin = read("./ChangePin.tsx");
  assert.ok(pin.includes('paper={!!onPaper && active === "current"} paperText={say("app.pin.paper")} onPaper={onPaper}'), "ChangePin.tsx: the row is not drawn on the current-PIN step");
  assert.ok(read("./Me.tsx").includes("<ChangePin client={client} onDone={done} onBack={home} onPaper={onPaper} />"), "Me.tsx: the row leads nowhere");
  assert.ok(read("../../shell/App.tsx").includes('onPaper={() => gate({ at: "restore" })}'), "App.tsx: the row does not open the restore by the paper code");
  const gen = read("../../nd4/screens/me-change-pin.gen.tsx");
  assert.ok(gen.includes('data-testid="pin-paper"') && gen.includes("p.onPaper"), "me-change-pin.gen.tsx: the archive's row is not generated");
  const i = read("../../i18n.ts");
  assert.equal(i.split('"app.pin.paper":').length - 1, 2, "i18n.ts: app.pin.paper is not in both languages");
});

test("134: over the seated identity the restore keeps the raised keys and refuses a code of someone else", () => {
  const gate = read("../Gate.tsx");
  assert.ok(gate.includes("{!over && <button"), "Gate.tsx: «back» on the PIN step drops keys the node already moved here");
  assert.ok(gate.includes("over && result.identityId !== over") && gate.includes("result.drop()"), "Gate.tsx: a code of another identity is seated over this one");
  assert.ok(read("../../shell/App.tsx").includes("<Restore over={seated?.client.identityId}"), "App.tsx: the restore does not know whom it is opened over");
  assert.equal(read("../../i18n.ts").split('"app.restore.other":').length - 1, 2, "i18n.ts: app.restore.other is not in both languages");
});
