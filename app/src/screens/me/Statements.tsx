// w4_statements ("Restrictions"), docs/newdesign4 screen 145 `statements`: the archive's markup as is (nd4/screens/me-statements*.gen.tsx,
// the statement me-statement*.gen.tsx, the appeal's note me-statement-ways*.gen.tsx, made by scripts/design/nd4-extract.py); this file
// gives the data. Each statement of reasons the node keeps for this identity (client.statements, GET /statements; DSA art. 17) —
// what was restricted and when on a coral card, then what, why, who decided and what next; Appeal opens the ways to appeal
// (Appeal opens screen 146, Appeal.tsx, which sends the appeal to support with client.supportSend and the statement's id). The web's Statements, the same call.
// Testids: statement, statements-appeal, statements-ways, statements-ok, statements-back, error.
import { useContext, useEffect, useState } from "react";
import type { Client, Statement } from "@sdk/client.ts";
import { capital } from "../../i18n-core";
import { failedLine, LANG, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeStatementsScreen } from "../../nd4/screens/me-statements.gen";
import { MeStatementsScreenLaptop } from "../../nd4/screens/me-statements-laptop.gen";
import { MeStatementsScreenTablet } from "../../nd4/screens/me-statements-tablet.gen";
import { MeStatementScreen } from "../../nd4/screens/me-statement.gen";
import { MeStatementScreenLaptop } from "../../nd4/screens/me-statement-laptop.gen";
import { MeStatementScreenTablet } from "../../nd4/screens/me-statement-tablet.gen";
import { MeStatementWaysScreen } from "../../nd4/screens/me-statement-ways.gen";
import { MeStatementWaysScreenLaptop } from "../../nd4/screens/me-statement-ways-laptop.gen";
import { MeStatementWaysScreenTablet } from "../../nd4/screens/me-statement-ways-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { Appeal } from "./Appeal";
import { dayMonth } from "./me-logic";
import { ErrorLine, InPane } from "./parts";

export function Statements({ client, onBack }: { client: Client; onBack: () => void }) {
  const [items, setItems] = useState<Statement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ways, setWays] = useState(false);
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  useEffect(() => { client.statements().then(setItems).catch((e: Error) => setError(failedLine(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const Screen = wide === "laptop" ? MeStatementsScreenLaptop : wide === "tablet" ? MeStatementsScreenTablet : MeStatementsScreen;
  const One = wide === "laptop" ? MeStatementScreenLaptop : wide === "tablet" ? MeStatementScreenTablet : MeStatementScreen;
  const Ways = wide === "laptop" ? MeStatementWaysScreenLaptop : wide === "tablet" ? MeStatementWaysScreenTablet : MeStatementWaysScreen;
  // the archive's lines: what, why, who decided; the fourth (what next) is the line with the chevron
  const rows = (s: Statement): Array<[string, string]> => [
    [say("app.statements.what"), s.facts],
    [say("app.statements.why"), s.ground_text],
    [say("app.statements.decided"), say(s.automated_used ? "app.statements.automatically" : "app.statements.person")],
  ];
  const toggleWays = () => { if (items && items.length > 0) setWays((w) => !w); };
  // newdesign4 146: «Appeal» opens the appeal's page for the newest restriction (the node lists them newest first)
  const [appealing, setAppealing] = useState(false);
  const openAppeal = () => { if (items && items.length > 0) setAppealing(true); };
  if (appealing && items && items.length > 0) {
    const s = items[0];
    return <Appeal client={client} statement={s.id} head={say(`app.statements.${s.restriction}`) + (s.until ? ` ${capital(say("statements.until", { date: dayMonth(LANG, new Date(s.until * 1000)) }), LANG)}.` : "")}
      line={`${s.facts} · ${s.ground_text}`} onBack={() => setAppealing(false)} />;
  }
  const body = (
    <>
      {items?.map((s) => (
        <One key={s.id} head={say("app.statements.head", { date: dayMonth(LANG, new Date(s.created_at * 1000)) })}
          line={say(`app.statements.${s.restriction}`) + (s.until ? ` ${capital(say("statements.until", { date: dayMonth(LANG, new Date(s.until * 1000)) }), LANG)}.` : "")}
          rows={rows(s)} next={`${say("app.statements.next")}: ${say("app.statements.can_appeal")}`} onNext={openAppeal} />
      ))}
      {ways && <Ways text={`${capital(say("statements.appeal"), LANG)}.`} />}
      <ErrorLine text={error} />
    </>
  );
  return (
    <main className="k-screen nd-screen" data-screen="statements" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="statements-back" onBack={onBack} title={say("app.statements.title")} body={body}
        appealText={say("app.statements.appeal")} appealOff={!(items && items.length > 0)} ways={ways}
        onAppeal={toggleWays} okText={say("app.statements.ok")} onOk={onBack} />
    </main>
  );
}
