// The conversation (redesign, talks.html chat and stand-chat-*). The session is the platform's
// (depth/web-platform/chat/chat_state.ts, the web's useChat holds the same): keys at each turn, the room, one's own
// span and silence, the resend schedule. This file only draws it: ChatPane takes a view and the actions, so the
// stand draws it from a view of its own (chat-stand.tsx).
// The web's testids: lines, mine, theirs, system, extra-like, send-again, text, send, chat-more, tombstone,
// show-safety, error, status; new ones: chat-back, chat-ring, starter-chip, quick-<sticker>, quick-game.
//
// The «…» sheet is chat-menu.tsx: its own history entry, so the system Back closes it.
// The game (chat-game, chat-game-offer, chat-game-board) is chat-game.tsx: its screens open over the conversation, drawn
// into the frame's overlay (OverlayCtx), a proposal is a card under the lines. The safety code (chat-safety) is a page
// of its own over the conversation too; its back returns here.
// Not here yet: the starters' list.
import { adFor } from "../shell/ads";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Client } from "@sdk/client.ts";
import { stickerOf, stickerText } from "@sdk/sticker.ts";
import { ChatSession, type ChatView, type Line } from "@platform/chat/chat_state.ts";
import type { ChatKeys, InboxChatRow } from "@platform/chat/keys.ts";
import { failedLine, LANG, label, say } from "../i18n";
import { Button, Card, Fill, Foot, Ico, Notice, nth, Orb, Round, RwScreen, Sheet, Stack, Top } from "../rw";
import { Tour } from "../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../shell/tour-logic";
import { useSkeleton } from "../shell/loading";
import { useMinWidth } from "../shell/useMinWidth";
import { bubblesOf, clipLine, clockOf, headerLine, popStep, ringOf, STICKER_SHEET, tableIdOf } from "./chat-logic";
import { ChatGame } from "./chat-game";
import { ChatMenu, OverlayCtx } from "./chat-menu";
import { QuickStrip, SayLine, stickerIcon, TalkTop } from "./talks/talk-parts";

export interface ChatActions {
  onBack: () => void;
  onSend: (line: string) => Promise<boolean>;
  onResend: (localId: string) => void;
  onMore: () => void;
  onSafety: () => void;
  onGame: () => void;
  /** The keys' reissue, asked or agreed (the stand's chat has none). */
  onRekey?: () => void;
  /** Back from the safety code's screen (the stand's chat has none). */
  onSafetyBack?: () => void;
}

/** chat-safety: the shield, the code in tiles (the node's code is five groups of four digits), and what it is for. The
 * web's testids: safety (the <code>), new: safety-back, safety-match. */
function SafetyScreen({ code, onBack }: { code: string; onBack?: () => void }) {
  const groups = /^\d{4}( \d{4})*$/.test(code) ? code.split(" ") : null;
  const page = useRef<HTMLElement>(null);
  useEffect(() => { page.current?.focus({ preventScroll: true }); }, []);
  return (
    <section ref={page} className="rw-talks-page" data-screen="chat-safety" aria-labelledby="chat-safety-title" tabIndex={-1}>
      <div className="rw-talks-deep">
        <Top onBack={() => onBack?.()} backTestid="safety-back" />
        <Fill mid className="rw-talks-mid">
          <Orb icon="shield" big />
          <Stack center>
            <h1 className="rw-h1" id="chat-safety-title">{label("app.chat.safety")}</h1>
            <p className="rw-lead">{say("app.chat.safety_note")}</p>
          </Stack>
          <code className="rw-talks-code" data-testid="safety">
            {groups ? groups.map((g, i) => <span key={i} className="rw-rise" style={nth(i)}>{g}{i < groups.length - 1 ? " " : ""}</span>) : <span data-long="">{code}</span>}
          </code>
        </Fill>
        <p className="rw-sub rw-center">{say("app.chat.safety_warn")}</p>
        <Foot col><Button icon="check" onClick={() => onBack?.()} data-testid="safety-match">{say("app.chat.safety_match")}</Button></Foot>
      </div>
    </section>
  );
}

