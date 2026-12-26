// «Who I see», the redesign's me-hub-visibility (T-090.10; newdesign4 130):
// the age band (AgeFilter's two range inputs over its track, sent once they rest), the hidden phrases with «Show»
// (client.hidden / unhide, as Hidden), the blocks with «Unblock» (client.blocks / unblock, as Blocked) and the line that a lifted
// block can't be set again. A block is an opaque handle and its day on the node: the row says «Neighbour, since <day>».
// Two of a list on a phone, five from 820; its head opens the whole list (`onGo`). Testids: me-filter, me-hidden, me-blocked (the heads),
// filter-value, filter-from, filter-to, filter-range, me-hidden-list, hidden-restore, me-blocked-list, blocked-lift, blocked-note, me-vis-foot, error.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, say } from "../../i18n";
import { Card, Chip, Fill, Ico, List, nth, Row, Top } from "../../rw";
import { useMinWidth } from "../../shell/useMinWidth";
import { AgeRange, bandLine, bandText, SAVE_MS } from "./AgeFilter";
import { BlockLine } from "./Blocked";
import { profileLine } from "./EditName";
import { type BlockRow, type HiddenRow as Hid, lifted, without } from "./lists-logic";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { filterPatch, filterRange, type Range } from "./me-logic";
import { hubTitle } from "./Hubs";
import { refusedStatus } from "./parts";

export function Visibility({ client, age, min, max, onKept, onGo, onBack }: { client: Client; age: number; min?: number | null; max?: number | null; onKept?: (patch: ReturnType<typeof filterPatch>) => void; onGo: (sub: "filter" | "hidden" | "blocked") => void; onBack: () => void }) {
  const [r, setR] = useState<Range>(() => filterRange(age, min, max));
  const [hidden, setHidden] = useState<Hid[] | null>(null);
  const [blocks, setBlocks] = useState<BlockRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(JSON.stringify(filterPatch(r)));
  const sending = useRef(false);
  const few = useMinWidth("--bp-tablet") ? 5 : 2;
  useEffect(() => {
    client.hidden().then(setHidden).catch((e: Error) => { setHidden([]); setError(failedLine(e)); });
    client.blocks().then(setBlocks).catch((e: Error) => { setBlocks([]); setError(failedLine(e)); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const patch = filterPatch(r);
    if (JSON.stringify(patch) === sent.current) return;
    const t = setTimeout(() => {
      sent.current = JSON.stringify(patch);
      client.editProfile(patch)
        .then((answer) => { const ok = answer.status === 200 || answer.status === 202; if (ok) onKept?.(patch); setError(ok ? null : profileLine(answer)); })
        .catch((e: Error) => setError(failedLine(e)));
    }, SAVE_MS);
    return () => clearTimeout(t);
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  function undo(id: string, call: (id: string) => Promise<{ status: number }>, drop: (id: string) => void) {
    if (sending.current) return;
    sending.current = true;
    setError(null);
    call(id)
      .then((answer) => (lifted(answer.status) ? drop(id) : setError(refusedStatus(answer.status))))
      .catch((e: Error) => setError(failedLine(e)))
      .finally(() => { sending.current = false; });
  }
  const title = hubTitle("visibility");
  return (
    <MeScreen name="me-hub-visibility" title={title}>
      <Top title={title} onBack={onBack} backTestid="me-visibility-back">
        <MeHelp title={title} lines={[["alone", bandLine(r)], ["hide", say("app.hidden.hint")], ["block", say("app.blocked.note")], ["info", say("app.me.vis_foot")]]} />
      </Top>
      <Fill mid>
        <Card className="rw-rise">
          <button type="button" className="rw-me-head" onClick={() => onGo("filter")} data-testid="me-filter">
            <span className="rw-h3 rw-grow">{say("app.reg.age")}</span><span className="rw-h1" data-testid="filter-value">{bandText(r)}</span>
          </button>
          <AgeRange r={r} setR={setR} />
          <p className="rw-sub" role="status" data-testid="filter-range">{bandLine(r)}</p>
        </Card>
        <div className="rw-me-pair">
          <List className="rw-rise" style={nth(1)} data-testid="me-hidden-list">
            <Row go title={<span data-testid="me-hidden-head">{hidden ? say("app.hidden.title", { n: hidden.length }) : label("web.feed.hidden")}</span>} onClick={() => onGo("hidden")} data-testid="me-hidden" />
            {(hidden ?? []).slice(0, few).map((row) => (
              <Row key={row.id} title={row.text} end={(
                <Chip aria-label={`${label("web.feed.hidden_undo")}: ${row.text}`} data-testid="hidden-restore"
                  onClick={() => undo(row.id, (id) => client.unhide(id), (id) => setHidden((was) => (was ? without(was, id) : was)))}>{say("web.feed.hidden_undo")}</Chip>
              )} />
            ))}
          </List>
          <List className="rw-rise" style={nth(2)} data-testid="me-blocked-list">
            <Row go title={<span data-testid="me-blocked-head">{blocks ? say("app.blocked.title", { n: blocks.length }) : label("app.me.blocked")}</span>} onClick={() => onGo("blocked")} data-testid="me-blocked" />
            {(blocks ?? []).slice(0, few).map((row) => (
              <BlockLine key={row.id} row={row} onLift={() => undo(row.id, (id) => client.unblock(id), (id) => setBlocks((was) => (was ? without(was, id) : was)))} />
            ))}
          </List>
        </div>
        {blocks && blocks.length > 0 && <p className="rw-sub rw-me-mid" data-testid="blocked-note">{say("app.blocked.note")}</p>}
        <p className="rw-sub rw-me-mid" data-testid="me-vis-foot">{say("app.me.vis_foot")}</p>
        <Bad error={error} />
      </Fill>
    </MeScreen>
  );
}
