// w2_unlock (sosed Dusk, mobile_390_w2_unlock): a device that remembers an identity asks the PIN (web
// screens/Unlock.tsx, its rules are the SDK's: depth/core/pin_gate.ts, unlock.ts). The PIN goes to the node, which
// counts the misses and says how many are left; the refusal is the coral box. Ten misses close entry, and the way
// out of that, and of a seal that does not open, is the paper code.
// The same testids as the web's: unlock-pin, unlock-restore, forget, error. New design (NEWDESIGN_PLAN §7 step 5; sheets
// unlock, unlock-error, forget-confirm): the PIN's own pad, the sixth digit asks the node by itself; «forget» opens a
// screen of its own with the price and two buttons (forget-cancel, forget-sure), never a second tap on the same spot.
// The sheet greets by name ("Welcome back, Alex"); the record keeps none (the web's Locked draws no name either:
// nothing of the person on a screen before the PIN), so the greeting is the words alone.
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import type { Record_ } from "@sdk/enroll.ts";
import { canOpen, pinRefusal } from "@sdk/pin_gate.ts";
import { PIN_LENGTH, pinDigits } from "@sdk/register.ts";
import { brand } from "@brand";
import { say } from "../i18n";
import { ConfirmDanger } from "../nd4/screens/confirm.gen";
import { NdIcon } from "../shell/NdIcon";
import { forget, unlockAfterReload } from "../vault";
import { useDrawing } from "../nd4/drawing";
import { useCard } from "../nd4/panel";
import { EnterUnlockScreen } from "../nd4/screens/enter-unlock.gen";
import { EnterUnlockScreenLaptop } from "../nd4/screens/enter-unlock-laptop.gen";
import { EnterUnlockScreenTablet } from "../nd4/screens/enter-unlock-tablet.gen";
import { EnterUnlockErrorScreen } from "../nd4/screens/enter-unlock-error.gen";
import { EnterUnlockErrorScreenLaptop } from "../nd4/screens/enter-unlock-error-laptop.gen";
import { EnterUnlockErrorScreenTablet } from "../nd4/screens/enter-unlock-error-tablet.gen";
import { pressed as padPressed } from "./pin-flow";
import { pinLine } from "./pin-line";

const DOOR = [EnterUnlockScreen, EnterUnlockScreenTablet, EnterUnlockScreenLaptop] as const;
const ERROR = [EnterUnlockErrorScreen, EnterUnlockErrorScreenTablet, EnterUnlockErrorScreenLaptop] as const;
const cells = Array.from({ length: PIN_LENGTH });

