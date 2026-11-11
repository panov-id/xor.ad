// w2_arrival-code, -check, -pin (sosed Dusk): the device the identity arrives at (web screens/Arrival.tsx
// and logic/useArrival.ts, depth/ink move.ts MoveIn). Nine characters from the old device, the four check
// characters to compare there while this one waits, and after "it is me" a first PIN, which seals the
// identity on this device as a raise by the paper code does (depth/web-platform/arrive_keep.ts).
// The same testids as the web's: arrive-code, arrive-go, arrive-back, arrive-check, arrive-pin,
// arrive-pin-again, arrive-keep, move-ending, error.
import { brand } from "@brand";
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { arrivalAsking, claimRefusal, deviceLabel, endingOf, MOVE_CODE_LENGTH, newPinReady, typedCode } from "@sdk/move_flow.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import type { MoveState } from "@sdk/transfer_move.ts";
import { failedLine, label, say } from "../i18n";
import { Icon } from "../shell/Icon";
import { flag } from "../shell/icons";
import { EntryScene } from "../shell/EntryScene";
import { Screen } from "../shell/Screen";
import { type Arriving, claimArrival, keepArrived } from "../vault";
import { MOVE_POLL_MS, MoveBar, MoveSheet, useEvery } from "./move-parts";
import { pressed as padPressed } from "./pin-flow";
import { useDrawing } from "../nd4/drawing";
import { useCard } from "../nd4/panel";
import { ArrivalCodeScreen } from "../nd4/screens/arrival-code.gen";
import { ArrivalCodeScreenTablet } from "../nd4/screens/arrival-code-tablet.gen";
import { ArrivalCodeScreenLaptop } from "../nd4/screens/arrival-code-laptop.gen";
import { ArrivalCheckScreen } from "../nd4/screens/arrival-check.gen";
import { ArrivalCheckScreenTablet } from "../nd4/screens/arrival-check-tablet.gen";
import { ArrivalCheckScreenLaptop } from "../nd4/screens/arrival-check-laptop.gen";
import { ArrivalPinScreen } from "../nd4/screens/arrival-pin.gen";
import { ArrivalPinScreenTablet } from "../nd4/screens/arrival-pin-tablet.gen";
import { ArrivalPinScreenLaptop } from "../nd4/screens/arrival-pin-laptop.gen";

// What was typed, as the cells show it: the code's own characters, upper case, nine at most.
const codeChars = (typed: string): string => typed.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, MOVE_CODE_LENGTH);

