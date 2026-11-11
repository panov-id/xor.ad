// w2_locked (sosed Dusk, mobile_390_w2_locked): after five minutes without input the page is this and nothing else
// (web screens/Locked.tsx; no name, no count, no mark of anything). The core refuses every signed call until the PIN's
// proof opens it (Client.unlock → POST /vault/share); the node counts the attempts, so a refusal says what it says
// at start-up. Opened, the page goes on where it was. Rules: depth/core/pin_gate.ts.
// The same testids as the web's: lock-pin, locked-timer, error; the PIN's own pad, the sixth digit asks (no lock-go).
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { canOpen, clockText, pinRefusal, secondsLeft, untilOf } from "@sdk/pin_gate.ts";
import { PIN_LENGTH, pinDigits } from "@sdk/register.ts";
import { HeldKey } from "@sdk/transfer.ts";
import { failedLine, say } from "../i18n";
import { idleMs } from "../vault";
import { useDrawing } from "../nd4/drawing";
import { useCard } from "../nd4/panel";
import { LockedScreen } from "../nd4/screens/locked.gen";
import { LockedScreenLaptop } from "../nd4/screens/locked-laptop.gen";
import { LockedScreenTablet } from "../nd4/screens/locked-tablet.gen";
import { pressed as padPressed } from "./pin-flow";
import { pinLine } from "./pin-line";

const DOOR = [LockedScreen, LockedScreenTablet, LockedScreenLaptop] as const;
const cells = Array.from({ length: PIN_LENGTH });

export function Locked({ client, onUnlocked }: { client: Client; onUnlocked: () => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  // "Too soon" also says in how many seconds; that end is the only one this screen knows.
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // SCREENS_spec §8: each refusal vibrates and shakes the dots for a moment, as Unlock does
  const [refusals, setRefusals] = useState(0);
  const [shake, setShake] = useState(false);
  useEffect(() => {
    if (!refusals) return;
    setShake(true);
    try { navigator.vibrate?.(30); } catch { /* no vibration */ }
    // the archive's kshake waits 1 s and runs .45 s; the class comes off after it, so the next refusal shakes again
    const t = setTimeout(() => setShake(false), 1500);
    return () => clearTimeout(t);
  }, [refusals]);
  const input = useRef<HTMLInputElement | null>(null);
  const wide = useDrawing();
  const card = useCard();
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 0); return () => clearTimeout(t); }, []);
  // the sixth digit asks, as on the PIN screen (sheet locked: the pad, no «enter»)
  useEffect(() => { if (pin.length === PIN_LENGTH && !busy) void open(); }, [pin]);
  useEffect(() => {
    if (until === null) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) setUntil(null);
    }, 1000);
    return () => clearInterval(t);
  }, [until]);

  async function open() {
    if (!canOpen(pin, busy)) { input.current?.focus(); return; }
    setBusy(true);
    setRefused(null);
    setUntil(null);
    const typed = pin;
    // The PIN leaves the screen with its proof.
    setPin("");
    try {
      const r = await client.unlock(typed, { hold: HeldKey.hold });
      if (r.ok) return onUnlocked();
      const error = (r.answer.body as { error?: { code?: string; attempts_left?: number } } | null)?.error;
      const refusal = pinRefusal({ code: error?.code, status: r.answer.status, attemptsLeft: error?.attempts_left, retryAfter: r.answer.retryAfter });
      if (refusal.kind === "wait") {
        const end = untilOf(Date.now(), refusal.seconds);
        if (end !== null) { setNow(Date.now()); setUntil(end); }
      }
      setRefused(pinLine(refusal, `${r.answer.status}`));
      setRefusals((n) => n + 1);
    } catch (e) {
      setRefused(failedLine(e));
    }
    setBusy(false);
    input.current?.focus();
  }

  // docs/newdesign4 09 (SCREENS_spec §10): screen 06 as it is, the line grey with the clock, «Locked after N min away»
  // (N is this build's own idle time, vault.ts idleMs); a refusal says itself in the accent
  const line = refused ?? say("app.locked.away", { n: Math.max(1, Math.round(idleMs() / 60_000)) });
  // the archive's markup as is (nd4/screens/locked*.gen.tsx, scripts/design/nd4-extract.py screen 9) at each width; no
  // paper-code key here: the person is seated, a way past the PIN is not this screen's (the key keeps its place unseen)
  return (
    <main className="k-screen nd-screen" data-screen="locked" data-width={wide} data-bare="">
      {(() => { const Screen = DOOR[wide === "laptop" ? 2 : wide === "tablet" ? 1 : 0]; return (
        <Screen card={card} line={line} error={refused !== null} quiet={refused === null} shake={shake}
          filled={cells.map((_, k) => k < pin.length)} empty={cells.map((_, k) => k >= pin.length)} digits={cells.map(() => "")}
          pinType="password" pinLabel={say("web.ui.pinName")} pin={pin} onPin={(e: ChangeEvent<HTMLInputElement>) => setPin(pinDigits(e.target.value))}
          fieldOff={busy} invalid={refused !== null} inputRef={(n) => { input.current = n; }}
          press={(k: string) => () => { if (!busy) setPin(padPressed(pin, k)); }} padOff={busy} backKeyLabel={say("app.pin.back")}
          paperLabel={say("app.unlock.paper")} title={say("app.unlock.title")} keyboard={say("app.unlock.keyboard")} more={null}
          under={<>
            {until !== null && <p className="nd-h1 nd-mid" role="timer" data-testid="locked-timer">{clockText(secondsLeft(until, now))}</p>}
            {busy && <p className="nd-sub" role="status" data-testid="locked-busy">{say("web.unlock.asking")}</p>}
          </>} />); })()}
    </main>
  );
}
