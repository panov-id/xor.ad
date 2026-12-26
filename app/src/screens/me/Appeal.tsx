// The appeal (146), a page of «Me» in the redesign's frame (MeScreen, as Support.tsx and Statements.tsx), opened by «You can appeal»
// on a restriction (Statements.tsx). Owner 07.12 (T-051, C): the appeal is a request to support tied to the statement — «Send appeal» is
// client.supportSend({ body, statement }); the answer comes to «Support» (Support.tsx). No deadline and no «other moderator» is promised:
// nothing keeps them. The outcome (sent, the day's limit, gone, failed) is appealOutcome's. Testids: appeal-head, appeal-line, appeal-why,
// appeal-text, appeal-count, appeal-note, appeal-send, appeal-back.
import { useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { Area, Button, Card, Fill, Foot, Notice, nth, Stack, Top } from "../../rw";
import { APPEAL_MAX, appealCount, appealOutcome, appealReady, appealText } from "./appeal-logic";
import { MeScreen } from "./MeList";

export function Appeal({ client, statement, head, line, onBack }: { client: Client; statement: string; head: string; line: string; onBack: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const send = () => {
    if (busy || done) return;
    if (!appealReady(text)) { setResult(say("app.appeal.empty")); return; }
    setBusy(true);
    client.supportSend({ body: text.trim(), statement })
      .then((a) => { const o = appealOutcome(a); setResult(say(`app.appeal.${o}`)); if (o === "sent") setDone(true); })
      .catch((e: Error) => setResult(failedLine(e)))
      .finally(() => setBusy(false));
  };
  const title = say("app.appeal.title"), why = say("app.appeal.why");
  return (
    <MeScreen name="appeal" title={title} data-sent={done ? "yes" : undefined}>
      <Top title={title} onBack={onBack} backTestid="appeal-back" col />
      <Fill mid col className="rw-me-gap">
        <Card on className="rw-rise">
          <p className="rw-me-txt" data-testid="appeal-head"><b>{head}</b></p>
          <p className="rw-sub" data-testid="appeal-line">{line}</p>
        </Card>
        <Stack gap={8} className="rw-rise" style={nth(1)}>
          {/* the field has the same words as its own label: they are read aloud once */}
          <p className="rw-lbl" aria-hidden="true" data-testid="appeal-why">{why}</p>
          <Area label={why} quiet className="rw-me-reason" value={text} onChange={(v) => setText(appealText(v))} maxLength={APPEAL_MAX}
            count={<span data-testid="appeal-count">{appealCount(text)}</span>} data-testid="appeal-text" />
        </Stack>
        {done
          ? <Notice icon="check" data-testid="appeal-note">{result}</Notice>
          : <p className={result ? "rw-bad" : "rw-sub"} role="status" data-testid="appeal-note">{result ?? say("app.appeal.note")}</p>}
      </Fill>
      <Foot col><Button icon="send" wait={busy} off={done} onClick={send} data-testid="appeal-send">{say("app.appeal.send")}</Button></Foot>
    </MeScreen>
  );
}