export function Unlock({ record, onDone, onForget, onRestore }: {
  record: Record_; onDone: (client: Client, wrapSame: boolean) => void; onForget: () => void; onRestore: () => void;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Entry closed until the paper code: the node refuses every PIN, so the button says so by not going.
  const [closed, setClosed] = useState(false);
  const [sure, setSure] = useState(false);
  // the misses seen on this screen (the dots ring and shake on each) and the attempts the node says are left
  const [refusals, setRefusals] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const forgetting = useRef(false);   // «wipe it» runs once, however fast the taps
  const input = useRef<HTMLInputElement | null>(null);
  const wide = useDrawing();
  const card = useCard();
  // The screen's own focus goes to the title (Screen); the PIN takes it after that, as the sheet's caret ring shows.
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 0); return () => clearTimeout(t); }, []);
  // the sixth digit asks the node, as the sheet has no «enter» button
  // SCREENS_spec §8: a refusal buzzes once
  useEffect(() => { if (refusals) try { navigator.vibrate?.(30); } catch { /* no vibration */ } }, [refusals]);
  useEffect(() => { if (pin.length === PIN_LENGTH && !busy && !closed) void unlock(); }, [pin]);

  async function unlock() {
    if (!canOpen(pin, busy, closed)) { input.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const r = await unlockAfterReload(record, pin);
      if (r.ok) { setPin(""); return onDone(r.opened.client, r.opened.wrapSame); }
      const refusal = pinRefusal({ code: r.code, attemptsLeft: r.attemptsLeft, retryAfter: r.retryAfter });
      setClosed(refusal.kind === "locked");
      setRefusals((n) => n + 1);
      if (refusal.kind === "mismatch" && refusal.left !== undefined) setLeft(refusal.left);
      setError(refusal.kind === "mismatch" && refusal.left !== undefined ? say("app.unlock.wrong", { n: refusal.left }) : pinLine(refusal, say("web.vault.pinWrong")));
    } catch {
      // The node gave its share and the seal on the disk did not open with it (WebCrypto's error has no words):
      // only the paper code gets back, as the web says.
      setError(say("pin.locked"));
      setRefusals((n) => n + 1);
    }
    setPin("");
    setBusy(false);
    input.current?.focus();
  }

  if (sure) return <ForgetConfirm onCancel={() => setSure(false)} onForget={async () => { if (forgetting.current) return; forgetting.current = true; try { await forget(); onForget(); } finally { forgetting.current = false; } }} />;

  // docs/newdesign4 06 (the line asks) and 07 (the refusal in the accent, the tries left): the archive's markup as is, at each
  // width; «⋯» to 08, the wait, «Forgot it? Use your paper code» after the third miss are the app's own small pieces.
  const off = busy || closed;
  const common = {
    card, line: error ?? say("app.unlock.enter"), title: say("app.unlock.title"), keyboard: say("app.unlock.keyboard"),
    filled: cells.map((_, k) => k < pin.length), empty: cells.map((_, k) => k >= pin.length), digits: cells.map(() => ""),
    pinType: "password" as const, pinLabel: say("web.ui.pinName"), pin, onPin: (e: ChangeEvent<HTMLInputElement>) => setPin(pinDigits(e.target.value)),
    fieldOff: off, invalid: !!error, inputRef: (n: HTMLInputElement | null) => { input.current = n; },
    press: (k: string) => () => { if (!off) setPin(padPressed(pin, k)); }, padOff: off, backKeyLabel: say("app.pin.back"),
    paperLabel: say("app.unlock.paper"), onPaper: onRestore,
    more: <button type="button" className="nd-more" aria-label={say("app.unlock.more")} onClick={() => setSure(true)} data-testid="forget"><span aria-hidden="true">⋯</span></button>,
    under: <>
      {busy && <p className="nd-sub" role="status" data-testid="unlock-busy">{say("web.unlock.asking")}</p>}
      {refusals >= 3 && <p className="nd-have" data-testid="unlock-forgot">{say("app.unlock.forgot")} <button type="button" className="nd-link" onClick={onRestore}>{say("app.unlock.use_paper")}</button></p>}
      {(closed || refusals >= 5) && <p className="nd-have"><button type="button" className="nd-link" onClick={() => setSure(true)} data-testid="not-you">{say("app.unlock.not_you")}</button></p>}
    </>,
  };
  const Screen = (error ? ERROR : DOOR)[wide === "laptop" ? 2 : wide === "tablet" ? 1 : 0];
  return (
    <main className="k-screen nd-screen" data-screen={error ? "unlock-error" : "unlock"} data-width={wide} data-bare="">
      <Screen {...common} error={error ?? ""} showTries={left !== null && left <= 5} tries={[0, 1, 2, 3, 4].map((i) => left !== null && i >= 5 - left)} />
    </main>
  );
}

/** docs/newdesign4 08 forget-confirm (SCREENS_spec §9, the one layout of every confirmation): back, the device's mark in its
 *  ring, two lines of title, two of what it means, the quiet price over the buttons, «Cancel» a tile and «Forget» outlined
 *  in the accent with the bin: a dangerous act is never filled. The identity on the node is not touched. */
function ForgetConfirm({ onCancel, onForget }: { onCancel: () => void; onForget: () => void }) {
  return (
    <main className="k-screen nd-screen" data-screen="forget-confirm">
      <div className="nd-col nd-confirm">
        <header className="nd-head"><button type="button" className="nd-back" aria-label={say("app.reg.back")} onClick={onCancel}><NdIcon name="back" /></button></header>
        <ConfirmDanger id="forget-body" mark={<NdIcon name="device" />}
          title={<>{say("app.forget.title_1", { name: brand.name })}<br />{say("app.forget.title_2")}</>}
          lead={<>{say("app.forget.sub_1", { name: brand.name })}<br />{say("app.forget.sub_2")}</>}
          price={<>{say("app.forget.price_1")}<br />{say("app.forget.price_2")}</>}
          cancelId="forget-cancel" cancelText={say("app.forget.cancel")} onCancel={onCancel}
          okId="forget-sure" okText={say("app.forget.sure")} okMark={<NdIcon name="trash" />} onOk={onForget} />
      </div>
    </main>
  );
}
