// w3_inbox (sosed Dusk, mobile): the offers to talk as a strip of faces on top — a chip opens one offer; the likes
// open from the feed's menu (owner 04.11) — and the talks as rows below, each with the minutes left of its hour of silence as a ring. One
// GET /inbox?since page (client.inboxSince), read on opening and again on coming back to the window, as the web's
// Inbox; the rules are talks-logic.ts. Testids (the web's): matches, match, open-match, chats, chat, open-chat,
// quiet, error; plus chat-ring.
// Not as the sheet: the line under a talk is the web's (waiting, over, my span), not its last line — the inbox
// carries no text of a talk; the search in the head is not drawn (the web has no search over talks).
import { type ReactNode, useEffect, useState, type CSSProperties } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, LANG, say } from "../../i18n";
import { TalksEmpty } from "../../nd4/screens/talks-empty.gen";
import { OfferChip, OfferChipFresh, TalkRow as TalkRowView, TalksHead, TalksLabel } from "../../nd4/screens/talks-list.gen";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { useSkeleton } from "../../shell/loading";
import { Screen } from "../../shell/Screen";
import { TabBar, type Tab } from "../../shell/TabBar";
import { Tour } from "../../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../../shell/tour-logic";
import type { InboxChatRow } from "@platform/chat/keys.ts";
import { chatRowOf, listenInbox, marksSeen, type InboxCause, isFresh, lineOf, ringOf, splitInbox, type MatchRow, type Row, type TalkRow } from "./talks-logic";