export function Arrival({ onDone, onBack }: { onDone: (client: Client) => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [into, setInto] = useState<Arriving | null>(null);
  const [state, setState] = useState<MoveState>("claimed");
  const codeInput = useRef<HTMLInputElement | null>(null);
  const pinInput = useRef<HTMLInputElement | null>(null);
  const { clean, complete } = typedCode(code);
  const drawing = useDrawing();
  const card = useCard();

  useEffect(() => { const t = setTimeout(() => codeInput.current?.focus(), 0); return () => clearTimeout(t); }, []);
  useEffect(() => { if (state === "approved") { const t = setTimeout(() => pinInput.current?.focus(), 0); return () => clearTimeout(t); } }, [state]);

  useEvery(MOVE_POLL_MS, () => into?.arrival.state().then(setState).catch((e: Error) => setError(failedLine(e))), !!into && arrivalAsking(state));

  async function claim() {
    if (!complete || busy) { codeInput.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const claimed = await claimArrival(clean, deviceLabel(navigator.userAgent, say("web.transfer.browser")));
      if ("arrival" in claimed) return setInto(claimed);
      const refusal = claimRefusal(claimed);
      setError(refusal ? say(refusal.key, refusal.values) : say("app.move.refused", { status: claimed.status }));
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  async function keep() {
    if (!into || !newPinReady(pin, again) || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { client } = await keepArrived(into, pin);
      onDone(client);
    } catch (e) {
      setError(failedLine(e));
      setBusy(false);
    }
  }

  // arrival-1 has no «next»: the ninth character sends the code (once; a refusal leaves it to retype)
  useEffect(() => { if (!into && complete) void claim(); }, [clean]); // eslint-disable-line react-hooks/exhaustive-deps

  // arrival-3 has no «done»: the repeat typed and matching keeps the PIN (once; a failure leaves the repeat to retype)
  useEffect(() => { if (state === "approved" && newPinReady(pin, again)) void keep(); }, [state, pin, again]);

  // newdesign4 screen 11 from the archive at 390/820/1440: the three boxes of three are the node's nine characters, one real
  // field over them and the device's keyboard (the archive's digit pad cannot type the code's letters, BACKEND_GAPS 08.11)
  if (!into) {
    const typed = codeChars(code);
    const at = typed.length;
    const Drawn = drawing === "laptop" ? ArrivalCodeScreenLaptop : drawing === "tablet" ? ArrivalCodeScreenTablet : ArrivalCodeScreen;
    return (
      <main className="k-screen nd-screen" data-screen="arrival" data-state="code" data-width={drawing} data-bare="">
        <Drawn card={card} backLabel={say("common.back")} onBack={onBack} title={say("app.move.code_title", { name: brand.name })} sub={say("app.move.code_sub")}
          chars={Array.from({ length: MOVE_CODE_LENGTH }, (_, k) => typed[k] ?? "")}
          done={[0, 1, 2].map((g) => at >= (g + 1) * 3)} now={[0, 1, 2].map((g) => at >= g * 3 && at < (g + 1) * 3)} next={[0, 1, 2].map((g) => at < g * 3)}
          codeLabel={say("move.code")} code={typed} onCode={(e) => setCode(codeChars(e.target.value))}
          onPaste={(e) => { e.preventDefault(); setCode(codeChars(e.clipboardData.getData("text"))); }} inputRef={(n) => { codeInput.current = n; }}
          codeOff={busy} invalid={error !== null} error={error && <div data-testid="error"><p className="k-note k-error" role="alert"><Icon d={flag} /><span>{error}</span></p></div>}
          tile={say("app.move.code_where")} quiet={say("app.move.code_quiet")} busy={busy ? <p className="k-sub" role="status">{say("move.deriving")}</p> : null} />
      </main>
    );
  }
  const ending = endingOf(state);
  // newdesign4 screen 12 from the archive at 390/820/1440: the four tiles hold the node's four check signs, not pictures (BACKEND_GAPS 08.11)
  if (!ending && state !== "approved") {
    const Drawn = drawing === "laptop" ? ArrivalCheckScreenLaptop : drawing === "tablet" ? ArrivalCheckScreenTablet : ArrivalCheckScreen;
    return (
      <main className="k-screen nd-screen" data-screen="arrival" data-state={state} data-width={drawing} data-bare="">
        <Drawn card={card} backLabel={say("common.back")} onBack={onBack} title={say("app.move.check_title")} sub={say("app.move.check_sub")}
          check={[...into.arrival.check]} waiting={say("app.move.waiting")} tile={say("app.move.check_tile")} quiet={say("app.move.check_quiet")}
          mismatch={say("app.move.check_mismatch")} cancelText={say("app.move.cancel")} onCancel={onBack}
          error={error && <div data-testid="error"><p className="k-note k-error" role="alert"><Icon d={flag} /><span>{error}</span></p></div>} />
      </main>
    );
  }
  // newdesign4 screen 13 from the archive at 390/820/1440: the new PIN, then its repeat in the same six places, the pad and the eye
  if (state === "approved") {
    const second = pin.length === PIN_LENGTH;   // the row now takes the repeat
    const value = second ? again : pin;
    const set = second ? (v: string) => setAgain(v) : (v: string) => setPin(v);
    const differ = second && again.length === PIN_LENGTH && pin !== again;
    const Drawn = drawing === "laptop" ? ArrivalPinScreenLaptop : drawing === "tablet" ? ArrivalPinScreenTablet : ArrivalPinScreen;
    const slots = Array.from({ length: PIN_LENGTH }, (_, k) => k);
    return (
      <main className="k-screen nd-screen" data-screen="arrival" data-state="approved" data-width={drawing} data-bare="">
        <Drawn card={card} stepLabel={say("web.register.step", { n: 3, m: 3 })} title={say("app.move.pin_title")} sub={say("app.move.pin_sub")}
          filled={slots.map((k) => !shown && k < value.length)} empty={slots.map((k) => k >= value.length)} digits={slots.map((k) => (shown ? value[k] ?? "" : ""))}
          pinType={shown ? "text" : "password"} pinLabel={say(second ? "app.move.repeat_pin" : "app.move.new_pin")} pin={value}
          onPin={(e) => set(pinDigits(e.target.value))} inputRef={(n) => { pinInput.current = n; }} fieldOff={busy} invalid={differ}
          note={<>
            {differ && <p className="nd-note" role="alert" data-testid="pin-mismatch">{say("reg.pinMismatch")}</p>}
            {busy && <p className="nd-sub" role="status">{say("web.register.waiting")}</p>}
            {error && <div data-testid="error"><p className="k-note k-error" role="alert"><Icon d={flag} /><span>{error}</span></p></div>}
          </>}
          tile={say("app.move.pin_tile", { name: brand.name })} quiet={say("app.move.pin_quiet")}
          press={(k) => () => { if (busy) return; if (second && again === "" && k === "back") setPin((p) => p.slice(0, -1)); else set(padPressed(value, k)); }}
          padOff={busy} backKeyLabel={say("app.pin.back")} showPad eyeLabel={say(shown ? "app.reg.hide" : "app.reg.show")} shown={shown} onEye={() => setShown((x) => !x)}
          retry={null} />
      </main>
    );
  }
  const errorBox = error && <div data-testid="error"><p className="k-note k-error" role="alert"><Icon d={flag} /><span>{error}</span></p></div>;
  const view = (() => {
    if (!into) return null;   // drawn above, screen 11 from the archive
    if (ending) {
      return (
        <MoveSheet foot={<button type="button" className="cta cta-quiet" onClick={onBack} data-testid="arrive-back"><span>{say("common.back")}</span></button>}>
          <p className="k-note" data-testid="move-ending">{say(ending)}</p>
          {errorBox}
        </MoveSheet>
      );
    }
    return null;   // drawn above, screen 12 from the archive
  })();
  // only the ending is left in the old shell (11–13 are drawn above): the scene shows the move's mark
  const mark = "move";
  return (
    <Screen name="arrival" title={label("app.move.in_title", { name: brand.name })} className="k-screen" data-state={state}>
      <EntryScene title={say("app.move.in_title", { name: brand.name })} icon={mark} />
      <div className="k-col">
      <MoveBar title={say("app.move.in_title", { name: brand.name })} onBack={onBack} />
      {view}
      </div>
    </Screen>
  );
}