/** A talk that is over: the middle and the foot. */
function Ended({ title, line, onSafety, onBack, ad }: { title: string; line: string; onSafety: () => void; onBack: () => void; ad: ReturnType<typeof adFor> }) {
  return (
    <>
      <Fill mid className="rw-talks-mid" data-testid="tombstone">
        <Orb icon="fade" big />
        <Stack center><h2 className="rw-h1">{title}</h2><p className="rw-lead">{line}</p></Stack>
        <AdBoxScreen ad={ad} />
      </Fill>
      <Foot col>
        <Round icon="shield" size={24} label={say("app.chat.safety")} className="rw-talks-side-btn" onClick={onSafety} data-testid="show-safety" />
        <Button icon="talks" onClick={onBack} data-testid="chat-to-talks">{say("app.wait.to_talks")}</Button>
      </Foot>
    </>
  );
}

/** What is asked about the keys, under the lines; with `goText` its button. */
function KeysCard({ id, role, title, goId, goText, busy, onGo }: { id: string; role?: "alert"; title: string; goId?: string; goText?: string; busy?: boolean; onGo?: () => void }) {
  return (
    <Card role={role} className="rw-talks-keys rw-rise" data-testid={goText ? id : undefined}>
      <div className="rw-line"><span className="rw-ink"><Ico name="keys" size={28} /></span><p className="rw-h3 rw-grow" data-testid={goText ? undefined : id}>{title}</p></div>
      {goText && <Button icon="shield" off={busy} onClick={onGo} data-testid={goId}>{goText}</Button>}
    </Card>
  );
}

// the strip over the field: four stickers of the node's set that open a talk, then all of them and the game
const STRIP: ReadonlyArray<{ id: string; icon: string }> = [{ id: "hi", icon: "wave" }, { id: "deal", icon: "deal" }, { id: "thanks", icon: "thanks" }, { id: "coffee", icon: "coffee" }];

/** HELP_tours.md «Беседа»: the line in the head, the quick replies, «⋯». */
export const CHAT_TOUR = "chat";
export const chatTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["chat-ring", "chat-quick", "chat-more"][n - 1], title: say(`app.tour.chat.${n}.title`), text: say(`app.tour.chat.${n}.text`) }));

/** `frame`: a screen of its own (/chat), or a pane beside the talks' list (1440), a <section> inside the inbox's screen. `menu`: the «…»,
 * drawn in the frame's overlay so its pages stay inside the pane. `alone`: the stand's safety code, a screen without the menu. */
