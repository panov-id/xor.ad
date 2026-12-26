// w4_age-filter ("Who you see"), the redesign's me-filter (T-090.10): two handles by the year inside one's own band (depth/core/me.ts
// ageBand); for an adult the band's top is open and the handle at the track's end means "no limit". A change is sent once the
// handles rest (SAVE_MS), PATCH /identities/me filter_age_min/max as the web's AgeFilter sends it; «Save» sends at once.
// <AgeRange> is the track itself, «Who I see» (Visibility.tsx) draws the same one.
// Testids (the web's): filter-from, filter-to, filter-range; filter-value, filter-save, error.
import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { Button, Card, Fill, Foot, Line, List, nth, Orb, Row, Top } from "../../rw";
import { profileLine } from "./EditName";
import { Bad } from "./look";
import { MeScreen } from "./MeList";
import { along, filterPatch, filterRange, moveHandle, noTop, type Range } from "./me-logic";

export const SAVE_MS = 600;

/** The band as the sheets write it large: «21 – ∞». */
export const bandText = (r: Range): string => `${r.from} – ${noTop(r) ? "∞" : r.to}`;
/** What the band means, in words. */
export const bandLine = (r: Range): string => (noTop(r) ? say("app.filter.band_open", { from: r.from }) : say("app.filter.band", { from: r.from, to: r.to }));

/** Two real range inputs over the drawn track (keyboard and screen reader as any slider). */
export function AgeRange({ r, setR }: { r: Range; setR: (next: (was: Range) => Range) => void }) {
  const top = noTop(r) ? say("web.filter.noLimit") : String(r.to);
  return (
    <div className="rw-me-range" style={{ "--a": along(r, r.from), "--b": along(r, r.to) } as CSSProperties}>
      <input type="range" min={r.min} max={r.max} step={1} value={r.from} aria-label={say("app.filter.from")} aria-valuetext={String(r.from)}
        onChange={(e) => { const v = Number(e.target.value); setR((was) => moveHandle(was, "from", v)); }} data-testid="filter-from" />
      <input type="range" min={r.min} max={r.max} step={1} value={r.to} aria-label={say("app.filter.to")} aria-valuetext={top}
        onChange={(e) => { const v = Number(e.target.value); setR((was) => moveHandle(was, "to", v)); }} data-testid="filter-to" />
    </div>
  );
}

export function AgeFilter({ client, age, min, max, onKept, onBack }: { client: Client; age: number; min?: number | null; max?: number | null; onKept?: (patch: ReturnType<typeof filterPatch>) => void; onBack: () => void }) {
  const [r, setR] = useState<Range>(() => filterRange(age, min, max));
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(JSON.stringify(filterPatch(r)));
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
  function saveNow() {
    const patch = filterPatch(r);
    if (JSON.stringify(patch) === sent.current) return;
    sent.current = JSON.stringify(patch);
    client.editProfile(patch)
      .then((answer) => { const ok = answer.status === 200 || answer.status === 202; if (ok) onKept?.(patch); setError(ok ? null : profileLine(answer)); })
      .catch((e: Error) => setError(failedLine(e)));
  }
  return (
    <MeScreen name="age-filter" title={say("web.filter.title")}>
      <Top title={say("web.filter.title")} onBack={onBack} backTestid="age-filter-back" col />
      <Fill mid col className="rw-me-gap">
        <Orb icon="alone" />
        <h2 className="rw-h1 rw-me-mid">{say("app.filter.title")}</h2>
        <Card className="rw-me-band rw-rise">
          <p className="rw-me-num" data-testid="filter-value">{bandText(r)}</p>
          <AgeRange r={r} setR={setR} />
          <Line>
            <div className="rw-grow"><p className="rw-lbl">{say("app.filter.from")}</p><p className="rw-h2">{r.from}</p></div>
            <div className="rw-me-to"><p className="rw-lbl">{say("app.filter.to")}</p><p className="rw-h2">{noTop(r) ? say("web.filter.noLimit") : r.to}</p></div>
          </Line>
        </Card>
        <List className="rw-rise" style={nth(1)}>
          <Row icon="info" title={<span role="status" data-testid="filter-range">{bandLine(r)}</span>} note={r.open ? say("app.filter.open_note", { n: r.min }) : undefined} />
          <Row icon="hide" title={say("app.me.vis_foot")} />
        </List>
        <Bad error={error} />
      </Fill>
      <Foot col><Button icon="check" onClick={saveNow} data-testid="filter-save">{say("app.filter.save")}</Button></Foot>
    </MeScreen>
  );
}
