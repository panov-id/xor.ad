// The talks (redesign, talks.html inbox*): the offers to talk as chips on top — a chip opens one offer; the likes
// open from the feed's menu (owner 04.11) — and the talks as cards below, each with the minutes left of its hour of silence as a bar. One
// GET /inbox?since page (client.inboxSince), read on opening and again on coming back to the window, as the web's
// Inbox; the rules are talks-logic.ts. Testids (the web's): matches, match, open-match, chats, chat, open-chat,
// quiet, error; plus chat-ring, chat-time, chat-line, chat-new, talks-empty-go, talks-again.
// The inbox carries no text of a talk: a row says its state (waiting, on, over); beside the feed a talk opened in this tab shows its last
// line too (`held`, the lines App keeps).
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { stickerOf } from "@sdk/sticker.ts";
import type { Line } from "@platform/chat/chat_state.ts";
import { failedLine, label, LANG, say } from "../../i18n";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { useSkeleton } from "../../shell/loading";
import { Bones, Button, Card, Fill, Foot, Ico, Life, nth, Orb, Round, RwScreen, Stack, Tile, Top } from "../../rw";
import type { Tab } from "../../shell/TabBar";
import { Tour } from "../../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../../shell/tour-logic";
import type { InboxChatRow } from "@platform/chat/keys.ts";
import { chatRowOf, listenInbox, marksSeen, type InboxCause, isFresh, lineOf, ringOf, splitInbox, type MatchRow, type OfferRow, type Row, type TalkRow } from "./talks-logic";