export function ChatPane({ view, now, actions, game, menu, frame = "screen", hidden = false, alone, draft, onTable }: { draft?: string; onTable?: (id: string) => void; view: ChatView; now: number; actions: ChatActions; game?: ReactNode; menu?: ReactNode; frame?: "screen" | "pane"; hidden?: boolean; alone?: boolean }) {
  const [text, setText] = useState(draft ?? "");
  const { row, over } = view;
  // the «?» tour: on its own once per device at the first entry (never under automation, it would cover the field), then by «?»
  const [tour, setTour] = useState(false);
  const openTour = () => setTour(true);
  const closeTour = () => { markTourSeen(CHAT_TOUR); setTour(false); };
  useEffect(() => {
    if (!hidden && !over && shouldAutoShow(tourSeen(CHAT_TOUR), navigator.webdriver)) setTour(true);
  }, [hidden, over]);
  const tourEl = tour && !hidden && !over ? <Tour steps={chatTourSteps()} onClose={closeTour} /> : null;
  const line = headerLine(view, now);
  const ring = ringOf(view.endsAt, view.span, now);
  const starter = view.starters[0];
  // MOTION.md 02: the talk's first lines pop in one after another (--i = place in that first batch); a line that comes later pops at once.
  const firstBatch = useRef<number | null>(null);
  if (firstBatch.current === null && view.lines.length > 0) firstBatch.current = view.lines.length;
  // «typing» while the room opens, by the waiting rules (not under 300 ms, not under 600 ms once shown)
  const typing = useSkeleton(view.keysState === "opening" && !over);
  // the chip beside the quick ones opens the sheet of all the stickers (rw/sheet.tsx: Escape, the dim and the cross close it)
  const [stickers, setStickers] = useState(false);
  // the last line stays in sight: a new one comes under the eye if one reads the end, or if it is one's own
  const list = useRef<HTMLOListElement>(null), atEnd = useRef(true), size = useRef("");
  const sizeOf = (el: HTMLElement) => `${el.clientWidth}x${el.clientHeight}`;
  const count = view.lines.length;

  async function send(given?: string) {
    const typed = given === undefined;
    atEnd.current = true;
    const went = await actions.onSend(typed ? text.trim() : given);
    if (went && typed) setText("");
  }

  // screen 115: the device says it has no network
  const offline = useSyncExternalStore((on) => { window.addEventListener("online", on); window.addEventListener("offline", on); return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); }; }, () => !navigator.onLine);
  const keysBlock = view.askedByPeer ? (
    <KeysCard id="rekey-asked" title={say("web.chat.peer_asks")} goId="rekey-agree" goText={say("web.chat.rekey_agree")} busy={view.busy} onGo={view.busy ? undefined : actions.onRekey} />
  ) : view.waitingForPeer ? (
    <KeysCard id="rekey-waiting" title={say("web.chat.rekey_waiting")} />
  ) : view.keysState === "failed" ? (
    <KeysCard id="keys-failed" role="alert" title={say("app.chat.keys_failed")} goId="rekey-ask" goText={say("app.chat.new_keys")} busy={view.busy} onGo={view.busy ? undefined : actions.onRekey} />
  ) : null;
  useLayoutEffect(() => {
    if (list.current && atEnd.current) list.current.scrollTop = list.current.scrollHeight;
  }, [count, typing, hidden, keysBlock === null, !game]); // eslint-disable-line react-hooks/exhaustive-deps
  // the board opens beside the talk, the window turns, a card stands up over the field: the list gets lower, its last line stays in sight.
  // A scroll told between the new size and this observer is the size's doing, not the reader's: onScroll leaves `atEnd` as it was.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { size.current = sizeOf(el); if (atEnd.current) el.scrollTop = el.scrollHeight; });
    ro.observe(el);
    return () => ro.disconnect();
  }, [over]);

  // the head: back, the person and what is left, «?», «…»; `own` is the conversation's (its testids), the game's screen draws it again
  const bar = (onBack: () => void, backLabel: string, own: boolean): ReactNode => (
    <TalkTop onBack={onBack} backLabel={backLabel} backTestid={own ? "chat-back" : "game-back"} who={`${row.name}, ${view.peerAge}`}
      left={over ? undefined : ring.left} words={say(line.key, line.values)} lifeTestid={own ? "chat-ring" : undefined}>
      {own && !over && <Round kind="help" label={say("app.help.label")} onClick={openTour} data-testid="chat-help" />}
      {!over && <Round icon="more" label={`${say("app.chat.more")}: ${row.name}`} onClick={actions.onMore} data-testid={own ? "chat-more" : undefined} />}
    </TalkTop>
  );
  const [overEl, setOverEl] = useState<HTMLElement | null>(null);
  const tablet = useMinWidth("--bp-tablet"), desk = useMinWidth("--bp-desktop");

  const ended = <Ended title={label(view.blocked ? "app.chat.blocked_title" : "app.chat.over_title")} line={say("app.chat.over_text")} onSafety={actions.onSafety} onBack={actions.onBack} ad={adFor("talk-ended")} />;
  const lines = (
    <section className="rw-talks-lines" data-game={game ? "" : undefined}>
      {offline && <Notice icon="wifi-off" data-testid="chat-offline">{say("app.chat.offline")}</Notice>}
      <ol className="rw-talks-list" data-testid="lines" aria-live="polite" ref={list}
        onScroll={(e) => { const el = e.currentTarget; if (size.current === sizeOf(el)) atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
        {bubblesOf(view.lines).map(({ line: l, side }, at) => {
          const sticker = stickerOf(l.text);
          const words = sticker ? <><Ico name={stickerIcon(sticker)} size={24} />{say(`web.sticker.${sticker}`)}</> : l.text;
          const testid = l.extra ? "extra-like" : l.system ? "system" : l.mine ? "mine" : "theirs";
          // T-049.7: a line with a link to a table of this app is the table's card with «Sit down»; the rest stays a bubble
          const tableId = sticker || l.extra || l.system ? null : tableIdOf(l.text, location.origin);
          const time = <span className="rw-talks-time">{clockOf(l.at, LANG)}</span>;
          const row = { className: "rw-talks-ln rw-rise", "data-side": side, "data-state": l.state, style: nth(popStep(at, firstBatch.current)) };
          if (tableId) return (
            <li key={l.id} {...row}>
              <Card className="rw-talks-table" data-testid="talk-table-card">
                <p className="rw-h3">{l.text.replace(/\S*\/table\/\S+/, "").trim() || say("app.table.card_title")}</p>
                <Button icon="plus" onClick={() => onTable?.(tableId)} data-testid="talk-table-sit">{say("app.table.card_sit")}</Button>
              </Card>
              {time}
            </li>
          );
          return (
            <li key={l.id} {...row}>
              <p className={side === "middle" ? "rw-talks-aside" : "rw-bub"} data-mine={side === "mine" ? "" : undefined} data-sticker={sticker ? "" : undefined} data-testid={testid}>{words}</p>
              {time}
              {l.mine && l.state === "failed" && (
                <button type="button" className="rw-link" onClick={() => actions.onResend(l.id)} data-testid="send-again">{say("web.chat.send_again")}</button>
              )}
            </li>
          );
        })}
        {typing && (
          <li className="rw-talks-ln" data-side="theirs" data-testid="typing" aria-hidden="true">
            <p className="rw-bub"><span className="rw-typing"><i /><i /><i /></span></p>
          </li>
        )}
      </ol>
      {game}
      {keysBlock}
    </section>
  );
  const shut = view.keysState !== "open";
  const foot = (
    <section className="rw-stack" data-gap="8">
      <QuickStrip testid="chat-quick" items={[
        ...STRIP.map(({ id, icon }) => ({ id, icon, label: say(`web.sticker.${id}`), onPick: () => void send(stickerText(id)), off: shut, testid: `quick-${id}` })),
        { id: "stickers", icon: "more", label: say("app.chat.stickers"), onPick: () => setStickers(true), off: shut, testid: "quick-stickers" },
        { id: "game", icon: "dice", label: say("app.chat.quick.game"), onPick: actions.onGame, testid: "quick-game" },
      ]} />
      <SayLine value={text} onText={(t) => setText(clipLine(t))} onSend={() => void send()} placeholder={say("app.chat.placeholder")} label={say("app.chat.placeholder")}
        sendLabel={say("app.chat.send")} disabled={shut} off={!text.trim()} testid="text" sendTestid="send" />
      {view.error && <p className="rw-bad" role="alert" data-testid="error">{failedLine(new Error(view.error))}</p>}
    </section>
  );
  // not over the safety code, and only while the keys are open: a pick sends at once (panel 16.11)
  const sheet = stickers && !over && !hidden && view.safety === null && view.keysState === "open" ? (
    <Sheet title={say("app.chat.stickers")} onClose={() => setStickers(false)} closeTestid="stickers-veil">
      <div className="rw-talks-menu rw-talks-stickers" data-testid="chat-stickers">
        {STICKER_SHEET.map(({ id, icon }, i) => (
          <button key={id} type="button" className="rw-talks-sticker rw-rise" style={nth(i)} onClick={() => { setStickers(false); void send(stickerText(id)); }} data-testid={`sticker-${id}`}><Ico name={icon} size={26} />{label(`web.sticker.${id}`)}</button>
        ))}
      </div>
    </Sheet>
  ) : null;
  const talk = (
    <>
      <div className="rw-talks-deep">
        {bar(actions.onBack, say("common.back"), true)}
        {!over && starter && <div className="rw-talks-from" data-testid="starter-chip"><Ico name="phrase" size={18} /><span>{say("app.chat.started_from", { text: starter.text })}</span></div>}
        {over ? ended : <>{lines}{foot}</>}
      </div>
      {/* what stands over the talk hides it but keeps it mounted: the lines, their place and the words typed stay (rw-talks.css) */}
      <div className="k-ch-over" ref={setOverEl}>{view.safety !== null && <SafetyScreen code={view.safety} onBack={actions.onSafetyBack} />}{menu}{sheet}</div>
      {tourEl}
    </>
  );
  const data = { "data-over": over ? "1" : undefined, "data-keys": view.keysState, "data-id": row.id };
  return (
    <OverlayCtx.Provider value={{ el: overEl, bar, onMore: actions.onMore, rail: frame === "screen" && tablet && !desk }}>
      {frame === "screen"
        ? <RwScreen name="chat" title={row.name} tab={alone ? undefined : "chats"} sub aside={null} {...data}>{talk}</RwScreen>
        : <section className="rw-talks-pane" aria-label={row.name} data-testid="chat-pane" style={hidden ? { display: "none" } : undefined} {...data}>{talk}</section>}
    </OverlayCtx.Provider>
  );
}

/** The conversation held for the screen's life: the session, its clock, and what the pane asks of it. */
// hidden: a talk kept in the pane while another is shown (App.tsx): its session stays open and keeps the lines it acked
// held: the seat's read lines by chat (App.tsx), memory only, so leaving the screen does not lose what the node will not send again
export function Chat({ client, keys, row, held, onBack, frame = "screen", hidden = false, draft, onTable }: { draft?: string; onTable?: (id: string) => void; client: Client; keys: ChatKeys; row: InboxChatRow; held: Map<string, Line[]>; onBack: () => void; frame?: "screen" | "pane"; hidden?: boolean }) {
  const [session] = useState(() => new ChatSession({ client, keys, row, say, lines: held.get(row.id) }));
  useEffect(() => {
    session.start();
    return () => {
      if (session.view().over) held.delete(row.id);
      else held.set(row.id, session.heldLines());
      session.stop();
    };
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { session.setHidden(hidden); }, [session, hidden]);
  const view = useSyncExternalStore((on) => session.subscribe(on), () => session.view());
  const now = useNow();
  useEffect(() => {
    if (view.endsAt <= now) session.silenceLapsed();
  }, [now, view.endsAt, session]);
  // The «…» sheet rides an entry of its own over the chat's (as the feed's open card does): the system Back closes it.
  const sheetOf = () => (history.state as { sheet?: string } | null)?.sheet === "menu";
  // in the pane the entry may be another talk's sheet: a talk opened there starts with its menu shut
  const [menu, setMenu] = useState(() => frame === "screen" && sheetOf());
  useEffect(() => {
    const onPop = () => setMenu(!hidden && sheetOf());
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [hidden]);
  const openMenu = () => { history.pushState({ ...(history.state as object), sheet: "menu" }, "", location.href); setMenu(true); };
  const closeMenu = () => { if (sheetOf()) history.back(); else setMenu(false); };
  // a talk that ended while hidden has nothing left to keep: it leaves the pane's set
  useEffect(() => { if (hidden && frame === "pane" && view.over) onBack(); }, [hidden, frame, view.over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (hidden && menu) closeMenu(); }, [hidden]); // eslint-disable-line react-hooks/exhaustive-deps
  const safety = () => session.setSafety(keys.safetyCodeOf(row.id) ?? say("web.chat.keys_not_open"));
  return (
    <>
      <ChatPane view={view} now={now} frame={frame} hidden={hidden} draft={draft} onTable={onTable} menu={menu && !hidden && !view.over ? (
        <ChatMenu span={view.span} busy={view.busy} waitingForPeer={view.waitingForPeer} actions={{
          onClose: closeMenu,
          onSpan: (span) => void session.changeSpan(span),
          onGame: () => { session.setGameOpen(!view.gameOpen); closeMenu(); },
          onSafety: () => { safety(); closeMenu(); },
          onRekey: () => { void session.rekey(view.askedByPeer ? "agree" : "ask"); closeMenu(); },
          onEnd: () => { closeMenu(); void session.endChat(); },
          onBlock: () => { closeMenu(); void session.block(); },
        }} />
      ) : undefined} game={view.gameOpen && !hidden ? <ChatGame client={client} chatId={row.id} bump={view.gameBump} peer={row.name} onHide={() => session.setGameOpen(false)} /> : undefined} actions={{
        onBack,
        onSend: (line) => session.send(line),
        onResend: (id) => void session.resend(id),
        onMore: openMenu,
        onSafety: safety,
        onGame: () => session.setGameOpen(true),
        onRekey: () => void session.rekey(view.askedByPeer ? "agree" : "ask"),
        onSafetyBack: () => session.setSafety(null),
      }} />
    </>
  );
}

/** Seconds, ticking once a second (the silence's clock and the header's minutes). */
export function useNow(): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const tick = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);
  return now;
}
