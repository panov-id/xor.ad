// w4_hidden, the redesign's me-hidden (T-090.10): the phrases I hid, newest first, "Hidden · 2" in the head, as the feed's tiles, each with
// "Return" (what the web's Hidden does, web screens/Hidden.tsx): GET /hidden (client.hidden), DELETE /hidden/:id
// (client.unhide). A returned phrase is back in my feed while it is alive. Opens from "Who I see" and Me ("hidden").
// Testids: hidden-list, hidden-restore (a phrase's button), hidden-empty, hidden-hint, error.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, say } from "../../i18n";
import { Bones, Chip, Empty, Fill, nth, Say, saySize, Tile, Tiles, Top } from "../../rw";
import { type HiddenRow, lifted, titled, without } from "./lists-logic";
import { Bad } from "./look";
import { MeScreen } from "./MeList";
import { refusedStatus } from "./parts";

export function Hidden({ client, onBack }: { client: Client; onBack: () => void }) {
  const [rows, setRows] = useState<HiddenRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  useEffect(() => { client.hidden().then(setRows).catch((e: Error) => { setRows([]); setError(failedLine(e)); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function bringBack(id: string) {
    if (sending.current) return;
    sending.current = true;
    setError(null);
    client.unhide(id)
      .then((answer) => (lifted(answer.status) ? setRows((was) => (was ? without(was, id) : was)) : setError(refusedStatus(answer.status))))
      .catch((e: Error) => setError(failedLine(e)))
      .finally(() => { sending.current = false; });
  }
  const title = rows ? say("app.hidden.title", { n: rows.length }) : titled(label("web.feed.hidden"), rows);
  const some = rows !== null && rows.length > 0;
  return (
    <MeScreen name="hidden" title={title}>
      <Top title={title} onBack={onBack} backTestid="hidden-back" />
      <Fill mid={!some && rows !== null}>
        <Bad error={error} />
        {rows === null && <Bones kind="tiles" count={12} />}
        {some && (
          <Tiles data-testid="hidden-list">
            {rows.map((row, i) => (
              <Tile key={row.id} className="rw-rise" style={nth(Math.min(i, 8))}>
                <Say size={saySize(row.text)}>{row.text}</Say>
                <Chip icon="refresh" className="rw-me-return" aria-label={`${label("web.feed.hidden_undo")}: ${row.text}`} onClick={() => bringBack(row.id)} data-testid="hidden-restore">{say("web.feed.hidden_undo")}</Chip>
              </Tile>
            ))}
          </Tiles>
        )}
        {rows?.length === 0 && !error && <Empty icon="hide" title={label("hidden.empty")} text={say("app.hidden.hint")} testid="hidden-empty" />}
      </Fill>
      {some && <p className="rw-sub rw-me-mid" data-testid="hidden-hint">{say("app.hidden.hint")}</p>}
    </MeScreen>
  );
}