const LAST_LOOK = "xor-inbox-last-look";
const now = () => Math.floor(Date.now() / 1000);
// 24 hours, as the sheets write it («21:04») and as a talk's own lines do (screens/chat-logic.ts clockOf)
const clock = (s?: number) => (s === undefined ? "" : new Date(s * 1000).toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit", hour12: false }));

/** The inbox page, read on opening, on coming back to the window and when the node says it changed. `mark`: this look is the person's own (the
 * talks' screen) and moves the «new» marks' moment; the desktop's right pane reads the same page without moving it. `again`: read it once more. */
export function useInbox(client: Client, mark: boolean): { rows: Row[] | null; error: string | null; again: () => void } {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const read = useRef<(cause: InboxCause) => void>(() => {});
  useEffect(() => {
    // One read at a time: a signal that comes while a read is out asks for one more after it, not a second at once.
    let reading = false;
    let queued: InboxCause | null = null;
    const load = (cause: InboxCause) => {
      if (reading) { queued = queued && !marksSeen(cause, true) ? queued : cause; return; }
      reading = true;
      let since: number | undefined;
      try { since = Number(sessionStorage.getItem(LAST_LOOK) ?? "") || undefined; } catch { /* no storage: all is new */ }
      client.inboxSince(since).then((page) => {
        setRows(page.items as unknown as Row[]);
        setError(null);
        if (marksSeen(cause, mark)) { try { sessionStorage.setItem(LAST_LOOK, String(now())); } catch { /* as above */ } }
      }).catch((e: Error) => setError(failedLine(e))).finally(() => {
        reading = false;
        const next = queued;
        queued = null;
        if (next) load(next);
      });
    };
    read.current = load;
    load("open");
    const again = () => { if (document.visibilityState !== "hidden") load("focus"); };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    // a person standing on the list sees a chat opened meanwhile: the node's channel says «changed» (protocol §4.4)
    const stop = listenInbox(() => client.openInbox(), () => load("signal"));
    return () => { window.removeEventListener("focus", again); document.removeEventListener("visibilitychange", again); stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, error, again: () => read.current("open") };
}

export interface TalksActions { onOpenMatch: (row: MatchRow) => void; onOpenChat: (row: InboxChatRow) => void; onLikes: () => void; onFeed?: () => void }
/** Where the list stands: the talks' own screen, the side of an open talk (1440), beside another screen (TalksPane.tsx). */
export type TalksPlace = "screen" | "side" | "beside";

/** The offers and the talks: the talks' screen and the desktop's panels draw the same list. `held`: the lines read in this tab. */
export function TalksList({ rows: asked, error, actions, selectedId, onAgain, place = "screen", held }: {
  rows: Row[] | null; error: string | null; actions: TalksActions; selectedId?: string; onAgain?: () => void; place?: TalksPlace; held?: Map<string, Line[]>;
}) {
  const { onOpenMatch, onOpenChat, onFeed } = actions;
  // MOTION.md: while the page is asked for, bare rows with the shimmer (not under 300 ms, not under 600 ms once shown): an answer that
  // lands while they stand waits behind them
  const skeleton = useSkeleton(asked === null && !error);
  const rows = skeleton ? null : asked;
  const { offers, talks } = splitInbox(rows ?? []);
  const panel = place !== "screen", beside = place === "beside";
  if (error && !rows?.length) return (
    <Fill mid className="rw-talks-none">
      <div className="rw-talks-group" role="alert" data-testid="error">
        <Orb icon="alert" ask big={!panel} />
        {/* an unnamed failure is said by the title and the line below; a named one keeps its own words */}
        <Stack center>
          <h2 className={panel ? "rw-h2" : "rw-h1"}>{say("rw.talks.failed")}</h2>
          <p className="rw-lead">{error === say("app.failed") ? say("rw.talks.failed_text") : error}</p>
        </Stack>
      </div>
      {onAgain && <Foot><Button icon="refresh" onClick={onAgain} data-testid="talks-again">{say("rw.common.again")}</Button></Foot>}
    </Fill>
  );
  if (rows?.length === 0) return (
    <>
      <Fill mid className="rw-talks-none" data-testid="quiet">
        <div className="rw-talks-group">
          <Orb icon="talks" big={!panel} />
          <Stack center>
            <h2 className={panel ? "rw-h2" : "rw-h1"}>{say("web.inbox.empty")}</h2>
            <p className="rw-lead">{say("app.talks.empty_line")}<br />{say("app.talks.empty_line2")}</p>
          </Stack>
        </div>
        {onFeed && <Foot><Button icon="feed" onClick={onFeed} data-testid="talks-empty-go">{say("app.likes.empty_go")}</Button></Foot>}
      </Fill>
      <AdBoxScreen ad={adFor("no-talks")} />
    </>
  );
  return (
    <Fill>
      {error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>}
      {skeleton && <div data-testid="inbox-skeleton" aria-hidden="true"><Bones kind="rows" count={panel ? 4 : 6} /></div>}
      {offers.length > 0 && <p className="rw-lbl">{label("app.talks.offers_head")}</p>}
      <ul className={beside ? "rw-talks-rows" : "rw-chips"} hidden={offers.length === 0} aria-label={label("web.inbox.offers")} data-testid="matches">
        {offers.map((m, i) => <li key={m.id} data-testid="match" data-id={m.id}><OfferItem m={m} n={i} card={beside} current={m.id === selectedId} onOpen={() => onOpenMatch(m as MatchRow)} /></li>)}
      </ul>
      {offers.length > 0 && talks.length > 0 && <p className="rw-lbl">{label("app.talks.rows_head")}</p>}
      <ul className="rw-talks-rows" aria-label={label("web.inbox.chats")} data-testid="chats">
        {talks.map((c, i) => {
          const row = chatRowOf(c);
          return (
            <li key={c.id} data-testid="chat" data-id={c.id} data-state={c.state}>
              <TalkItem c={c} n={offers.length + i} current={c.id === selectedId} off={!row} beside={beside} onOpen={() => { if (row) onOpenChat(row); }}
                last={beside ? held?.get(c.id)?.filter((l) => !l.system && !l.extra).at(-1)?.text : undefined} />
            </li>
          );
        })}
      </ul>
      {panel && rows && <p className="rw-sub rw-talks-hour">{say("rw.talks.hour")}</p>}
    </Fill>
  );
}

/** An offer: a chip with the hand, lit and waving while it is new; `card`: beside the feed, with the age and their phrase. */
function OfferItem({ m, n, card, current, onOpen }: { m: OfferRow; n: number; card: boolean; current: boolean; onOpen: () => void }) {
  const fresh = isFresh(m), name = `${m.name}, ${m.age}`, text = (m as Partial<MatchRow>).phrase?.text;
  const hand = <span className={fresh ? "rw-wave" : undefined}><Ico name="hand" size={card ? 22 : 20} /></span>;
  if (!card) return <button type="button" className="rw-chip rw-rise" style={nth(n)} data-on={fresh || current ? "" : undefined} aria-current={current ? "true" : undefined} aria-label={name} onClick={onOpen} data-testid="open-match">{hand}{m.name}</button>;
  return (
    <Tile className="rw-talks-row rw-rise" style={nth(n)} onClick={onOpen} data-testid="open-match">
      <span className="rw-line" data-gap="8"><b className="rw-h3 rw-grow">{name}</b><span className="rw-ink">{hand}</span></span>
      {text && <span className="rw-sub">{text}</span>}
    </Tile>
  );
}

/** A talk: the name, the time of its last line, how it stands, the dot of what waits; the bar with the minutes left. */
function TalkItem({ c, n, current, off, last, beside, onOpen }: { c: TalkRow; n: number; current: boolean; off: boolean; last?: string; beside: boolean; onOpen: () => void }) {
  const ring = ringOf(c, now()), fresh = isFresh(c), sticker = last === undefined ? null : stickerOf(last);
  const time = ring && clock(c.last_activity_at);
  const state = <span className="rw-sub rw-talks-state" data-new={fresh ? "" : undefined} data-testid="chat-line">{sticker ? say(`web.sticker.${sticker}`) : last || lineOf(c, say)}</span>;
  return (
    <Tile className="rw-talks-row rw-rise" style={nth(n)} on={current} aria-current={current ? "true" : undefined} aria-disabled={off || undefined} tabIndex={off ? -1 : undefined}
      data-over={ring ? undefined : ""} onClick={onOpen} data-testid="open-chat">
      <span className="rw-line" data-gap="8" data-wrap={beside ? undefined : ""}>
        <b className={beside ? "rw-h3 rw-grow" : "rw-h3"}>{`${c.name}, ${c.age}`}</b>
        {time && <span className="rw-talks-time" data-testid="chat-time">{time}</span>}
        {!beside && state}
        {fresh && <span className="rw-talks-dot rw-pop" role="img" aria-label={say("web.ui.new")} data-testid="chat-new" />}
      </span>
      {beside && state}
      {ring ? <Life wide left={ring.share} data-testid="chat-ring">{say("app.talks.minutes", { n: ring.minutes })}</Life> : <span className="rw-life" data-testid="chat-time">{say("app.talks.ended")}</span>}
    </Tile>
  );
}

/** The desktop: `beside` is the shell's talks and matches in their pane frame; with one on show (`opened`) it takes the pane and the list stands
 * before it, its row lit (`selectedId`); with none the list has the pane. `pickFirst`: with none chosen yet the first talk that opens is chosen. */
// HELP_tours.md, «Беседы»: chips, a talk's row, the new-message dot (the row carries the dot: no mark of its own, so it is shown centred).
export const TALKS_TOUR = "talks";
export const talksTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["matches", "chat", "chat-new"][n - 1], title: say(`app.tour.talks.${n}.title`), text: say(`app.tour.talks.${n}.text`) }));

