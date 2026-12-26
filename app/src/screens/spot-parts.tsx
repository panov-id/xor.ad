// What the screens of a spot share in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html): the side panels of 1440, the sheet of «?»,
// the bare places of what is on its way.
import { type ReactNode, useEffect, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { label, say } from "../i18n";
import { pathOf, type Screen } from "../router";
import { Count, Ico, List, Round, Row, Say, Sheet, Tile, Tiles } from "../rw";
import { pinnedParts } from "./spot-logic";

export type SpotLine = { id: string; text: string; created_at: number; mine: boolean };
export const clock = (at: number): string => new Date(at * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Another screen of the spot, from the side panel or the «…»: an entry of the history the shell reads as it reads Back and Forward (shell/App.tsx onPop, router.ts seatScreen). */
export function goSpot(to: Screen): void {
  const was = history.state as { i?: number } | null;
  const { at, ...own } = to;
  history.pushState({ gate: at, i: (typeof was?.i === "number" ? was.i : 0) + 1, ...own }, "", pathOf(to));
  dispatchEvent(new PopStateEvent("popstate"));
}

export const PauseIco = () => (
  <svg className="rw-ico" width={22} height={22} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" aria-hidden="true"><path d="M17 12V36M31 12V36" /></svg>
);

// ── what a spot and its codes are: the panel of a new spot, the sheet of «?» ──
export function HowSpots() {
  return (
    <List className="rw-spots-side" data-airy="">
      <Row icon="qr" title={say("app.spot_new.kind_live")} note={say("app.spot_new.kind_note")} />
      <Row icon="paper" title={say("app.spot_new.kind_paper")} note={say("rw.spots.paper_note")} />
      <Row icon="lock" title={say("app.spot_new.closed")} note={say("app.spot_new.closed_note")} />
      <Row icon="clock" title={say("rw.spots.open_hours")} note={say("rw.spots.open_most")} />
    </List>
  );
}
/** The «?» of a screen and its sheet: what a spot is, or what the screen says of itself (`children`). */
export function SpotHelp({ title, children }: { title?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Round kind="help" label={say("app.help.label")} onClick={() => setOpen(true)} data-testid="spot-help" />
      {open && <Sheet title={title ?? say("app.help.label")} onClose={() => setOpen(false)} testid="spot-help-sheet">{children ?? <><HowSpots /><p className="rw-sub">{say("app.spot_mine.note")}</p></>}</Sheet>}
    </>
  );
}

// ── the pinned message, read ──
const chips = () => ({ clock: say("app.spot_pin.times"), search: say("app.spot_pin.lost"), info: say("app.spot_pin.rules"), place: say("app.spot_pin.address") });
export const pinnedIcon = (line: string): string =>
  Object.entries(chips()).find(([, word]) => line.trim().startsWith(`${word}:`))?.[0] ?? (/wi-?fi/i.test(line) ? "key" : "pin");
export function Facts({ lines }: { lines: string[] }) {
  return <div className="rw-spots-facts">{lines.map((l, i) => <p key={i} data-testid="spot-pin-line"><Ico name={pinnedIcon(l)} size={20} /><span>{l}</span></p>)}</div>;
}

// ── bare places ──
/** One bare line; `tall`: of a phrase or a number. */
export const Bar = ({ w, tall }: { w: number; tall?: boolean }) => <span className={tall ? "rw-bone rw-spots-tall" : "rw-bone rw-spots-thin"} style={{ width: `${w}%` }} aria-hidden="true" />;
const TILES = [[100, 70], [100, 100, 50], [86], [100, 60], [100, 100, 74], [100, 80], [100, 46], [100, 100, 66], [100, 72], [100, 100, 58], [100, 64], [100, 100, 82], [100, 100, 60], [100, 76], [100, 100, 48]];
/** The spot's phrases on their way (`still`: they did not come): the pinned card and the tiles, empty. */
export function SpotBones({ still }: { still?: boolean }) {
  return (
    <div className="rw-spots-bones" data-still={still ? "" : undefined} aria-hidden="true">
      <div className="rw-card rw-spots-pinned rw-no-laptop"><Bar w={48} /><Bar w={94} tall /><Bar w={72} /></div>
      <Tiles>{TILES.map((t, i) => <Tile key={i}>{t.map((w, k) => <Bar key={k} w={w} tall />)}<Bar w={40} /></Tile>)}</Tiles>
    </div>
  );
}
/** The same in a side panel. */
export function SideBones({ still, rows = 6 }: { still?: boolean; rows?: number }) {
  return (
    <div className="rw-spots-bones rw-spots-gap" data-still={still ? "" : undefined} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="rw-stack" data-gap="8"><Bar w={[94, 72, 88, 64, 84, 76][i % 6]} tall /><Bar w={[56, 42, 62, 46, 38, 52][i % 6]} /></div>)}
    </div>
  );
}

