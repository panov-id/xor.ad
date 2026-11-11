// newdesign4 130 me-visibility «Who I see» (kypros-*.html, generated: me-visibility*.gen.tsx at 390/820/1440, rows me-vis-rows.gen.tsx):
// the age band (AgeFilter's two range inputs over the archive's track, sent once they rest), the hidden phrases with «Show»
// (client.hidden / unhide, as Hidden), the blocks with «Unblock» (client.blocks / unblock, as Blocked) and the line that a lifted
// block can't be set again. A block is an opaque handle and its day on the node: the row says «Neighbour · since <day>».
import { useContext, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, LANG, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { BlockedRow, HiddenRow } from "../../nd4/screens/me-vis-rows.gen";
import { MeVisibilityScreen } from "../../nd4/screens/me-visibility.gen";
import { MeVisibilityScreenLaptop } from "../../nd4/screens/me-visibility-laptop.gen";
import { MeVisibilityScreenTablet } from "../../nd4/screens/me-visibility-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { SAVE_MS } from "./AgeFilter";
import { profileLine } from "./EditName";
import { type BlockRow, type HiddenRow as Hid, lifted, sinceDay, without } from "./lists-logic";
import { along, filterPatch, filterRange, moveHandle, noTop, type Range } from "./me-logic";
import { hubTitle } from "./Hubs";
import { InPane, refusedStatus } from "./parts";

export function Visibility({ client, age, min, max, onBack }: { client: Client; age: number; min?: number | null; max?: number | null; onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  const [r, setR] = useState<Range>(() => filterRange(age, min, max));
  const [hidden, setHidden] = useState<Hid[] | null>(null);
  const [blocks, setBlocks] = useState<BlockRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(JSON.stringify(filterPatch(r)));
  const sending = useRef(false);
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
        .then((answer) => setError(answer.status === 200 || answer.status === 202 ? null : profileLine(answer)))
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
  const top = noTop(r) ? say("web.filter.noLimit") : String(r.to);
  const Screen = wide === "laptop" ? MeVisibilityScreenLaptop : wide === "tablet" ? MeVisibilityScreenTablet : MeVisibilityScreen;
  return (
    <main className="k-screen nd-screen" data-screen="me-hub-visibility" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={label("common.back")} backId="me-visibility-back" onBack={onBack} title={hubTitle("visibility")}
        ageLabel={say("app.reg.age")} range={`${r.from} – ${noTop(r) ? "∞" : r.to}`} a={along(r, r.from)} b={along(r, r.to)}
        inputs={<>
          <input type="range" min={r.min} max={r.max} step={1} value={r.from} aria-label={say("app.filter.from")} aria-valuetext={String(r.from)}
            onChange={(e) => setR((was) => moveHandle(was, "from", Number(e.target.value)))} data-testid="filter-from" />
          <input type="range" min={r.min} max={r.max} step={1} value={r.to} aria-label={say("app.filter.to")} aria-valuetext={top}
            onChange={(e) => setR((was) => moveHandle(was, "to", Number(e.target.value)))} data-testid="filter-to" />
        </>}
        ageNote={noTop(r) ? say("app.filter.band_open", { from: r.from }) : say("app.filter.band", { from: r.from, to: r.to })}
        hiddenHead={hidden ? say("app.hidden.title", { n: hidden.length }) : label("web.feed.hidden")}
        hidden={(hidden ?? []).map((row, i) => (
          <HiddenRow key={row.id} d={2 + Math.min(i, 3)} text={row.text} pressText={label("web.feed.hidden_undo")} pressLabel={`${label("web.feed.hidden_undo")}: ${row.text}`}
            onPress={() => undo(row.id, (id) => client.unhide(id), (id) => setHidden((was) => (was ? without(was, id) : was)))} testid="hidden-restore" />
        ))}
        blockedHead={blocks ? say("app.blocked.title", { n: blocks.length }) : label("app.me.blocked")}
        blocked={(blocks ?? []).map((row, i) => (
          <BlockedRow key={row.id} d={4 + Math.min(i, 3)} who={say("app.blocked.who")} since={sinceDay(LANG, row.since)} pressText={label("blocked.lift")} pressLabel={label("blocked.lift")}
            onPress={() => undo(row.id, (id) => client.unblock(id), (id) => setBlocks((was) => (was ? without(was, id) : was)))} testid="blocked-lift" />
        ))}
        blockedNote={blocks && blocks.length > 0 ? say("app.blocked.note") : undefined}
        error={error ?? undefined} foot={say("app.me.vis_foot")} />
    </main>
  );
}
