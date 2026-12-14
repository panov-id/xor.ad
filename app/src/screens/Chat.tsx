// The conversation (sosed Dusk: w3_chat; over: w3_chat-over). The session is the platform's
// (depth/web-platform/chat/chat_state.ts, the web's useChat holds the same): keys at each turn, the room, one's own
// span and silence, the resend schedule. This file only draws it: ChatPane takes a view and the actions, so the
// stand draws it from a view of its own (stand.tsx) and the measure reads the sheet's geometry off it.
// The web's testids: lines, mine, theirs, system, extra-like, send-again, text, send, chat-more, tombstone,
// show-safety, error, status; new ones: chat-back, chat-ring, starter-chip, quick-<sticker>, quick-game.
//
// The «…» sheet is chat-menu.tsx (w3_chat-more): its own history entry, so the system Back closes it.
// The game (chat-game, chat-game-offer, chat-game-board) is chat-game.tsx: its screens open over the conversation, drawn
// into the frame's overlay (OverlayCtx), a proposal is a card under the lines. The safety code (chat-safety) is a screen
// of its own over the conversation too; its back returns here.
// Not here yet: the starters' list.
import { ChatScreenTablet } from "../nd4/chat-tablet.gen";
import { ChatPaneLaptop } from "../nd4/chat-laptop.gen";
import { TalkScreen } from "../nd4/screens/talk.gen";
import { RailTablet } from "../shell/TabBar";
import { useDrawing } from "../nd4/drawing";
import { ChatOffline, KeysCard } from "../nd4/screens/chat-parts.gen";
import { SafetyBody, SafetyTile } from "../nd4/screens/safety.gen";
import { ChatEnded } from "../nd4/screens/chat-ended.gen";
import { adFor } from "../shell/ads";
import { ChatEndedLaptop } from "../nd4/screens/chat-ended-laptop.gen";
import { ChatEndedTablet } from "../nd4/screens/chat-ended-tablet.gen";
import { ChatStickersScreen } from "../nd4/screens/chat-stickers.gen";
import { ChatStickersScreenTablet } from "../nd4/screens/chat-stickers-tablet.gen";
import { ChatStickersScreenLaptop } from "../nd4/screens/chat-stickers-laptop.gen";
import { GameStickerScreen } from "../nd4/screens/game-sticker.gen";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Client } from "@sdk/client.ts";
import { stickerOf, stickerText } from "@sdk/sticker.ts";
import { ChatSession, type ChatView, type Line } from "@platform/chat/chat_state.ts";
import type { ChatKeys, InboxChatRow } from "@platform/chat/keys.ts";
import { failedLine, LANG, label, say } from "../i18n";
import { NdIcon } from "../shell/NdIcon";
import { Tour } from "../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../shell/tour-logic";
import { useSkeleton } from "../shell/loading";
import { Screen } from "../shell/Screen";
import { bubblesOf, clipLine, clockOf, headerLine, popStep, ringOf, STICKER_SHEET, tableIdOf } from "./chat-logic";
import { ChatGame } from "./chat-game";
import { ChatMenu, OverlayCtx } from "./chat-menu";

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
 * web's testids: safety (holding the code in a <code>), new: safety-back. */
function SafetyScreen({ code, onBack }: { code: string; onBack?: () => void }) {
  const groups = /^\d{4}( \d{4})*$/.test(code) ? code.split(" ") : null;
  return (
    <div className="k-col k-ch-full" data-screen="chat-safety">
      <header className="k-row k-bar">
        <button type="button" className="k-bar-btn" aria-label={say("common.back")} onClick={onBack} data-testid="safety-back"><NdIcon name="back" /></button>
      </header>
      <SafetyBody title={label("app.chat.safety")} line={say("app.chat.safety_note")} warn={say("app.chat.safety_warn")} matchText={say("app.chat.safety_match")} onMatch={onBack}
        tiles={groups ? groups.map((g, i) => <SafetyTile key={i} text={g} />) : <SafetyTile text={code} />} />
    </div>
  );
}

// chat.html: the sticker strip (the prototype draws twelve; the SDK's set has these five that open a talk, and the game) and the icon each is drawn with
// screen 113 (kypros-*.html): Wave, Good, Thanks, Coffee? and Play — the same five as screen 111 (talks-logic.ts WAIT_CHIPS: good is the deal sticker)
const STRIP: ReadonlyArray<{ id: string; icon: string }> = [{ id: "hi", icon: "wave" }, { id: "deal", icon: "deal" }, { id: "thanks", icon: "thanks" }, { id: "coffee", icon: "coffee" }];