// ── the side panels of 1440 ──
/** The spot's phrases for a panel whose screen does not read them itself; null while they are on their way or did not come. */
function useLines(client: Client, id: string, given: SpotLine[] | undefined): SpotLine[] | null {
  const [lines, setLines] = useState<SpotLine[] | null>(null);
  const own = given === undefined;
  useEffect(() => {
    if (!own) return;
    let live = true;
    client.spotMessages(id).then((r) => { if (live && r.status === 200) setLines(r.body.items); }, console.error);
    return () => { live = false; };
  }, [client, id, own]);
  return given ?? lines;
}
const Note = ({ children }: { children: ReactNode }) => <p className="rw-sub rw-spots-foot-note">{children}</p>;

/** The organiser's spot beside its screens: the numbers, the ways to its other screens, the last phrases (on the phrases' own screen, what is pinned). */
export function SpotOwn({ client, id, spot, at }: { client: Client; id: string; spot: SpotView | null; at: "spot" | "spot-pin" | "spot-live" | "spot-poster" }) {
  const lines = useLines(client, id, at === "spot" ? [] : undefined);
  if (!spot) return <SideBones />;
  const go = (to: Screen) => () => goSpot(to);
  const here = (a: string) => (a === at ? { "aria-current": "page" as const } : {});
  const poster = spot.paper_code, [head, ...rest] = pinnedLines(spot.pinned);
  return (
    <>
      <button type="button" className="rw-spots-to" onClick={go({ at: "spot-mine", id })} data-testid="spot-own">
        <span className="rw-grow"><b className="rw-h2">{spot.name}</b><span className="rw-sub">{say("app.spot_mine.title")}</span></span><Ico name="chev" size={18} />
      </button>
      <div className="rw-spots-nums">
        <p><b>{spot.scans ?? 0}</b>{say("app.spot_mine.scans")}</p><p><b>{spot.inside ?? 0}</b>{say("app.spot_mine.inside")}</p><p><b>{spot.phrases ?? 0}</b>{say("app.spot_mine.phrases")}</p>
      </div>
      <List className="rw-spots-side">
        <Row icon="phrase" title={say("app.spot_feed.title")} onClick={go({ at: "spot", id })} {...here("spot")} />
        <Row icon="pin" title={say("app.spot_mine.pin")} onClick={go({ at: "spot-pin", id })} {...here("spot-pin")} />
        <Row icon="qr" title={say("app.spot_mine.door")} value={say("app.spot_mine.live")} onClick={go({ at: "spot-live", id })} {...here("spot-live")} />
        {poster && <Row icon="paper" title={say("app.poster.title")} onClick={go({ at: "spot-poster", code: poster, name: spot.name, closed: spot.closed === true })} {...here("spot-poster")} />}
        <Row icon="clock" title={say("app.spot_mine.till")} value={clock(spot.ends_at)} onClick={go({ at: "spot-mine", id })} />
      </List>
      {at === "spot" ? (
        <div className="rw-stack" data-gap="8">
          <p className="rw-lbl">{say("app.spot_feed.pin_head")}</p>
          {head ? <><Say size="m">{head}</Say><Facts lines={rest} /></> : <p className="rw-sub">{say("app.spot_mine.no_pin")}</p>}
        </div>
      ) : (
        <div className="rw-stack" data-gap="8">
          <p className="rw-lbl">{say("rw.spots.inside")}</p>
          {lines && lines.length > 0 ? <List className="rw-spots-side">{lines.slice(0, 4).map((l) => <Row key={l.id} title={l.text} onClick={go({ at: "spot", id })} />)}</List>
            : lines && <p className="rw-sub">{say("app.spot_mine.no_pin")}</p>}
        </div>
      )}
      <Note>{say("app.spot_mine.note")}</Note>
    </>
  );
}