const LAST_LOOK = "xor-inbox-last-look";
const now = () => Math.floor(Date.now() / 1000);
// 24 hours, as the sheets write it («21:04») and as a talk's own lines do (screens/chat-logic.ts clockOf)
const clock = (s?: number) => (s === undefined ? "" : new Date(s * 1000).toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit", hour12: false }));

/** The inbox page, read on opening, on coming back to the window and when the node says it changed. `mark`: this look is the person's own (the
 * talks' screen) and moves the «new» marks' moment; the desktop's right pane reads the same page without moving it. */
export function useInbox(client: Client, mark: boolean): { rows: Row[] | null; error: string | null } {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    load("open");
    const again = () => { if (document.visibilityState !== "hidden") load("focus"); };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    // a person standing on the list sees a chat opened meanwhile: the node's channel says «changed» (protocol §4.4)
    const stop = listenInbox(() => client.openInbox(), () => load("signal"));
    return () => { window.removeEventListener("focus", again); document.removeEventListener("visibilitychange", again); stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, error };
}

export interface TalksActions { onOpenMatch: (row: MatchRow) => void; onOpenChat: (row: InboxChatRow) => void; onLikes: () => void; onFeed?: () => void }

/** The strip of offers and the rows of talks: the talks' screen and the desktop's right pane draw the same list. */
export function TalksList({ rows: asked, error, actions, selectedId }: { rows: Row[] | null; error: string | null; actions: TalksActions; selectedId?: string }) {
  const { onOpenMatch, onOpenChat, onFeed } = actions;
  // MOTION.md: while the page is asked for, grey rows with the shimmer (not under 300 ms, not under 600 ms once shown): an answer that
  // lands while they stand waits behind them
  const skeleton = useSkeleton(asked === null && !error);
  const rows = skeleton ? null : asked;
  const { offers, talks } = splitInbox(rows ?? []);
  return (
    <>
      {rows?.length === 0 && !error ? (
        <><TalksEmpty title={say("web.inbox.empty")} line={say("app.talks.empty_line")} line2={say("app.talks.empty_line2")} goText={say("app.likes.empty_go")} onGo={onFeed} /><AdBoxScreen ad={adFor("no-talks")} /></>
      ) : (
        <section className="k-body k-pad8 nd-talks">
          {error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
          {skeleton && (
            <div className="k-tk-rows" data-testid="inbox-skeleton" aria-hidden="true">
              {[0, 1, 2].map((i) => <div key={i} className="k-tk-row k-ghost" />)}
            </div>
          )}
          {offers.length > 0 && <TalksLabel text={say("app.talks.offers_head")} />}
          <ul className="nd-offers" hidden={offers.length === 0} aria-label={label("web.inbox.offers")} data-testid="matches">
            {offers.map((m) => {
              const Chip = isFresh(m) ? OfferChipFresh : OfferChip;
              return <li key={m.id} data-testid="match" data-id={m.id}><Chip name={m.name} label={`${m.name}, ${m.age}`} onOpen={() => onOpenMatch(m as MatchRow)} /></li>;
            })}
          </ul>
          {talks.length > 0 && <TalksLabel text={say("app.talks.rows_head")} />}
          <ul className="nd-talk-rows" aria-label={label("web.inbox.chats")} data-testid="chats">
            {talks.map((c) => {
              const ring = ringOf(c, now());
              const row = chatRowOf(c);
              return (
                <li key={c.id} data-testid="chat" data-id={c.id} data-state={c.state}>
                  <TalkRowView who={`${c.name}, ${c.age}`} meta={ring ? clock(c.last_activity_at) : say("app.talks.ended")} line={lineOf(c, say)} fresh={isFresh(c)} freshLabel={say("web.ui.new")}
                    fade={ring ? `${(ring.share * 100).toFixed(1)}%` : undefined} fadeLabel={ring ? say("app.talks.minutes", { n: ring.minutes }) : undefined}
                    off={!row || undefined} current={c.id === selectedId ? "true" : undefined} onOpen={() => { if (row) onOpenChat(row); }} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

/** The tablet and up (tablet_834_Talks): the open talk stands beside the list (`beside`, the shell's ChatPane in its pane
 * frame), its row lit (`selectedId`); with none chosen yet, the first talk that opens is chosen (`pickFirst`), as the sheet. */
// HELP_tours.md, «Беседы»: chips, a talk's row, the new-message dot (the row carries the dot: no mark of its own, so it is shown centred).
export const TALKS_TOUR = "talks";
export const talksTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["matches", "chat", "chat-new"][n - 1], title: say(`app.tour.talks.${n}.title`), text: say(`app.tour.talks.${n}.text`) }));

export function Inbox({ client, onTab, onOpenMatch, onOpenChat, onLikes, beside, selectedId, pickFirst }: {
  client: Client; onTab: (tab: Tab) => void;
  onOpenMatch: (row: MatchRow) => void; onOpenChat: (row: InboxChatRow) => void; onLikes: () => void;
  beside?: ReactNode; selectedId?: string; pickFirst?: boolean;
}) {
  const { rows, error } = useInbox(client, true);
  useEffect(() => {
    if (!pickFirst || selectedId || !rows) return;
    for (const c of splitInbox(rows).talks) { const row = chatRowOf(c); if (row) { onOpenChat(row); return; } }
  }, [pickFirst, selectedId, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = say("app.talks.title");
  const [tour, setTour] = useState(() => shouldAutoShow(tourSeen(TALKS_TOUR), navigator.webdriver));
  return (
    <Screen name="inbox" title={title} className="k-screen" data-beside={beside ? "" : undefined}>
      <div className="k-col">
        <TalksHead help={() => setTour(true)} helpLabel={say("app.help.label")} />
        {tour && <Tour steps={talksTourSteps()} onClose={() => { markTourSeen(TALKS_TOUR); setTour(false); }} />}
        <TalksList rows={rows} error={error} actions={{ onOpenMatch, onOpenChat, onLikes, onFeed: () => onTab("feed") }} selectedId={selectedId} />
        {/* the desktop: a talk's board takes the middle column (chat-game.tsx Stage), the talk stays in its pane */}
        {beside && <section className="k-ch-stage" data-slot="game-stage" data-testid="game-stage" />}
        {beside}
        <TabBar active="chats" onSelect={onTab} />
      </div>
    </Screen>
  );
}
