// T-051.6 «Support» in Me (/me/support), the redesign's me-support (T-090.10): my requests to the people behind the node and what they
// answered (client.supportList, GET /support, newest first), each a card with its answer or the dots of one that waits. A press opens the
// request whole; opening one whose answer is unread calls client.supportSeen (POST /support/:no/seen) once and marks it read here. An
// appeal is marked only when the row carries its statement (support-logic.ts). `onStatements`: the way to the restrictions.
// Testids: me-support-row-<i>, support-back, support-one-back, support-answer, support-empty, support-statements, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, LANG, say } from "../../i18n";
import { Badge, Bones, Card, Empty, Fill, Line, nth, Row, Top, Typing } from "../../rw";
import { Bad } from "./look";
import { MeScreen } from "./MeList";
import { dayMonth } from "./me-logic";
import { appealed, needsSeen, supportState, type SupportRow } from "./support-logic";

export function Support({ client, onBack, onStatements }: { client: Client; onBack: () => void; onStatements?: () => void }) {
  const [items, setItems] = useState<SupportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    client.supportList()
      .then((a) => { if (a.status === 200 && Array.isArray(a.body)) setItems(a.body as SupportRow[]); else setError(failedLine(new Error(`status ${a.status}`))); })
      .catch((e: Error) => setError(failedLine(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const day = (at: number) => dayMonth(LANG, new Date(at * 1000));
  const one = items?.find((r) => r.public_no === open);
  const show = (r: SupportRow) => {
    setOpen(r.public_no);
    if (needsSeen(r)) {
      client.supportSeen(r.public_no).catch(() => undefined);
      setItems((all) => all && all.map((x) => (x.public_no === r.public_no ? { ...x, answer_seen: true } : x)));
    }
  };
  const title = say("app.support.title");
  const wrote = (r: SupportRow) => `${say("app.support.you")} · ${day(r.created_at)}`;
  const answered = (r: SupportRow) => `${say("app.support.answer")}${r.answered_at !== null ? ` · ${day(r.answered_at)}` : ""}`;
  const waits = <span className="rw-line" data-gap="8"><span aria-hidden="true"><Typing label={say("app.support.waiting")} /></span><span className="rw-sub">{say("app.support.waiting")}</span></span>;
  if (one) {
    return (
      <MeScreen name="support-one" title={title}>
        <Top title={title} onBack={() => setOpen(null)} backTestid="support-one-back" col />
        <Fill mid col className="rw-me-gap">
          <Card className="rw-rise">
            <Line><p className="rw-lbl rw-grow">{wrote(one)}</p>{appealed(one) && <Badge>{say("app.support.appeal")}</Badge>}</Line>
            <p className="rw-me-txt">{one.body}</p>
            {one.answer === null && waits}
          </Card>
          {one.answer !== null && (
            <Card on className="rw-rise" style={nth(1)}>
              <p className="rw-lbl">{answered(one)}</p>
              <p className="rw-me-txt" data-testid="support-answer">{one.answer}</p>
            </Card>
          )}
        </Fill>
      </MeScreen>
    );
  }
  return (
    <MeScreen name="support" title={title}>
      <Top title={title} onBack={onBack} backTestid="support-back" col />
      <Fill mid col className="rw-me-gap">
        {items === null && !error && <Bones kind="rows" count={4} />}
        {items?.map((r, i) => {
          const state = supportState(r);
          return (
            <button key={r.public_no} type="button" className="rw-card rw-me-req rw-rise" style={nth(Math.min(i, 8))} onClick={() => show(r)} data-testid={`me-support-row-${i}`}>
              <span className="rw-line"><span className="rw-lbl rw-grow">{wrote(r)}</span>{appealed(r) && <Badge>{say("app.support.appeal")}</Badge>}{state === "new" && <Badge>{say("app.support.new")}</Badge>}</span>
              <span className="rw-me-txt" data-cut="">{r.body}</span>
              {state === "waiting" ? waits : <span className="rw-me-said-back"><span className="rw-lbl">{answered(r)}</span><span className="rw-me-txt" data-cut="">{r.answer}</span></span>}
            </button>
          );
        })}
        {items?.length === 0 && <Empty icon="phrase" title={title} text={say("app.support.empty")} testid="support-empty" />}
        {onStatements && <Row card go icon="alert" title={<span className="rw-sub">{say("rw.me.appeal_from")}</span>} onClick={onStatements} data-testid="support-statements" />}
        <Bad error={error} />
      </Fill>
    </MeScreen>
  );
}