/** The last phrases, beside the organiser's page. */
export function SpotInside({ client, id, state, count }: { client: Client; id: string; state: "ready" | "loading" | "failed"; count: number }) {
  const lines = useLines(client, id, state === "ready" ? undefined : []);
  if (state !== "ready") return <><h2 className="rw-h2">{say("rw.spots.inside")}</h2><SideBones still={state === "failed"} rows={7} /><Note>{say(state === "failed" ? "app.feed.err_body" : "app.spot_feed.loading")}</Note></>;
  return (
    <>
      <button type="button" className="rw-spots-to" onClick={() => goSpot({ at: "spot", id })} data-testid="spot-inside">
        <b className="rw-h2 rw-grow">{say("rw.spots.inside")}</b><Count>{count}</Count><Ico name="chev" size={18} />
      </button>
      {lines && lines.length > 0 ? (
        <List className="rw-spots-side" data-airy="">
          {lines.slice(0, 7).map((l) => <Row key={l.id} title={l.text} note={say(l.mine ? "app.spot_feed.mine" : "app.spot_feed.here")} onClick={() => goSpot({ at: "spot", id })} />)}
        </List>
      ) : lines && <><p className="rw-h3">{say("rw.spots.quiet")}</p><p className="rw-sub">{say("rw.spots.quiet_text")}</p></>}
    </>
  );
}

/** What the organiser pinned, beside a guest's spot. */
export function SpotPinned({ state, head, lines }: { state: "ready" | "loading" | "failed"; head?: string; lines: string[] }) {
  return (
    <>
      <p className="rw-lbl">{say("app.spot_feed.pin_head")}</p>
      {state !== "ready" ? <SideBones still={state === "failed"} /> : head ? (
        <>
          <Say>{head}</Say>
          <List className="rw-spots-side" data-airy="">{lines.map((l, i) => { const p = pinnedParts(l); return <Row key={i} icon={pinnedIcon(l)} title={<>{p.head && <small>{p.head}</small>}{p.body}</>} />; })}</List>
        </>
      ) : <p className="rw-sub">{say("app.spot_mine.no_pin")}</p>}
      <Note>{say("rw.spots.closed_only")}</Note>
    </>
  );
}
export const pinnedLines = (pinned: string | null | undefined): string[] => (pinned ?? "").split("\n").filter((l) => l.trim());

/** The form filled in, as the code's own page will show it. */
export function SpotWillShow({ name, till, kind, term, cap }: { name: string; till: string; kind: string; term: string; cap: string }) {
  return (
    <>
      <h2 className="rw-h2">{say("rw.spots.will_see")}</h2>
      <div className="rw-spots-plate">
        <span className="rw-spots-pic"><Ico name="lock" size={28} /></span>
        <div><p className="rw-h2">{name}</p><p className="rw-sub">{say("app.spot_scan.open_till", { time: till })}</p></div>
        <p className="rw-sub">{say("rw.spots.closed_only")} {say("rw.spots.street_stays")}</p>
      </div>
      <List className="rw-spots-side" data-airy="">
        <Row icon="paper" title={label("app.spot_new.kind")} value={kind} />
        <Row icon="clock" title={label("app.spot_new.term")} value={term} />
        <Row icon="friends" title={label("app.spot_new.cap")} value={cap} />
      </List>
      <Note>{say("app.spot_mine.note")}</Note>
    </>
  );
}
