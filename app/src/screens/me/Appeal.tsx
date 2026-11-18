// newdesign4 146 `appeal`: the archive's markup as is (nd4/screens/appeal*.gen.tsx, made by scripts/design/nd4-families/help.py), opened by «Appeal»
// on a restriction (Statements.tsx). The node has no appeal call (relay/node/src/routes/statements.ts APPEAL: reply to support, the
// coordinator, a court), so «Send appeal» sends nothing: it says so and names the three ways. The archive's «a different moderator
// answers within 2 days, once» is not said: nothing keeps it. Testids: appeal-text, appeal-count, appeal-note, appeal-send, appeal-back.
import { useContext, useState } from "react";
import { capital } from "../../i18n-core";
import { LANG, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { AppealScreen } from "../../nd4/screens/appeal.gen";
import { AppealScreenLaptop } from "../../nd4/screens/appeal-laptop.gen";
import { AppealScreenTablet } from "../../nd4/screens/appeal-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { APPEAL_MAX, appealCount, appealText } from "./appeal-logic";
import { InPane } from "./parts";

export function Appeal({ head, line, onBack }: { head: string; line: string; onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
  const [text, setText] = useState("");
  const [pressed, setPressed] = useState(false);
  const Screen = wide === "laptop" ? AppealScreenLaptop : wide === "tablet" ? AppealScreenTablet : AppealScreen;
  const ways = capital(say("statements.appeal"), LANG);
  return (
    <main className="k-screen nd-screen" data-screen="appeal" data-width={wide} data-sent={pressed ? "none" : undefined}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="appeal-back" onBack={onBack} title={say("app.appeal.title")} head={head} line={line}
        whyLabel={say("app.appeal.why")} text={text} onText={(e) => setText(appealText(e.target.value))} max={APPEAL_MAX} count={appealCount(text)}
        note={say(pressed ? "app.appeal.unsent" : "app.appeal.note", { ways })} sendText={say("app.appeal.send")} onSend={() => setPressed(true)} busy={false} />
    </main>
  );
}
