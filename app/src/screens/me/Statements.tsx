// w4_statements ("Restrictions"), the redesign's me-statements (T-090.10). Each statement of reasons the node keeps for this identity
// (client.statements, GET /statements; DSA art. 17) — what was restricted and when on a card, then what, why, who decided and what
// next; Appeal opens the ways to appeal, the line with the chevron opens screen 146 (Appeal.tsx, which sends the appeal to support with
// client.supportSend and the statement's id). The web's Statements, the same call.
// Testids: statement, statements-next, statements-appeal, statements-ways, statements-ok, statements-support, statements-none, statements-back, error.
import { useEffect, useState } from "react";
import type { Client, Statement } from "@sdk/client.ts";
import { capital } from "../../i18n-core";
import { failedLine, LANG, say } from "../../i18n";
import { Bones, Button, Card, Empty, Fill, Foot, Ico, Line, List, Notice, nth, Row, Say, Stack, Top } from "../../rw";
import { Appeal } from "./Appeal";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { dayMonth } from "./me-logic";

export function Statements({ client, onBack, onSupport }: { client: Client; onBack: () => void; onSupport?: () => void }) {
  const [items, setItems] = useState<Statement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ways, setWays] = useState(false);
  useEffect(() => { client.statements().then(setItems).catch((e: Error) => setError(failedLine(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = (s: Statement): Array<[string, string]> => [
    [say("app.statements.what"), s.facts],
    [say("app.statements.why"), s.ground_text],
    [say("app.statements.decided"), say(s.automated_used ? "app.statements.automatically" : "app.statements.person")],
  ];
  const line = (s: Statement) => say(`app.statements.${s.restriction}`) + (s.until ? ` ${capital(say("statements.until", { date: dayMonth(LANG, new Date(s.until * 1000)) }), LANG)}.` : "");
  const toggleWays = () => { if (items && items.length > 0) setWays((w) => !w); };
  // newdesign4 146: «Appeal» opens the appeal's page for the newest restriction (the node lists them newest first)
  const [appealing, setAppealing] = useState(false);
  const openAppeal = () => { if (items && items.length > 0) setAppealing(true); };
  if (appealing && items && items.length > 0) {
    const s = items[0];
    return <Appeal client={client} statement={s.id} head={line(s)} line={`${s.facts} · ${s.ground_text}`} onBack={() => setAppealing(false)} />;
  }
  const some = items !== null && items.length > 0, title = say("app.statements.title");
  return (
    <MeScreen name="statements" title={title}>
      <Top title={title} onBack={onBack} backTestid="statements-back" col>
        <MeHelp title={title} lines={[["scale", `${capital(say("statements.appeal"), LANG)}.`], ["phrase", say("app.appeal.note")]]} />
      </Top>
      <Fill mid col className="rw-me-gap">
        {items === null && !error && <Bones kind="rows" count={3} />}
        {items?.length === 0 && <Empty icon="check" title={say("rw.me.no_restrictions")} testid="statements-none" />}
        {items?.map((s, i) => (
          <Stack key={s.id} gap={16} data-testid="statement">
            <Card on className="rw-rise" style={nth(Math.min(i * 2, 8))}>
              <Line><span className="rw-ink"><Ico name="alert" size={28} /></span><p className="rw-lbl rw-grow">{say("app.statements.head", { date: dayMonth(LANG, new Date(s.created_at * 1000)) })}</p></Line>
              <Say>{line(s)}</Say>
            </Card>
            <List className="rw-rise" style={nth(Math.min(i * 2 + 1, 8))}>
              {rows(s).map(([name, text]) => <Row key={name} title={<><small>{name}</small>{text}</>} />)}
              <Row go title={<><small>{say("app.statements.next")}</small>{say("app.statements.can_appeal")}</>} onClick={openAppeal} data-testid="statements-next" />
            </List>
          </Stack>
        ))}
        {ways && <div id="statements-ways"><Notice icon="scale" data-testid="statements-ways">{`${capital(say("statements.appeal"), LANG)}.`}</Notice></div>}
        {onSupport && <Row card go icon="phrase" title={say("app.me.support")} note={say("app.appeal.note")} onClick={onSupport} data-testid="statements-support" />}
        <Bad error={error} />
      </Fill>
      <Foot col>
        <Button kind="soft" icon="scale" off={!some} aria-expanded={ways} aria-controls={ways ? "statements-ways" : undefined} onClick={toggleWays} data-testid="statements-appeal">{say("app.statements.appeal")}</Button>
        <Button icon="check" onClick={onBack} data-testid="statements-ok">{say("app.statements.ok")}</Button>
      </Foot>
    </MeScreen>
  );
}
