// T-051.6 «Support» in Me (/me/support): my requests to the people behind the node and what they answered (client.supportList, GET /support,
// newest first). No sheet in docs/newdesign4 draws it (SCREEN_DATA: «no screen lists them yet»), so it is the plain Me sub-page of
// parts.tsx (SubPage, Row) like the lists of Hidden and Blocked. Opening a request whose answer is unread calls client.supportSeen
// (POST /support/:no/seen) once and marks it read here. An appeal is marked only when the row carries its statement (support-logic.ts).
// Testids: me-support-row-<i>, support-back, support-one-back, support-answer, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, LANG, say } from "../../i18n";
import { dayMonth } from "./me-logic";
import { ErrorLine, Row, SubPage } from "./parts";
import { appealed, needsSeen, supportState, type SupportRow } from "./support-logic";

export function Support({ client, onBack }: { client: Client; onBack: () => void }) {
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
  if (one) {
    return (
      <SubPage name="support-one" title={say("app.support.title")} onBack={() => setOpen(null)} backTestid="support-one-back">
        <p className="k-meta">{say("app.support.you")} · {day(one.created_at)}{appealed(one) ? ` · ${say("app.support.appeal")}` : ""}</p>
        <p className="k-note">{one.body}</p>
        {one.answer !== null
          ? <><p className="k-meta">{say("app.support.answer")}{one.answered_at !== null ? ` · ${day(one.answered_at)}` : ""}</p><p className="k-note" data-testid="support-answer">{one.answer}</p></>
          : <p className="k-meta">{say("app.support.waiting")}</p>}
      </SubPage>
    );
  }
  return (
    <SubPage name="support" title={say("app.support.title")} onBack={onBack}>
      {items?.map((r, i) => {
        const state = supportState(r);
        const mark = [appealed(r) ? say("app.support.appeal") : "", state === "new" ? say("app.support.new") : state === "waiting" ? say("app.support.waiting") : ""].filter(Boolean).join(" · ");
        return <Row key={r.public_no} text={r.body.length > 60 ? `${r.body.slice(0, 60)}…` : r.body} sub={mark || undefined} value={day(r.created_at)} onOpen={() => show(r)} testid={`me-support-row-${i}`} />;
      })}
      {items && items.length === 0 && <p className="k-note" data-testid="support-empty">{say("app.support.empty")}</p>}
      <ErrorLine text={error} />
    </SubPage>
  );
}
