// w4_me-reset ("Start again"): what cannot be undone said on the screen, what goes with it counted on the spot
// (depth/core/me.ts resetCounts), the PIN, "Close it for good". The web's StartAgain through the same calls:
// client.closeIdentity(typed), then this device forgets the identity (the platform's forget) and the splash opens.
// Testids (the web's): reset-warning, reset-code, reset-pin, reset-go, error.
import { useEffect, useId, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { resetCounts } from "@sdk/me.ts";
import { pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import { failedLine, label, say } from "../../i18n";
import { RESET_ICON_PAPER, RESET_ICON_PHRASES, RESET_ICON_TALKS, RESET_WIDE, ResetBody147, ResetPrompt, ResetRow } from "../../nd4/screens/reset.gen";
import { useDrawing } from "../../nd4/drawing";
import { forget } from "../../vault";
import { pinLine } from "../pin-line";
import { pressed } from "../pin-flow";
import { Cells, PinPad } from "../register-parts";
import { ErrorLine, refusedStatus, SubPage } from "./parts";

export function Reset({ client, onClosed, onBack }: { client: Client; onClosed: () => void; onBack: () => void }) {
  const [counts, setCounts] = useState<{ phrases: number; chats: number } | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const field = useId();
  const wide = useDrawing();
  useEffect(() => { resetCounts(client).then(setCounts).catch((e: Error) => setRefused(failedLine(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = pin.length === PIN_LENGTH && counts !== null && !busy;
  // six digits typed before the counts came: the sixth press found nothing to send with, so they go once the counts are here
  useEffect(() => { if (counts !== null && pin.length === PIN_LENGTH && !busy) void send(pin); }, [counts]); // eslint-disable-line react-hooks/exhaustive-deps
  async function send(typed: string) {
    if (typed.length !== PIN_LENGTH || counts === null || busy) return;
    setBusy(true);
    setRefused(null);
    try {
      const answer = await client.closeIdentity(typed);
      if (answer.status === 200) { await forget(); return onClosed(); }
      const error = answer.body?.error;
      setRefused(pinLine(pinRefusal({ code: error?.code, status: answer.status, attemptsLeft: error?.attempts_left, retryAfter: answer.retryAfter }), refusedStatus(answer.status)));
      setPin("");
    } catch (e) {
      setRefused(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  // the prototype's reset.html: the mark, three tiles of what goes with it, six dots, the pad; no foot panel — the sixth digit
  // on the pad sends, the button for keyboard and reader is there but not drawn
  const press = (k: string) => {
    const was = pin;
    const now = pressed(was, k);
    setPin(now);
    if (now.length === PIN_LENGTH && was.length < PIN_LENGTH && counts !== null && !busy) void send(now);
  };
  // docs/newdesign4 screen 147 `reset` (nd4/screens/reset.gen.tsx): the mark and «Start over?», what goes, the third row tinted;
  // from 820 the PIN stands in its own card, under the head at 820 and beside it at 1440 (RESET_WIDE)
  const head = (
      <ResetBody147 title={say("app.reset.ask")} lineA={say("app.reset.wipe")} lineB={say("app.reset.undone")} rows={<>
        <ResetRow d={1} icon={RESET_ICON_PHRASES} name={say("app.me.phrases")} meta={say("app.reset.gone")} aria={counts ? say("app.reset.go_down", { n: counts.phrases }) : undefined} warn={false} />
        <ResetRow d={2} icon={RESET_ICON_TALKS} name={say("app.me.talks")} meta={say("app.reset.gone")} aria={counts ? say("app.reset.end", { n: counts.chats }) : undefined} warn={false} />
        <ResetRow d={3} icon={RESET_ICON_PAPER} name={say("app.reset.paper")} meta={say("app.reset.stops")} aria={say("app.reset.code")} warn testid="reset-code" />
      </>} />
  );
  const pinBlock = (
    <>
      <div className="k-field-wrap k-me-dots">
        <label htmlFor={field} className="k-sr">{label("reset.pin")}</label>
        <Cells id={field} text={say("reset.pin")} value={pin} size={PIN_LENGTH} secret onChange={(v) => setPin(pinDigits(v))} testid="reset-pin" />
      </div>
      <ErrorLine text={refused} />
      <button type="button" className="k-sr" aria-disabled={ready ? undefined : true} aria-busy={busy || undefined} onClick={() => void send(pin)} data-testid="reset-go">{say("app.reset.go")}</button>
      <PinPad onKey={press} disabled={busy} />
    </>
  );
  const frame = wide === "phone" ? null : RESET_WIDE[wide];
  return (
    <SubPage name="reset" title={label("reset.title")} onBack={onBack} panelClass="k-me-reset">
      {frame ? (
        <div style={frame.outer}>
          <div style={frame.left}>{head}</div>
          <div style={frame.card}><span style={frame.prompt}>{say("app.reset.prompt")}</span>{pinBlock}</div>
        </div>
      ) : <>{head}<ResetPrompt text={say("app.reset.prompt")} />{pinBlock}</>}
    </SubPage>
  );
}