/** `frame`: a screen of its own (the phone, /chat), or a pane beside the talks' list (the tablet and up: tablet_834_Talks), a
 * <section> inside the inbox's screen, without its own back. */
/** `menu`: the «…» sheet, drawn in the frame's overlay so a pane keeps it inside (desktop-1440 5-talks/chat-more.svg). */
/** HELP_tours.md «Беседа»: the line in the head, the quick replies, «⋯». */
export const CHAT_TOUR = "chat";
export const chatTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["chat-ring", "chat-quick", "chat-more"][n - 1], title: say(`app.tour.chat.${n}.title`), text: say(`app.tour.chat.${n}.text`) }));

export function ChatPane({ view, now, actions, game, menu, frame = "screen", hidden = false, draft, onTable }: { draft?: string; onTable?: (id: string) => void; view: ChatView; now: number; actions: ChatActions; game?: ReactNode; menu?: ReactNode; frame?: "screen" | "pane"; hidden?: boolean }) {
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
  // screen 114: the chip beside the quick ones opens the sticker sheet in the overlay; Escape or the veil closes it
  const [stickers, setStickers] = useState(false);
  useEffect(() => {
    if (!stickers) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setStickers(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [stickers]);

  async function send(given?: string) {
    const typed = given === undefined;
    const went = await actions.onSend(typed ? text.trim() : given);
    if (went && typed) setText("");
  }

  // screen 115: the device says it has no network
  const offline = useSyncExternalStore((on) => { window.addEventListener("online", on); window.addEventListener("offline", on); return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); }; }, () => !navigator.onLine);
  const keysBlock = view.askedByPeer ? (
    <KeysCard id="rekey-asked" title={say("web.chat.peer_asks")} goId="rekey-agree" goText={say("web.chat.rekey_agree")} busy={view.busy} onGo={view.busy ? undefined : actions.onRekey} />
  ) : view.waitingForPeer ? (
    <div className="k-tile k-ch-keys"><div className="k-row"><NdIcon name="keys" /><p data-testid="rekey-waiting">{say("web.chat.rekey_waiting")}</p></div></div>
  ) : view.keysState === "failed" ? (
    <KeysCard id="keys-failed" role="alert" title={say("app.chat.keys_failed")} goId="rekey-ask" goText={say("app.chat.new_keys")} busy={view.busy} onGo={view.busy ? undefined : actions.onRekey} />
  ) : null;

  // the bar: back, the person's pill (face, name and what is left, the ring), «…»; `own` is the conversation's (its testids), the game's screen draws it again
  const bar = (onBack: () => void, backLabel: string, own: boolean): ReactNode => (
    <header className="k-row k-bar">
      <button type="button" className="k-bar-btn" aria-label={backLabel} onClick={onBack} data-testid={own ? "chat-back" : undefined}><NdIcon name="back" /></button>
      <div className="k-bar-title k-ch-who">
        <span className="k-ch-ava" aria-hidden="true"><NdIcon name="me" /></span>
        <div className="k-stack k-ch-name">
          <h1>{`${row.name}, ${view.peerAge}`}</h1>
          <p className={over ? "k-meta k-ch-line k-ch-line-over" : "k-meta k-ch-line"}>{say(line.key, line.values)}</p>
        </div>
        <svg className="k-tk-ring" width="40" height="40" role="img" aria-label={say("app.chat.ring", { m: ring.minutes })} data-testid={own ? "chat-ring" : undefined}>
          <circle cx="20" cy="20" r="16" fill="none" stroke="var(--tile-strong)" strokeWidth="5" />
          <circle cx="20" cy="20" r="16" fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(Math.max(0, Math.min(1, Number(ring.left))) * 100.5).toFixed(1)} 100.5`} transform="rotate(-90 20 20)" />
        </svg>
      </div>
      {own && !over && <button type="button" className="k-bar-btn" aria-label={say("app.help.label")} onClick={openTour} data-testid="chat-help">?</button>}
      {!over && <button type="button" className="k-bar-btn" aria-label={`${say("app.chat.more")}: ${row.name}`} onClick={actions.onMore} data-testid={own ? "chat-more" : undefined}><NdIcon name="more" /></button>}
    </header>
  );
  const [overEl, setOverEl] = useState<HTMLElement | null>(null);
  // docs/newdesign4 screen 124: the middle and the actions from the archive, in the app's frame
  const drawing = useDrawing();
  const Ended = drawing === "laptop" ? ChatEndedLaptop : drawing === "tablet" ? ChatEndedTablet : ChatEnded;

  const ended = <><Ended title={label(view.blocked ? "app.chat.blocked_title" : "app.chat.over_title")} line={say("app.chat.over_text")} safetyLabel={say("app.chat.safety")} onSafety={actions.onSafety} backText={say("app.wait.to_talks")} onBack={actions.onBack} ad={adFor("talk-ended")} /></>;
  const lines = (
          <section className="k-body k-pad8 k-ch-lines" data-game={game ? "" : undefined}>
            {offline && <ChatOffline text={say("app.chat.offline")} />}
            <ol className="k-ch-list" data-testid="lines" aria-live="polite">
              {starter && frame === "pane" && drawing !== "tablet" && drawing !== "laptop" && (
                <li className="k-note k-ch-starter" data-testid="starter-chip"><NdIcon name="phrase" /><span>{say("app.chat.started_from", { text: starter.text })}</span></li>
              )}
              {bubblesOf(view.lines).map(({ line: l, side }, at) => {
                const sticker = stickerOf(l.text);
                const words = sticker ? say(`web.sticker.${sticker}`) : l.text;
                const testid = l.extra ? "extra-like" : l.system ? "system" : l.mine ? "mine" : "theirs";
                // T-049.7: a line with a link to a table of this app is the table's card with «Sit down»; the rest stays a bubble
                const tableId = sticker || l.extra || l.system ? null : tableIdOf(l.text, location.origin);
                if (tableId) return (
                  <li key={l.id} className={`k-ch-row k-ch-${side}`} data-state={l.state} style={{ "--i": popStep(at, firstBatch.current) } as CSSProperties}>
                    <div className="k-tile k-ch-bubble" data-testid="talk-table-card">
                      <p>{l.text.replace(/\S*\/table\/\S+/, "").trim() || say("app.table.card_title")}</p>
                      <button type="button" className="k-cta" onClick={() => onTable?.(tableId)} data-testid="talk-table-sit"><NdIcon name="plus" /><span>{say("app.table.card_sit")}</span></button>
                    </div>
                    <span className="k-meta k-ch-time">{clockOf(l.at, LANG)}</span>
                  </li>
                );
                return (
                  <li key={l.id} className={`k-ch-row k-ch-${side}`} data-state={l.state} style={{ "--i": popStep(at, firstBatch.current) } as CSSProperties}>
                    <p className={sticker ? "k-ch-bubble k-ch-sticker" : "k-ch-bubble"} data-testid={testid}>{words}</p>
                    <span className="k-meta k-ch-time">{clockOf(l.at, LANG)}</span>
                    {l.mine && l.state === "failed" && (
                      <button type="button" className="k-ch-again" onClick={() => actions.onResend(l.id)} data-testid="send-again">{say("web.chat.send_again")}</button>
                    )}
                  </li>
                );
              })}
              {typing && (
                <li className="k-ch-row k-ch-theirs k-ch-typing" data-testid="typing" aria-hidden="true">
                  <p className="k-ch-bubble"><i /><i /><i /></p>
                </li>
              )}
            </ol>
            {game}
            {keysBlock}
          </section>
  );
  const foot = (
          <section className="k-panel k-pad8 k-ch-foot">
            <div className="k-ch-quick" role="list" data-testid="chat-quick">
              {STRIP.map(({ id, icon }) => (
                <button key={id} type="button" role="listitem" className="k-ch-chip" aria-label={say(`web.sticker.${id}`)} onClick={() => void send(stickerText(id))} disabled={view.keysState !== "open"} data-testid={`quick-${id}`}>
                  <NdIcon name={icon} />
                </button>
              ))}
              <button type="button" role="listitem" className="k-ch-chip" aria-label={say("app.chat.stickers")} onClick={() => setStickers(true)} disabled={view.keysState !== "open"} data-testid="quick-stickers"><NdIcon name="more" /></button>
              <button type="button" role="listitem" className="k-ch-chip" aria-label={say("app.chat.quick.game")} onClick={actions.onGame} data-testid="quick-game"><NdIcon name="dice" /></button>
            </div>
            <form className="k-row" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <input
                className="k-tk-input" value={text} onChange={(e) => setText(clipLine(e.target.value))} placeholder={say("app.chat.placeholder")}
                aria-label={say("app.chat.placeholder")} disabled={view.keysState !== "open"} data-testid="text"
              />
              <button type="submit" className="k-tk-send" aria-label={say("app.chat.send")} disabled={view.keysState !== "open" || !text.trim()} data-testid="send"><NdIcon name="send" /></button>
            </form>
            {view.error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{failedLine(new Error(view.error))}</p>}
          </section>
  );
  const StickersSheet = drawing === "laptop" ? ChatStickersScreenLaptop : drawing === "tablet" ? ChatStickersScreenTablet : ChatStickersScreen;
  // not over the safety code, and only while the keys are open: a pick sends at once (panel 16.11)
  const sheet = stickers && !over && !hidden && view.safety === null && view.keysState === "open" ? (
    <StickersSheet title={say("app.chat.stickers")} onClose={() => setStickers(false)} items={STICKER_SHEET.map(({ id, icon }) => (
      <GameStickerScreen key={id} id={id} label={say(`web.sticker.${id}`)} icon={<NdIcon name={icon} />} onPick={() => { setStickers(false); void send(stickerText(id)); }} />
    ))} />
  ) : null;
  const overlay = <div className="k-ch-over" ref={setOverEl}>{view.safety !== null && <SafetyScreen code={view.safety} onBack={actions.onSafetyBack} />}{menu}{sheet}</div>;
  // docs/newdesign4 screen 113: the tablet's talk is the archive's pane beside its rail; the lines and the foot are the same live ones
  const left = `${(Math.max(0, Math.min(1, Number(ring.left))) * 100).toFixed(0)}%`;
  if (frame === "screen" && drawing === "tablet") {
    return (
      <OverlayCtx.Provider value={{ el: overEl, bar, rail: true }}>
        <main className="k-screen nd-screen ch" data-screen="chat" data-width="tablet" data-over={over ? "1" : undefined} data-keys={view.keysState} data-id={row.id}>
          <RailTablet active="chats" />
          <ChatScreenTablet backLabel={say("common.back")} onBack={actions.onBack} who={`${row.name}, ${view.peerAge}`} line={say(line.key, line.values)} overMark={over ? "1" : undefined}
            left={left} leftLabel={say("app.chat.ring", { m: ring.minutes })}
            helpLabel={say("app.help.label")} help={over ? undefined : openTour} moreLabel={`${say("app.chat.more")}: ${row.name}`} onMore={over ? undefined : actions.onMore} starter={over || !starter ? undefined : say("app.chat.started_from", { text: starter.text })}
            lines={over ? ended : lines} foot={over ? undefined : foot} />
          {overlay}
          {tourEl}
        </main>
      </OverlayCtx.Provider>
    );
  }
  // screen 113 at the phone (family talk): the head, the phrase's line and the column are the archive's, the lines and the foot the same live ones.
  // A pane beside the talks' list keeps the app's own bar: the archive draws no pane of the talk alone.
  // screen 113 at 1440 (three panes): the talk's pane beside the app's list is the archive's third pane
  const Drawn = frame === "pane" && drawing === "laptop" ? ChatPaneLaptop : TalkScreen;
  const talk = (frame === "screen" || Drawn === ChatPaneLaptop) && (
    <Drawn backLabel={say("common.back")} onBack={actions.onBack} who={`${row.name}, ${view.peerAge}`} line={say(line.key, line.values)} overMark={over ? "1" : undefined}
      left={left} leftLabel={say("app.chat.ring", { m: ring.minutes })}
      helpLabel={say("app.help.label")} help={over ? undefined : openTour} moreLabel={`${say("app.chat.more")}: ${row.name}`} onMore={over ? undefined : actions.onMore} starter={over || !starter ? undefined : say("app.chat.started_from", { text: starter.text })}
      lines={over ? ended : lines} foot={over ? undefined : foot} />
  );
  return (
    <OverlayCtx.Provider value={{ el: overEl, bar }}>
    <Frame hidden={hidden} frame={frame} title={row.name} over={over} keys={view.keysState} id={row.id}
      overlay={overlay}>
      {talk || <>{bar(actions.onBack, say("common.back"), true)}{over ? ended : <>{lines}{foot}</>}</>}
    </Frame>
    {tourEl}
    </OverlayCtx.Provider>
  );
}

/** The conversation held for the screen's life: the session, its clock, and what the pane asks of it. */
function Frame({ hidden, frame, title, over, keys, id, overlay, children }: { hidden: boolean; frame: "screen" | "pane"; title: string; over: boolean; keys: string; id: string; overlay: ReactNode; children: ReactNode }) {
  const data = { "data-over": over ? "1" : undefined, "data-keys": keys, "data-id": id };
  return frame === "screen"
    ? <Screen name="chat" title={title} className="k-screen" {...data}><div className="k-col">{children}</div>{overlay}</Screen>
    : <section className="ch ch-pane k-ch-pane" aria-label={title} data-testid="chat-pane" style={hidden ? { display: "none" } : undefined} {...data}><div className="k-col">{children}</div>{overlay}</section>;
}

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
