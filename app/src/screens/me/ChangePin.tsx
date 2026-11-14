// newdesign4 134 change-pin (kypros-*.html, generated: me-change-pin*.gen.tsx at 390/820/1440): one PIN at a time — the current,
// the new, its repeat — the line and its second line say which, six places over one field, the pad and the eye; the sixth digit
// of the repeat saves (no Save button). The web's ChangePin through the same call — the platform's changePinAndReseal
// (depth/web-platform/vault_keep.ts): the old PIN proved, the PIN changed, the vault sealed again under the new one, so the next
// reload opens with it. «Forgot it? Use your paper code» (owner 12.11b «Сделать путь») opens the paper-code restore (screen 10,
// Gate.tsx Restore) over Me: the device rises as a clean one — a new session and a vault sealed under the new PIN, the old
// session frozen by the node — because the old seal needs the forgotten PIN. Testids: pin-current, pin-next, pin-again (the
// field of the step), pin-step, pin-paper, error.
import { useContext, useEffect, useState, type ChangeEvent } from "react";
import type { Client } from "@sdk/client.ts";
import { pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH, pinsDiffer, pinsMatch } from "@sdk/register.ts";
import { failedLine, label, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeChangePinScreen } from "../../nd4/screens/me-change-pin.gen";
import { MeChangePinScreenLaptop } from "../../nd4/screens/me-change-pin-laptop.gen";
import { MeChangePinScreenTablet } from "../../nd4/screens/me-change-pin-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { changePinAndReseal } from "../../vault";
import { pinLine } from "../pin-line";
import { pressed } from "../pin-flow";
import { ErrorLine, InPane, refusedStatus } from "./parts";

type Which = "current" | "next" | "again";
const ROWS: Array<[Which, string, string, string]> = [
  ["current", "app.pin.current", "app.pin.current_sub", "pin-current"],
  ["next", "app.pin.next", "app.pin.next_sub", "pin-next"],
  ["again", "app.pin.again", "app.pin.again_sub", "pin-again"],
];
const SLOTS = Array.from({ length: PIN_LENGTH }, (_, k) => k);

export function ChangePin({ client, onDone, onBack, onPaper }: { client: Client; onDone: () => void; onBack: () => void; onPaper?: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
  const [v, setV] = useState<Record<Which, string>>({ current: "", next: "", again: "" });
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const ready = new RegExp(`^\\d{${PIN_LENGTH}}$`).test(v.current) && pinsMatch(v.next, v.again) && !busy;
  async function send() {
    if (!ready) return;
    setBusy(true);
    setRefused(null);
    try {
      const answer = await changePinAndReseal(client, v.current, v.next);
      if (answer.status === 200) return onDone();
      const error = answer.body?.error;
      setRefused(pinLine(pinRefusal({ code: error?.code, status: answer.status, attemptsLeft: error?.attempts_left, retryAfter: answer.retryAfter }), refusedStatus(answer.status)));
      setV({ current: "", next: v.next, again: v.again });
    } catch (e) {
      setRefused(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  const active: Which = v.current.length < PIN_LENGTH ? "current" : v.next.length < PIN_LENGTH ? "next" : "again";
  const [, titleKey, subKey, pinId] = ROWS.find(([which]) => which === active)!;
  const value = v[active];
  // change-pin.svg: no Save button, the sixth digit of the repeat saves; after a refused current PIN the new one and its
  // repeat stay, so the sixth digit of the retyped current PIN saves too (both are deps)
  useEffect(() => { if (ready) void send(); }, [v.current, v.again]);
  const set = (x: string) => setV((was) => ({ ...was, [active]: x }));
  const differ = pinsDiffer(v.next, v.again);
  const Screen = wide === "laptop" ? MeChangePinScreenLaptop : wide === "tablet" ? MeChangePinScreenTablet : MeChangePinScreen;
  return (
    <main className="k-screen nd-screen" data-screen="change-pin" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen key={active} backLabel={label("common.back")} backId="change-pin-back" onBack={onBack} title={say("app.pin.title")}
        stepTitle={say(titleKey)} stepSub={say(subKey)} fieldLabel={say(titleKey)} pinId={pinId}
        filled={SLOTS.map((k) => !shown && k < value.length)} empty={SLOTS.map((k) => k >= value.length)} digits={SLOTS.map((k) => (shown ? value[k] ?? "" : ""))}
        pinType={shown ? "text" : "password"} pinLabel={say(titleKey)} pin={value}
        onPin={(e: ChangeEvent<HTMLInputElement>) => set(pinDigits(e.target.value))} fieldOff={busy} invalid={active === "again" && differ}
        note={<ErrorLine text={differ ? say("reg.pinMismatch") : refused} />}
        press={(k: string) => () => { if (!busy) set(pressed(value, k)); }} padOff={busy} backKeyLabel={say("app.pin.back")}
        eyeLabel={say(shown ? "app.reg.hide" : "app.reg.show")} shown={shown} onEye={() => setShown((x) => !x)}
        paper={!!onPaper && active === "current"} paperText={say("app.pin.paper")} onPaper={onPaper} />
    </main>
  );
}
