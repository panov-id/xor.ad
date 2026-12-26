// w4_blocked, the redesign's me-blocked (T-090.10): whom I blocked, as the node keeps it — opaque handles with the day each was set
// ("Neighbour, since 9 Oct"), "Blocked · 1" in the head, each with "Lift", and the note that a lifted block can't
// be set again (web screens/Blocked.tsx): GET /blocks (client.blocks), DELETE /blocks/:id (client.unblock).
// Opens from "Who I see" and Me ("blocked"). Testids: blocked-list, blocked-lift (a block's button), blocked-empty, blocked-note, error.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, LANG, say } from "../../i18n";
import { Bones, Card, Chip, Empty, Fill, Ico, Line, List, nth, Row, Top } from "../../rw";
import { type BlockRow, lifted, sinceDay, titled, without } from "./lists-logic";
import { Bad } from "./look";
import { MeScreen } from "./MeList";
import { refusedStatus } from "./parts";

/** A block: the neighbour, the day, «lift». The list here and the short one of «Who I see». */
export const BlockLine = ({ row, icon, onLift }: { row: BlockRow; icon?: boolean; onLift: () => void }) => {
  const since = say("rw.me.since", { date: sinceDay(LANG, row.since) });
  return (
    <Row icon={icon ? <Ico name="block" size={28} /> : undefined} title={say("app.blocked.who")} note={since}
      end={<Chip aria-label={`${label("blocked.lift")}: ${say("app.blocked.who")}, ${since}`} onClick={onLift} data-testid="blocked-lift">{say("blocked.lift")}</Chip>} />
  );
};

export function Blocked({ client, onBack }: { client: Client; onBack: () => void }) {
  const [rows, setRows] = useState<BlockRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  useEffect(() => { client.blocks().then(setRows).catch((e: Error) => { setRows([]); setError(failedLine(e)); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function lift(id: string) {
    if (sending.current) return;
    sending.current = true;
    setError(null);
    client.unblock(id)
      .then((answer) => (lifted(answer.status) ? setRows((was) => (was ? without(was, id) : was)) : setError(refusedStatus(answer.status))))
      .catch((e: Error) => setError(failedLine(e)))
      .finally(() => { sending.current = false; });
  }
  const title = rows ? say("app.blocked.title", { n: rows.length }) : titled(label("app.me.blocked"), rows);
  return (
    <MeScreen name="blocked" title={title}>
      <Top title={title} onBack={onBack} backTestid="blocked-back" col />
      <Fill mid col className="rw-me-gap">
        {rows === null && <Bones kind="rows" count={4} />}
        {rows && rows.length > 0 && (
          <>
            <List className="rw-rise" data-testid="blocked-list">{rows.map((row) => <BlockLine key={row.id} row={row} icon onLift={() => lift(row.id)} />)}</List>
            <Card on className="rw-rise" style={nth(1)} role="status" data-testid="blocked-note">
              <Line><span className="rw-ink"><Ico name="alert" size={28} /></span><p className="rw-h3 rw-grow">{say("app.blocked.note")}</p></Line>
            </Card>
            <p className="rw-sub rw-me-mid">{say("app.me.vis_foot")}</p>
          </>
        )}
        {rows?.length === 0 && !error && <Empty icon="block" title={say("app.blocked.none")} text={say("app.me.vis_foot")} testid="blocked-empty" />}
        <Bad error={error} />
      </Fill>
    </MeScreen>
  );
}
