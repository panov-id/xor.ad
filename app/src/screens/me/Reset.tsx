// w4_me-reset ("Start again"), the redesign's me-reset (T-090.10): what cannot be undone said on the screen, what goes with it counted on the
// spot (depth/core/me.ts resetCounts), the PIN, "Close it for good". The web's StartAgain through the same calls:
// client.closeIdentity(typed), then this device forgets the identity (the platform's forget) and the splash opens.
// Testids (the web's): reset-warning, reset-code, reset-pin, reset-go, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { resetCounts } from "@sdk/me.ts";
import { pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import { failedLine, label, say } from "../../i18n";
import { Button, Fill, Ico, Keys, Line, List, PinDots, Row, Stack, Top } from "../../rw";
import { forget } from "../../vault";
import { pinLine } from "../pin-line";
import { pressed } from "../pin-flow";
import { Bad } from "./look";
import { MeScreen } from "./MeList";
import { refusedStatus } from "./parts";

/** What goes, in a word; read aloud with its count once it is known. */
const Goes = ({ word, aloud }: { word: string; aloud?: string }) => (aloud ? <><span aria-hidden="true">{word}</span><span className="sr-only">{aloud}</span></> : <>{word}</>);

export function Reset({ client, onClosed, onBack }: { client: Client; onClosed: () => void; onBack: () => void }) {
  const [counts, setCounts] = useState<{ phrases: number; chats: number } | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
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
  // the sixth digit on the pad sends; the button is for a PIN typed on a keyboard
  const press = (k: string) => {
    const was = pin;
    const now = pressed(was, k);
    setPin(now);
    if (now.length === PIN_LENGTH && was.length < PIN_LENGTH && counts !== null && !busy) void send(now);
  };
  const title = label("reset.title");
  return (
    <MeScreen name="reset" title={title}>
      <Top title={title} onBack={onBack} backTestid="reset-back" />
      <Fill mid>
        <div className="rw-me-duo" data-tight="">
          <Stack>
            <Line><span className="rw-ink"><Ico name="trash" size={40} /></span><h2 className="rw-h1 rw-grow">{say("app.reset.ask")}</h2></Line>
            <p className="rw-sub" data-testid="reset-warning">{`${say("app.reset.wipe")} ${say("app.reset.undone")}.`}</p>
            <List>
              <Row icon="phrase" title={say("app.me.phrases")} value={<Goes word={say("app.reset.gone")} aloud={counts ? say("app.reset.go_down", { n: counts.phrases }) : undefined} />} />
              <Row icon="talks" title={say("app.me.talks")} value={<Goes word={say("app.reset.gone")} aloud={counts ? say("app.reset.end", { n: counts.chats }) : undefined} />} />
              <Row icon="paper" tone="danger" title={say("app.reset.paper")} value={<Goes word={say("app.reset.stops")} aloud={say("app.reset.code")} />} data-testid="reset-code" />
            </List>
          </Stack>
          <div className="rw-me-pad" data-low="">
            <p className="rw-h3 rw-me-mid">{say("app.reset.prompt")}</p>
            <PinDots value={pin} length={PIN_LENGTH} bad={!!refused && pin === ""}>
              <input type="password" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" spellCheck={false} aria-label={label("reset.pin")} value={pin}
                onChange={(e) => setPin(pinDigits(e.target.value))} disabled={busy} data-testid="reset-pin" />
            </PinDots>
            <Bad error={refused} />
            <Keys onKey={press} off={busy} />
            <Button kind="danger" wait={busy} off={!ready} onClick={() => void send(pin)} data-testid="reset-go">{say("app.reset.go")}</Button>
          </div>
        </div>
      </Fill>
    </MeScreen>
  );
}
