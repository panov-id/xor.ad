// newdesign4 146 `appeal`: the archive's markup as is (nd4/screens/appeal*.gen.tsx, made by scripts/design/nd4-families/help.py), opened by «Appeal»
// on a restriction (Statements.tsx). Owner 07.12 (T-051, C): the appeal is a request to support tied to the statement — «Send appeal» is
// client.supportSend({ body, statement }); the answer comes to «Support» (Support.tsx). No deadline and no «other moderator» is promised:
// nothing keeps them. The outcome (sent, the day's limit, gone, failed) is appealOutcome's. Testids: appeal-text, appeal-count, appeal-note,
// appeal-send, appeal-back.
import { useContext, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { AppealScreen } from "../../nd4/screens/appeal.gen";
import { AppealScreenLaptop } from "../../nd4/screens/appeal-laptop.gen";
import { AppealScreenTablet } from "../../nd4/screens/appeal-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { APPEAL_MAX, appealCount, appealOutcome, appealReady, appealText } from "./appeal-logic";
import { InPane } from "./parts";

export function Appeal({ client, statement, head, line, onBack }: { client: Client; statement: string; head: string; line: string; onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const Screen = wide === "laptop" ? AppealScreenLaptop : wide === "tablet" ? AppealScreenTablet : AppealScreen;
  const send = () => {
    if (busy || done) return;
    if (!appealReady(text)) { setResult(say("app.appeal.empty")); return; }
    setBusy(true);
    client.supportSend({ body: text.trim(), statement })
      .then((a) => { const o = appealOutcome(a); setResult(say(`app.appeal.${o}`)); if (o === "sent") setDone(true); })
      .catch((e: Error) => setResult(failedLine(e)))
      .finally(() => setBusy(false));
  };
  return (
    <main className="k-screen nd-screen" data-screen="appeal" data-width={wide} data-sent={done ? "yes" : undefined}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="appeal-back" onBack={onBack} title={say("app.appeal.title")} head={head} line={line}
        whyLabel={say("app.appeal.why")} text={text} onText={(e) => setText(appealText(e.target.value))} max={APPEAL_MAX} count={appealCount(text)}
        note={result ?? say("app.appeal.note")} sendText={say("app.appeal.send")} onSend={send} busy={busy || done} />
    </main>
  );
}