export function Inbox({ client, onTab, onOpenMatch, onOpenChat, onLikes, beside, opened, selectedId, pickFirst }: {
  client: Client; onTab: (tab: Tab) => void;
  onOpenMatch: (row: MatchRow) => void; onOpenChat: (row: InboxChatRow) => void; onLikes: () => void;
  beside?: ReactNode; opened?: boolean; selectedId?: string; pickFirst?: boolean;
}) {
  const { rows, error, again } = useInbox(client, true);
  useEffect(() => {
    if (!pickFirst || selectedId || !rows) return;
    for (const c of splitInbox(rows).talks) { const row = chatRowOf(c); if (row) { onOpenChat(row); return; } }
  }, [pickFirst, selectedId, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = say("app.talks.title");
  const [tour, setTour] = useState(() => shouldAutoShow(tourSeen(TALKS_TOUR), navigator.webdriver));
  // the list goes from the pane to the side when a talk opens: the row pressed is drawn anew, and the focus goes to it, not to the page
  const side = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (opened && (document.activeElement === null || document.activeElement === document.body)) side.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
  }, [opened, selectedId]);
  const list = (
    <>
      <Top title={title}><Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="talks-help" /></Top>
      <TalksList rows={rows} error={error} actions={{ onOpenMatch, onOpenChat, onLikes, onFeed: () => onTab("feed") }} selectedId={selectedId} onAgain={again} place={opened ? "side" : "screen"} />
    </>
  );
  return (
    <RwScreen name="inbox" title={title} tab="chats" onTab={onTab} data-beside={beside ? "" : undefined}
      aside={opened ? <div className="rw-talks-side" ref={side}>{list}</div> : <TalksHow />} asideSide={opened ? "start" : "end"} asideLabel={opened ? title : say("app.help.label")}>
      {tour && <Tour steps={talksTourSteps()} onClose={() => { markTourSeen(TALKS_TOUR); setTour(false); }} />}
      {!opened && list}
      {/* the desktop: a talk's board stands in the pane beside the talk (chat-game.tsx Stage) */}
      {beside && <section className="k-ch-stage" data-slot="game-stage" data-testid="game-stage" />}
      {/* always at this place of the tree: a talk opened once stays mounted while another one, or none, is on show */}
      {beside}
    </RwScreen>
  );
}

/** The side panel of 1440 while no talk is open: what the tour of the talks says, at rest. */
function TalksHow() {
  const signs = [<Ico name="hand" size={32} />, <Life left={0.6} />, <span className="rw-talks-dot" />];
  return (
    <>
      <h2 className="rw-h2">{say("app.help.label")}</h2>
      {signs.map((sign, i) => (
        <Card key={i} className="rw-talks-tip">
          <span className="rw-ink" aria-hidden="true">{sign}</span>
          <h3 className="rw-h3">{say(`app.tour.talks.${i + 1}.title`)}</h3>
          <p className="rw-sub">{i === 2 ? say("rw.talks.dot_waits") : say(`app.tour.talks.${i + 1}.text`)}</p>
        </Card>
      ))}
    </>
  );
}
