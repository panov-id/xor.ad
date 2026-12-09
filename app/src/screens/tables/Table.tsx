// A table (sheets w3_table-*, sosed Dusk, mobile): the bar — back, «game · name», «…» — the two faces with the line
// under mine and the ring of the move's minutes, the board on its panel, and the stickers as chips at the foot. The
// web's Table.tsx moves: the view once (Tables.view), then the room's frames laid on it (depth/web-platform
// table_room.ts, depth/core applyFrame); moves, passes, proposals and lines through depth/core Tables. The node keeps
// every rule (relay/node/src/lib/tables_*.ts); what the frame shows is table-logic.ts, each board draws its own part.
// Back leaves the table with the seat kept (web TB1, owner 11.10.2026: «"Назад" без вставания»); «Leave» in «…» stands up.
// Testids (the web's): table, table-more, table-menu, pass, resign, like, table-stand, start-game, accept-game,
// decline-game, turn, over, stickers, sticker-<id>; plus table-back, face-left, face-right, move-ring.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Client } from "@sdk/client.ts";
import type { InboxChatRow } from "@platform/chat/keys.ts";
import { storedPlace } from "../../place";
import { TABLES_RADIUS } from "./tables-logic";
import { gameOfTable } from "@sdk/new_table.ts";
import { applyFrame, frameNeedsView, openApplications, type TableView, Tables } from "@sdk/tables.ts";
import { connectTable } from "@platform/table_room.ts";
import { capital } from "../../i18n-core";
import { failedLine, label, LANG, say } from "../../i18n";
import { useLayers } from "../../shell/layers";
import { offerKey } from "../offer-line";
import { OfferRefusal } from "../offer-refusal";
import { ADS_ON, adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { GameWonScreen } from "../../nd4/screens/game-won.gen";   // sheet 174 «You won»
import { ConfirmDanger, ConfirmPlain } from "../../nd4/screens/confirm.gen";
import { RULES, RULES_EN } from "../../nd4/screens/rules.gen";
import { RULES_RU } from "./rules-ru";
import { GameSettings } from "./settings";
import { settingsScreen } from "./settings-logic";
import { StartSeat, StartSeat4, StartSeatMine, StartSeatMine4, StartSeatsGrid, TableStart160 } from "../../nd4/screens/table-start.gen";
import { GameSeatOnScreen } from "../../nd4/screens/game-seat-on.gen";
import { GameSeatScreen } from "../../nd4/screens/game-seat.gen";
import { SoloGuestScreen } from "../../nd4/screens/solo-guest.gen";
import { GameSeatFreeScreen } from "../../nd4/screens/game-seat-free.gen";
import { GameOverRowScreen } from "../../nd4/screens/game-over-row.gen";
import { GameWaitScreen } from "../../nd4/screens/game-wait.gen";
import { GameTimerScreen } from "../../nd4/screens/game-timer.gen";
import { GameStickersScreen } from "../../nd4/screens/game-stickers.gen";
import { GameStickerScreen } from "../../nd4/screens/game-sticker.gen";
import { GameOverScreen } from "../../nd4/screens/game-over.gen";
import { GameWatchScreen } from "../../nd4/screens/game-watch.gen";
import { GameTalkScreen } from "../../nd4/screens/game-talk.gen";
import { GameTalkTheirsScreen } from "../../nd4/screens/game-talk-theirs.gen";
import { GameTalkMineScreen } from "../../nd4/screens/game-talk-mine.gen";
import { GameTalkChipScreen } from "../../nd4/screens/game-talk-chip.gen";
import { GameTalkOpenScreen } from "../../nd4/screens/game-talk-open.gen";
import { TABLE_GIVEUP_ICON, TABLE_LEAVE_ICON, TABLE_PASS_ICON, TableMore87, TableTile } from "../../nd4/screens/table-more.gen";
import { ZoomFitScreen } from "../../nd4/screens/zoom-fit.gen";
import { ZoomInScreen } from "../../nd4/screens/zoom-in.gen";
import { ZoomLineScreen } from "../../nd4/screens/zoom-line.gen";
import { ZoomMapScreen } from "../../nd4/screens/zoom-map.gen";
import { NdIcon } from "../../shell/NdIcon";
import { Tour } from "../../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../../shell/tour-logic";
import { Screen } from "../../shell/Screen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { useDrawing } from "../../nd4/drawing";
import { Board, BoardUnder } from "./boards";
import { FootSlot } from "./foot-slot";
import { Solo } from "./solo";
import { soloOf, soloShown } from "./solo-logic";
import { gameIcon, gameName, variantWord } from "./table-row";
import { useMinWidth } from "../../shell/useMinWidth";
import { goneOf, passedOf, PASS_LIMIT, pausedOf, watchLine, guestAway, nearbyCount, freeSeats, MOVE_SECONDS, canApply, canNudge, conStep, facePair, firstAction, footInput, footOf, menuTiles, sureStill, overBanner, meLine, moveRing, lastMinute, STICKER_CHIPS, moveHint, seatReady, tableTitle, startLot, startCount, shouldRefetch, type StartPending, talkLines, floatLine, FLOAT_MS, gridOf, theirMove, heldWords, type Grid, floatOnOf, confirmMovesOn, zoomable, zoomFrame, ZOOM, waitLine, inviteChats, tableLink, inviteText } from "./table-logic";
import type { TalkLine } from "./table-logic";

const CONFIRM_KEY = "sosed.confirm-moves";
const FLOAT_KEY = "sosed.float-lines";   // T-050: «Show messages on the board», kept on the device like «Confirm moves»

type Answer = { status: number; body: unknown };
// the icon each sticker of the node's set is drawn with (table.html: the strip of icon chips)
const CHIP_ICON: Record<string, string> = { hi: "wave", thanks: "thanks", deal: "deal", wow: "wow", coffee: "coffee", move: "move", again: "rematch", giveup: "giveup" };
// A chip says the app's own word where the sheet has one (app.table.sticker.hi «Hi!»), else the catalogue's, capitalised.
const chipWord = (id: string): string => {
  const own = `app.table.sticker.${id}`;
  const word = say(own);
  return word === own ? capital(say(`web.sticker.${id}`), LANG) : word;
};
const refusalOf = (a: Answer): string | null => (a.status < 400 ? null : say("app.failed"));

// newdesign4 86 help-game, HELP_tours.md «Партия»: the board, the messages, the magnifier (on the boards that have it, screen 91), «⋯»
export const GAME_TOUR = "game";
export const gameTourSteps = (zoom = false): TourStep[] => {
  const steps = [1, 2, 3].map((n) => ({ target: ["table-board", "talk-open|table-lines", "table-more"][n - 1], title: say(`app.tour.game.${n}.title`), text: say(`app.tour.game.${n}.text`) }));
  if (zoom) steps.splice(2, 0, { target: "zoom-in", title: say("app.tour.game.zoom.title"), text: say("app.tour.game.zoom.text") });
  return steps;
};


export function Table({ client, tableId, onBack, onLeave, onTable, onChat }: { client: Client; tableId: string; onBack: () => void; onLeave: () => void; onTable?: (id: string) => void; onChat?: (row: InboxChatRow, draft: string) => void }) {
  const [tables] = useState(() => new Tables(client));
  const [rules, setRules] = useState<false | "short" | "full">(false);
  const [choice, setChoice] = useState<string | null>(() => {
    try { return localStorage.getItem(CONFIRM_KEY); } catch { return null; /* no storage: the width decides */ }
  });
  const confirmOn = confirmMovesOn(choice, !useMinWidth("--bp-tablet"));
  const [held, setHeld] = useState<{ m: unknown } | null>(null);
  const [tour, setTour] = useState(() => shouldAutoShow(tourSeen(GAME_TOUR), navigator.webdriver));
  const [view, setView] = useState<TableView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);   // the refusal is a link or a phone in a game word: the offer button stands under it
  // the other seats' chips only where the pane has room (at 390 four chips crush my line of the move)
  const desk = useMinWidth("--bp-desktop");
  const wideTable = useMinWidth("--bp-tablet"); // screen 265 draws a 300×250 slot from the tablet up, 320×100 on the phone
  // docs/newdesign4 kypros-tablet.html: every game screen at the tablet sits beside the archive's rail (frame: nd4-kit.css main[data-screen="table"][data-width="tablet"])
  const tablet = useDrawing() === "tablet";
  // Seated at another table (Back keeps the seat; the node: 409 already_seated with that table): the reason and the way there.
  const [elsewhere, setElsewhere] = useState<string | null>(null);
  const [, tick] = useState(0);
  const [said, setSaid] = useState("");
  const [linkSaid, setLinkSaid] = useState("");   // T-049.6: what «Share the link» said when it copied
  // The puzzle while waiting (§6.2) is open on this device; the node only hears the mark (Tables.solo).
  const [soloOpen, setSoloOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  // the foot's slot where a board portals its turn buttons (foot-slot.tsx)
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // whether a game put its turn buttons into the foot slot: then desk keeps the strip under them (wide.css:524)
  const [slotActs, setSlotActs] = useState(false);
  useEffect(() => {
    if (!slot) return;
    const look = () => setSlotActs(slot.childElementCount > 0);
    look();
    const watch = new MutationObserver(look);
    watch.observe(slot, { childList: true });
    return () => watch.disconnect();
  }, [slot]);
  // «Your turn» (B5): what my nudge got (sent / wait a minute), and a nudge to me heard in this table's room
  const [nudge, setNudge] = useState<"sent" | "wait" | null>(null);
  const [settings, setSettings] = useState(false);   // screens 163 … 255: the game's settings page, from «…»
  const [sheet, setSheet] = useState(false);   // screen 101: the stickers sheet over the board
  // The end of a round is two archive screens (SCREENS_spec.md:653): <game>-over, the banner over the pale board, then
  // <game>-summary with «what next». The archive does not say how one gets there: a tap on the banner opens it (brief).
  const [summary, setSummary] = useState(false);
  const overNow = !!view?.board?.over;
  useEffect(() => { if (!overNow) setSummary(false); }, [overNow]);
  useEffect(() => setSummary(false), [tableId]);   // another table opens on its own -over
  const [floatOn, setFloatOn] = useState(() => {
    try { return floatOnOf(localStorage.getItem(FLOAT_KEY)); } catch { return true; /* no storage: on */ }
  });   // spec 574: the eye «Show messages on the board»
  // The other side's move aloud (T-052.3): the node gives no last move, so it is read off the earlier and the new grid
  // of this table; only a new board.seq counts, so a re-render says nothing twice.
  const [heard, setHeard] = useState("");
  const seenGrid = useRef<{ id: string; seq: number; grid: Grid | null } | null>(null);
  useEffect(() => {
    if (!view?.board) return;
    const seen = seenGrid.current;
    const grid = gridOf(view.board.state);
    if (seen && seen.id === tableId && seen.seq === view.board.seq) return;
    const mv = seen && seen.id === tableId ? theirMove(seen.grid, grid, view.seat) : null;
    seenGrid.current = { id: tableId, seq: view.board.seq, grid };
    if (!mv || !grid) { setHeard(""); return; }
    const name = view.seats.find((s) => s.seat === grid.cells[mv.to]?.seat)?.name ?? "";
    setHeard(mv.from ? say("app.table.their_moved", { name, from: mv.from, to: mv.to }) : say("app.table.their_moved_to", { name, to: mv.to }));
  }, [view, tableId]);
  const [floated, setFloated] = useState<TalkLine | null>(null);
  const seenFloat = useRef<string | null>(null);
  useEffect(() => {
    if (!view) return;
    const line = floatLine(view, seenFloat.current);
    if (!line) return;
    seenFloat.current = line.id;
    setFloated(line);
    const t = setTimeout(() => setFloated(null), FLOAT_MS);
    return () => clearTimeout(t);
  }, [view]);
  const [waitGone, setWaitGone] = useState(false); // screen 96: «Wait 2 min» folds the two rows, the card stays
  const [talk, setTalk] = useState(false);     // screen 88: the talk sheet over the board (below desk, where no talk column stands)
  const [nudged, setNudged] = useState(false);   // one application at a time: a double press sent two, the second 409
  // «Pass» and «Give up» from «…» ask first on a screen of their own (table-pass-confirm, table-giveup-confirm)
  const [sure, setSure] = useState<"pass" | "resign" | null>(null);
  const { open, close } = useLayers();

  const load = useCallback(async () => {
    try {
      const answer = await tables.view(tableId);
      if (answer.status === 200) setView(answer.body); else setError(refusalOf(answer));
    } catch (e) { setError(failedLine(e)); }
  }, [tables, tableId]);

  // The room: the view once, each frame laid on it; a frame that changes who plays reads the table whole again.
  // A seat first (the web's enterTable, web/src/App.tsx:363): the node answers a table only to a live seat (SEC-4), so
  // a table opened from the feed or the list sits the person down — the node keeps a seat already held at this table
  // (200) and refuses a full or closed one, or a seat at another table (the sheet's failed line).
  const [reconnecting, setReconnecting] = useState(false);
  useEffect(() => {
    let live = true, wasLive = false, room: { stop: () => void } | null = null;
    void tables.sit(tableId).then((sat) => {
      if (!live) return;
      const other = (sat.body as { error?: { code?: string; table?: string } } | undefined)?.error;
      if (sat.status === 409 && other?.code === "already_seated" && other.table) return setElsewhere(other.table);
      if (sat.status < 200 || sat.status >= 300) return setError(refusalOf(sat));
      void load();
      room = connectTable(client, tableId, (event) => {
        // «Reconnecting…» is a room that was live and dropped; a room never opened (the stand, a refused ticket) says nothing
        if (event.kind === "reconnecting") return setReconnecting(wasLive);
        setReconnecting(false);
        if (event.kind === "connected") wasLive = true;
        if (event.kind === "connected") return void load();
        if (event.kind === "gone") return onLeave();
        if (event.kind !== "frame") return;
        if (event.frame.type === "nudge") { setNudged(true); return; }
        setView((v) => (v ? applyFrame(v, event.frame) : v));
        if (frameNeedsView(event.frame)) void load();
      });
    }).catch((e) => { if (live) setError(failedLine(e)); });
    const clock = setInterval(() => tick((n) => n + 1), 1000);
    return () => { live = false; room?.stop(); clearInterval(clock); };
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  // The puzzle follows the node's mark: back at the table with it on (a reload, a guest gone) it opens where it was; a round
  // started clears the mark on the node (startRound), and the puzzle closes with it instead of coming back after the round.
  useEffect(() => { setSoloOpen(!!view?.solo); }, [view?.solo]);
  // a move made answers the nudge both ways: the next turn starts with none
  useEffect(() => { setNudge(null); setNudged(false); }, [view?.board?.turn, view?.board?.seq]);
  // the round moved on while asking (the turn passed, it ended, the board went): the question is gone, back to the table
  useEffect(() => { if (sure && (!view || !sureStill(sure, view))) setSure(null); }, [sure, view]);

  const act = async (run: () => Promise<Answer>) => {
    setError(null);
    setOffer(false);
    try {
      const answer = await run();
      const key = offerKey(answer, ADS_ON);
      if (key) { setOffer(true); setError(say(key)); } else { const refused = refusalOf(answer); if (refused) setError(refused); }
    } catch (e) { setError(failedLine(e)); }
    await load();
  };

  const game = view ? gameOfTable(view.class, view.set) : undefined;
  const title = view ? tableTitle(game ? label(gameName(game)) : label("table.title"), view.name) : label("table.title");
  const bar = (more?: ReactNode) => (
    <header className="k-row k-bar">
      <button type="button" className="k-bar-btn" aria-label={label("common.back")} onClick={onBack} data-testid="table-back"><NdIcon name="back" /></button>
      <h1 className="k-bar-title">{game && <NdIcon name={gameIcon(game.id)} className="k-tb-bar-ico" />}<span>{title}</span></h1>
      {more}
    </header>
  );
  // screen 167: «N open within 1 km» on the «other tables» row, asked once when the game is over
  const [near, setNear] = useState<string | null>(null);
  const over = !!view && view.is_playing && !!overBanner(view);
  useEffect(() => {
    if (!over) return;
    const place = storedPlace();
    let live = true;
    client.tables({ lat: place.lat, lon: place.lon, radius: TABLES_RADIUS }).then((page) => { if (live) setNear(nearbyCount(page, tableId)); }, () => {});
    return () => { live = false; };
  }, [over, client, tableId]);
  // screen 107: a watching seat tells the node its distance once the view gives the centre — the number only
  const watching = !!view && !view.is_playing;
  const centre = view?.centre;
  useEffect(() => {
    if (!watching) return;
    const away = guestAway(storedPlace(), centre);
    if (away !== null) void tables.sit(tableId, away).catch(() => {});
  }, [watching, centre?.lat, centre?.lon, tables, tableId]);
  // T-048.5: the start window ended (pending.until passed) — ask the table again, the node sees the term on a request
  const lastDue = useRef<number | null>(null);
  const pendingNow = view?.board?.pending as StartPending;
  useEffect(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof pendingNow?.until !== "number") { lastDue.current = null; return; }
    if (shouldRefetch(pendingNow, nowSec, lastDue.current)) { lastDue.current = nowSec; void load(); }
  });
  if (!view) {
    return (
      <Screen name="table" title={title} data-nd4-game={game?.id} className="k-screen" data-width={tablet ? "tablet" : undefined}>
        <div className="k-col">
          {bar()}
          <section className="k-panel k-grow">{elsewhere ? (
            <div className="k-tb-empty" data-testid="seated-elsewhere">
              <p>{say("app.table.elsewhere")}</p>
              {onTable && <button type="button" className="k-cta" onClick={() => onTable(elsewhere)} data-testid="to-my-table">{say("app.table.to_mine")}</button>}
            </div>
          ) : error ? <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p> : <p className="k-sub" aria-busy="true">…</p>}</section>
          {tablet ? <RailTablet active="tables" /> : <Rail active="tables" />}
        </div>
      </Screen>
    );
  }

  const board = view.board;
  const { left, right, rest } = facePair(view);
  const mine = meLine(view);
  const ring = moveRing(view);
  const last = lastMinute(view);
  const first = firstAction(view);
  const started = !!board && !board.over && board.turn !== null;
  const con = conStep(board?.state, view.seat, view.is_playing && started && board!.turn === view.seat);
  const pending = board?.pending as (NonNullable<StartPending> & { id: string }) | null | undefined;
  const answered = seatReady(pending, view.seat) === "ready";
  const proposed = view.is_playing && !!pending && !answered;
  // Playing alone (§6.2): on one's own table with nobody else playing; a neighbour's application folds it into a strip.
  const soloKind = soloOf(game?.id);
  const soloHere = !!soloKind && soloShown(view);
  const asks = openApplications(view).length > 0;
  const ask = openApplications(view)[0];
  // screen 107: the node gives a guest's distance rounded up to 100 m beside a player alone
  const guest = ask ? { seat: ask.seat, away: view.seats.find((s) => s.seat === ask.seat)?.away } : null;
  // opened at once; a refused mark (409 game_running, not_playing) takes it back, so the device never plays unmarked
  const setSolo = (on: boolean) => { setSoloOpen(on); void act(async () => { const a = await tables.solo(tableId, on); if (refusalOf(a)) setSoloOpen(!on); return a; }); };
  const canMove = view.is_playing && started && board!.turn === view.seat;
  const send = (m: unknown) => void act(() => tables.move(tableId, board!.seq, m));
  // screens 90/91: with «Confirm moves» on, a move waits under the board for «Confirm move» or «Undo»
  const onMove = canMove ? (m: unknown) => (confirmOn ? setHeld({ m }) : send(m)) : undefined;
  const flipFloat = () => { const on = !floatOn; setFloatOn(on); try { localStorage.setItem(FLOAT_KEY, on ? "on" : "off"); } catch { /* the choice lives this visit */ } };
  const flipConfirm = () => { const on = !confirmOn; setChoice(on ? "on" : "off"); if (!on) setHeld(null); try { localStorage.setItem(CONFIRM_KEY, on ? "on" : "off"); } catch { /* the choice lives this visit */ } };
  const poke = async () => {
    try {
      const sent = await tables.nudge(tableId);
      setNudge(sent.status === 204 ? "sent" : sent.status === 429 ? "wait" : null);
      if (sent.status !== 204 && sent.status !== 429) setError(refusalOf(sent));
    } catch (e) { setError(failedLine(e)); }
  };
  const line = mine.state === "your-move" ? say("app.table.your_move")
    : mine.state === "their-move" ? say("app.table.their_move", { name: mine.name ?? "" })
    : mine.state === "over" ? say("table.over") : mine.state === "not-started" ? say("table.notStarted") : say("app.table.watching");

  const banner = overBanner(view);
  const foot = footOf({ proposed, first, con: !!con.offer, apply: canApply(view) === "apply" });
  const gone = goneOf(board, view.seat);
  const paused = pausedOf(board);
  const passed = passedOf(board);
  const stand = () => void act(async () => { const a = await tables.stand(tableId); if (a.status < 400) onLeave(); return a; });
  // docs/newdesign4 screen 87 `table-more` (nd4/screens/table-more.gen.tsx): the title, «Pass» and «Give up» wide, the rest
  // under them, «Leave» tinted; the archive's «Confirm moves», «Pause», «New game» wait for the node (BRIEF_REWORK 11.11)
  const tile = (testid: string, icon: ReactNode, word: string, run: () => void, danger = false) => (
    <TableTile key={testid} testid={testid} icon={icon} label={capital(word, LANG)} danger={danger} onPick={() => { close(); run(); }} />
  );
  const menu = () => {
    const tiles = menuTiles({ canPass: first !== "start" && !!onMove, canResign: view.is_playing && started, canNudge: canNudge(view) && !nudge, canSticker: view.is_playing, canPause: view.is_playing && started && !paused && !pending, canNewGame: view.is_playing && !pending }).map((t) =>
      t === "pass" ? tile("pass", TABLE_PASS_ICON, say("table.pass"), () => setSure("pass"))
      : t === "resign" ? tile("resign", TABLE_GIVEUP_ICON, say("table.resign"), () => setSure("resign"))
      : t === "pause" ? tile("menu-pause", <NdIcon name="hourglass" />, say("app.table.pause"), () => void act(() => tables.propose(tableId, "pause")))
      : t === "newgame" ? tile("menu-newgame", <NdIcon name="rematch" />, say("app.table.new_game"), () => void act(() => tables.propose(tableId, "rematch")))
      : t === "nudge" ? tile("menu-nudge", <NdIcon name="clock" />, say("app.table.nudge"), () => void poke())
      : t === "stickers" ? tile("menu-stickers", <NdIcon name="sticker" />, say("web.sticker.title"), () => setSheet(true))
      : t === "like" ? tile("like", <NdIcon name="imin-off" />, say("table.like"), () => void act(() => tables.like(tableId)))
      : tile("table-stand", TABLE_LEAVE_ICON, say("table.stand"), stand, true));
    tiles.push(tile("menu-confirm", <NdIcon name="check" />, say(confirmOn ? "app.table.confirm_off" : "app.table.confirm_on"), flipConfirm));
    tiles.push(tile("menu-float", <NdIcon name="eye" />, say(floatOn ? "app.table.float_hide" : "app.table.float_show"), flipFloat));
    if (game && settingsScreen(game.id)) tiles.push(tile("menu-settings", <NdIcon name="filter" />, say("app.settings.title"), () => setSettings(true)));
    const wide = tiles.filter((x) => x.key === "pass" || x.key === "resign");
    open("table-more", <TableMore87 title={title} wide={wide.length ? wide : null} rest={tiles.filter((x) => !wide.includes(x))} />);
  };

  // T-049.6 «Invite» (screen 172's foot): the sheet of my open talks (a pick opens that talk with the invitation in its field,
  // the person sends it) and «Share the link» (the system menu, else a copy)
  const shareLink = async () => {
    const url = tableLink(location.origin, tableId);
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch { /* the person closed the sheet */ }
      close();
      return;
    }
    try { await navigator.clipboard.writeText(url); setLinkSaid(say("app.table.link_copied")); } catch { setLinkSaid(url); }
    close();
  };
  const invite = async () => {
    let chats: InboxChatRow[] = [];
    try { chats = inviteChats(await client.inbox()); } catch { /* no list: the link can still be shared */ }
    open("table-invite", (
      <div data-testid="invite-sheet">
        <span className="k-sub">{say("app.table.invite_title")}</span>
        <div className="k-col">
          {chats.length === 0 && <p className="k-sub" data-testid="invite-none">{say("app.table.invite_none")}</p>}
          {chats.map((c) => (
            <button key={c.id} type="button" className="k-cta" data-outline="" data-testid={`invite-chat-${c.id}`}
              onClick={() => { close(); onChat?.(c, inviteText(say, title, tableLink(location.origin, tableId))); }}><NdIcon name="talks" /><span>{c.name}</span></button>
          ))}
          <button type="button" className="k-cta" onClick={() => void shareLink()} data-testid="invite-share"><NdIcon name="send" /><span>{say("app.table.invite_share")}</span></button>
        </div>
      </div>
    ));
  };

  if (sure && sureStill(sure, view)) {
    // the view of this render: the seq the pass names is the board's now, not the one when «…» opened
    const go = sure === "pass" ? () => tables.pass(tableId, board!.seq) : () => tables.resign(tableId);
    return <SureMove what={sure} onCancel={() => setSure(null)} onSure={() => { setSure(null); void act(go); }} />;
  }

  // the sticker strip (table.html), one element for every foot that shows it
  const stickers = (
    <div className="k-ch-quick" role="group" aria-label={say("web.sticker.title")} data-testid="stickers">
      {STICKER_CHIPS.map((id) => (
        <button key={id} type="button" className="k-ch-chip" aria-label={chipWord(id)} onClick={() => void act(() => tables.say(tableId, { kind: "sticker", sticker: id }))} data-testid={`sticker-${id}`}>
          <NdIcon name={CHIP_ICON[id] ?? "good"} />
        </button>
      ))}
    </div>
  );

  // screen 101 `game-stickers`: the archive's sheet over the board, a sticker sends and closes it
  const sheetEl = sheet && (
    <GameStickersScreen title={say("web.sticker.title")} items={STICKER_CHIPS.map((id) => (
      <GameStickerScreen key={id} id={id} label={chipWord(id)} icon={<NdIcon name={CHIP_ICON[id] ?? "good"} />}
        onPick={() => { setSheet(false); void act(() => tables.say(tableId, { kind: "sticker", sticker: id })); }} />
    ))} />
  );
  // the input row of the foot and of the talk sheet: one form, one draft
  const sayLine = (e: { preventDefault: () => void }) => { e.preventDefault(); const text = said.trim(); if (text) void act(() => tables.say(tableId, { kind: "line", text })).then(() => setSaid("")); };
  // screen 88 `game-chat` (nd4/screens/game-talk*.gen.tsx): «Talk with …» over the board — the lines as bubbles, five quick
  // stickers, the reactions button (the stickers sheet, screen 101) and the message field; «back to the game» closes it.
  // At desk the talk is the right column (desktop-1440 table.svg), so the sheet and its button stand only below it.
  const others = view.seats.filter((x) => x.role === "playing" && x.seat !== view.seat).map((x) => x.name).join(", ");
  const talkEl = talk && !desk && (
    <GameTalkScreen title={others ? say("app.table.talk_with", { name: others }) : say("table.say")}
      hint={<button type="button" className="k-link" onClick={() => setTalk(false)} data-testid="talk-close">{say("app.table.talk_back")}</button>}
      lines={talkLines(view).map((l) => l.mine
        ? <GameTalkMineScreen key={l.id} text={l.sticker ? chipWord(l.sticker) : l.text ?? ""} />
        : <GameTalkTheirsScreen key={l.id} name={l.name} text={l.sticker ? chipWord(l.sticker) : l.text ?? ""} />)}
      chips={STICKER_CHIPS.slice(0, 5).map((id) => (
        <GameTalkChipScreen key={id} id={id} label={chipWord(id)} icon={<NdIcon name={CHIP_ICON[id] ?? "good"} />}
          onPick={() => void act(() => tables.say(tableId, { kind: "sticker", sticker: id }))} />
      ))}
      reactions={say("web.sticker.title")} onReactions={() => { setTalk(false); setSheet(true); }}
      send={say("app.chat.send")} sendOff={!said.trim()} onSend={() => sayLine({ preventDefault: () => {} })}
      field={<input className="k-tb-talk-input" value={said} maxLength={128} onChange={(e) => setSaid(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") sayLine(e); }} placeholder={say("app.table.message")} aria-label={say("web.table.line")} data-testid="talk-input" />} />
  );
  const head = bar(<><button type="button" className="k-bar-btn" aria-label={say("app.help.label")} onClick={() => setTour(true)} data-testid="table-help">?</button><button type="button" className="k-bar-btn" aria-label={say("web.chat.more")} aria-haspopup="dialog" onClick={menu} data-testid="table-more"><NdIcon name="more" /></button></>);
  // docs/newdesign4 screen 160 `dots-start` (nd4/screens/table-start.gen.tsx): before the first move a player sees the seats,
  // the game, the time of a move, «Rules» and «Ready» (a proposal to start, as «Start» was); the node has no per-seat «ready»
  // before a proposal, no lot for the first move and no countdown (BACKEND_GAPS 160), so those lines stay hidden.
  // docs/newdesign4 screens 161…254 (nd4/screens/rules.gen.tsx): «Rules» opens the game's short rules, their link the full
  // ones; «back» steps full → short → the table. Words: the archive's English, the Russian beside them (rules-ru.ts).
  const ruleSet = game ? RULES[game.id] : undefined;
  if (rules && ruleSet && game) {
    const words = (LANG === "ru" ? RULES_RU : RULES_EN)[`${game.id}.${rules}`] ?? RULES_EN[`${game.id}.${rules}`]!;
    const Short = ruleSet.short, Full = ruleSet.full;
    return (
      <Screen name="table-rules" title={words[0]} className="k-screen" data-testid="table-rules" data-nd4-game={game.id}>
        <div className="k-col">
          <header className="k-row k-bar">
            <button type="button" className="k-bar-btn" aria-label={label("common.back")} onClick={() => setRules(rules === "full" ? "short" : false)} data-testid="rules-back"><NdIcon name="back" /></button>
            <h1 className="k-bar-title"><span>{words[0]}</span></h1>
          </header>
          {rules === "short" ? <Short t={words} onFull={() => setRules("full")} /> : <Full t={words} />}
          {rules === "full" && <AdBoxScreen ad={adFor("rules")} />}
        </div>
      </Screen>
    );
  }
  // docs/newdesign4 screens 163 … 255 (nd4/screens/<game>-settings.gen.tsx): «Settings» in «…» opens the game's settings page
  if (settings && game && settingsScreen(game.id)) {
    const words = say("app.settings.title");
    return (
      <Screen name="table-settings" title={words} className="k-screen" data-testid="table-settings" data-nd4-game={game.id}>
        <div className="k-col">
          <header className="k-row k-bar">
            <button type="button" className="k-bar-btn" aria-label={label("common.back")} onClick={() => setSettings(false)} data-testid="settings-back"><NdIcon name="back" /></button>
            <h1 className="k-bar-title"><span>{title} · {words}</span></h1>
          </header>
          <GameSettings screen={settingsScreen(game.id)!} variant={label(variantWord(game.id, view.set))} confirmOn={confirmOn} onConfirm={flipConfirm} floatOn={floatOn} onFloat={flipFloat} />
        </div>
      </Screen>
    );
  }
  const before = view.is_playing && !soloHere && !board?.over && !started && (!pending || answered);
  if (before) {
    const playing = view.seats.filter((s) => s.role === "playing").sort((a, b) => a.seat - b.seat);
    // screen 172 `checkers-wait`: alone at my table nobody can start — the head says «Waiting for a neighbour», the other seat
    // is the light «free seat» chip, «Ready» is off (the head «All seats taken» was false with one player)
    const alone = playing.length < 2;
    // screens 188/256: the free seats of a table for 3-6, dimmed in the grid, and «Waiting for N more players»
    const free = freeSeats(view);
    const stateOf = (seat: number) => { const r = seatReady(pending, seat); return r === "ready" ? say("app.start.ready") : r === "getting" ? say("app.start.getting") : ""; };
    const lot = startLot(pending, view.seat, (seat) => playing.find((s) => s.seat === seat)?.name, say);
    const count = startCount(pending, Date.now() / 1000, say);
    // data-nd4-step: the archive step this is for the shot's name — <game>-wait alone, <game>-start with the seats taken
    return (
      <Screen name="table" title={title} data-nd4-game={game?.id} data-nd4-step={alone ? "wait" : "start"} className="k-screen" data-testid="table" data-id={tableId} data-width={tablet ? "tablet" : undefined}>
        <div className="k-col">
          {head}
          {tour && <Tour steps={gameTourSteps(!!view && zoomable(view.class, view.set))} onClose={() => { markTourSeen(GAME_TOUR); setTour(false); }} />}
          {/* screen 107 on the start screen too: a guest who asks to play is seen here, «Play» starts the round with them
              (crowd 17.11: every non-solo host waited alone, the application never shown) */}
          {guest && (
            <SoloGuestScreen icon={<NdIcon name="me" />} title={say("app.solo.guest")} line={guest.away ? say("app.solo.guest_away", { m: guest.away }) : say("app.solo.guest_hidden")}
              no={<button type="button" className="btn k-btn" style={{ flex: 1 }} onClick={() => void act(() => tables.refuse(tableId, guest.seat, say("web.table.decline")))} data-testid="guest-refuse">{say("app.solo.guest_no")}</button>}
              yes={<button type="button" className="k-cta" style={{ flex: 1.3 }} onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="guest-start"><NdIcon name="rematch" /><span>{say("app.solo.guest_yes")}</span></button>} />
          )}
          <TableStart160 head={free > 0 && (view.seat_count ?? 2) > 2 ? say("app.table.wait_more", { n: free }) : say(alone ? "app.table.wait_title" : "app.start.head")}
            seats={(view.seat_count ?? playing.length) > 2
              // screens 184 durak, 252 poker: three or four players sit two by two, the names a step smaller
              ? <StartSeatsGrid>{playing.map((s) => s.seat === view.seat ? <StartSeatMine4 key={s.seat} name={say("app.start.you")} state={stateOf(s.seat)} /> : <StartSeat4 key={s.seat} name={s.name} state={stateOf(s.seat)} />)
                .concat(Array.from({ length: free }, (_, i) => <GameSeatFreeScreen key={`free-${i}`} icon={<NdIcon name="me" />} label={say("app.table.free_seat")} />))}</StartSeatsGrid>
              : playing.map((s) => s.seat === view.seat ? <StartSeatMine key={s.seat} name={say("app.start.you")} state={stateOf(s.seat)} /> : <StartSeat key={s.seat} name={s.name} state={stateOf(s.seat)} />).concat(alone ? [<GameSeatFreeScreen key="free" icon={<NdIcon name="me" />} label={say("app.table.free_seat")} />] : [])}
            hasFirst={lot.has} firstA={lot.a} firstB={lot.b} gameLine={game ? label(gameName(game)) : title} timeLine={say("app.table.minutes", { n: MOVE_SECONDS / 60 })}
            rulesText={say("app.start.rules")} onRules={() => setRules("short")} hasCount={count.has} countText={count.text}
            leaveText={say("table.stand")} onLeave={stand} readyText={say("app.start.go")} readyOff={(alone && !asks) || (!!pending && !proposed)}
            // the other proposed: «Ready» is my yes to it (crowd 16.11: the start screen had no «Accept», every second player stuck)
            onReady={() => void act(() => proposed ? tables.answer(tableId, pending!.id, "accept") : tables.propose(tableId, "rematch"))} />
          {error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
          {error && offer && <OfferRefusal ads={ADS_ON} />}
          {tablet && <RailTablet active="tables" />}
        </div>
      </Screen>
    );
  }

  return (
    <Screen name="table" title={title} data-nd4-game={game?.id} data-nd4-step={board?.over ? (summary ? "summary" : "over") : board && board.turn === view.seat ? "turn" : undefined} className="k-screen" data-testid="table" data-id={tableId} data-width={tablet ? "tablet" : undefined}>
      <FootSlot.Provider value={slot}>
      <div className="k-col">
        {head}
        {tour && <Tour steps={gameTourSteps(!!view && zoomable(view.class, view.set))} onClose={() => { markTourSeen(GAME_TOUR); setTour(false); }} />}
        {soloHere && guest && (
          // table-solo-guest: the neighbour who asks, in place of the players — «×» refuses, the wide pill starts a round with them
          // screen 107 (archive markup): «A neighbour wants to play», «Not now» refuses, «Play» starts a round with them;
          // owner 12.11 «Как в архиве»: no name on the card — «you'll see the name after you accept»
          <SoloGuestScreen icon={<NdIcon name="me" />} title={say("app.solo.guest")} line={guest.away ? say("app.solo.guest_away", { m: guest.away }) : say("app.solo.guest_hidden")}
            no={<button type="button" className="btn k-btn" style={{ flex: 1 }} onClick={() => void act(() => tables.refuse(tableId, guest.seat, say("web.table.decline")))} data-testid="guest-refuse">{say("app.solo.guest_no")}</button>}
            yes={<button type="button" className="k-cta" style={{ flex: 1.3 }} onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="guest-start"><NdIcon name="rematch" /><span>{say("app.solo.guest_yes")}</span></button>} />
        )}
        {/* table-solo: while the puzzle is open the players step aside; the right pane is the hint over the puzzle's foot */}
        {/* sheet ed-games-a11y-390: «Nikos moved: f6 → e5. Your move.» at the top, read aloud */}
        <div className="k-sub" aria-live="polite" data-testid="their-move">{heard}</div>
        {!(soloHere && (guest || soloOpen)) && <section className="k-panel k-pad8 k-gp-players">
          <div className="k-row">
            {/* table.html: my face carries the line of the move under the name and the ring of its minutes; no strip of its own */}
            {/* screen 89: the chip of the seat on the move is the accent one (game-seat-on), the other light (game-seat) */}
            {/* archive 223 (phone, tablet, laptop): my chip says «You», as the start seats do (app.start.you) */}
            {left && (() => { const Chip = board?.turn === left.seat && !board?.over ? GameSeatOnScreen : GameSeatScreen;
              return <Chip testid="face-left" name={left.seat === view.seat ? say("app.start.you") : left.name || "?"} line={<span className="k-tb-me" data-testid={board?.over ? "over" : "turn"}>{line}
                  {nudged && board?.turn === view.seat && !board?.over && <span className="tg-nudged" role="status" data-testid="nudged"> · {say("app.table.nudged")}</span>}
                </span>}
                extra={ring && (
                <span className="k-ring k-tb-ring" style={{ "--k-ring": ring.share } as CSSProperties} role="img" aria-label={say("app.table.minutes", { n: ring.minutes })} data-testid="move-ring">
                  <span aria-hidden="true">{ring.minutes}</span>
                </span>
              )} />; })()}
            {right && (() => { const Chip = board?.turn === right.seat && !board?.over ? GameSeatOnScreen : GameSeatScreen;
              return <Chip testid="face-right" name={right.name} line={canNudge(view) ? (nudge
                  ? <span className="tg-nudge-said" role="status" data-testid="nudge-said">{say(nudge === "sent" ? "app.table.nudge_sent" : "app.table.nudge_wait")}</span>
                  : <button type="button" className="tg-nudge" onClick={() => void poke()} data-testid="nudge">{say("app.table.nudge")}</button>)
                  // screens 165/239/223/231/197: on my move the other chip carries the rule of the move (table-logic moveHint;
                  // 173 «you must take» and 181 «check» from the node's grid flags)
                  : (() => { const h = board?.turn === view.seat && !board?.over && game ? moveHint(game.id, board.state, view.seat) : null;
                    return h && <span data-testid="move-hint">{say(h.key, h.args)}</span>; })()} />; })()}
            {/* screen 172 `checkers-wait`: my own table before a neighbour sits — the other chip is the light «free seat» */}
            {!right && view.is_playing && <GameSeatFreeScreen icon={<NdIcon name="me" />} label={say("app.table.free_seat")} />}
            {/* durak-turn, poker-bet: a chip per other playing seat after the pair */}
            {desk && rest.map((s) => <div className="k-gp-chip" key={s.seat} data-testid={`face-${s.seat}`} aria-label={s.name}><span className="k-gp-ava" aria-hidden="true"><NdIcon name="me" /></span><span className="k-stack"><b>{s.name}</b></span></div>)}
          </div>
        </section>}
        {/* screen 172: under the players «Waiting for a neighbour» and «seen within 1 km · open 1 h 40 min» (waitLine: the node's area_radius and open_until) */}
        {!right && view.is_playing && !(soloHere && (soloOpen || guest)) && <GameWaitScreen icon={<NdIcon name="hourglass" />} title={say("app.table.wait_title")} line={waitLine(view, Date.now() / 1000, say)} />}
        {!right && view.is_playing && !(soloHere && (soloOpen || guest)) && !wideTable && <AdBoxScreen ad={adFor("while-you-wait")} />}
        {!right && view.is_playing && !(soloHere && (soloOpen || guest)) && wideTable && <AdBoxScreen ad={adFor("while-you-wait-wide")} />}
        {/* screen 100 `game-timer`: the move's last minute under the players */}
        {last && !(soloHere && (soloOpen || guest)) && <GameTimerScreen time={last.time} left={last.left} total={say("app.table.of_minute")} />}
        {/* desktop-1920 *-turn sheets: the round's status under the players — clock, the line of the move, its ring (the phone's sheet has none: kit hides it) */}
        {!(soloHere && (soloOpen || guest)) && <section className="k-panel k-pad8 k-tb-status" data-testid="round-status">
          <div className="k-row"><NdIcon name="clock" /><span className="k-grow">{line}</span>
            {ring && <span className="k-ring k-tb-ring" style={{ "--k-ring": ring.share } as CSSProperties} aria-hidden="true" data-testid="status-ring"><span>{ring.minutes}</span></span>}
          </div>
        </section>}
        {/* sheet 174 `<game>-over`: the result card stands on its own between the seats and the board panel */}
        {banner && <button type="button" onClick={() => setSummary(true)} disabled={summary || !view.is_playing} aria-label={say("app.table.over_open")} data-testid="over-open" style={{ all: "unset", display: "block", cursor: summary ? "default" : "pointer" }}>{banner.title.key === "app.table.won_you" && game
            ? <GameWonScreen testid="over-banner" title={say(banner.title.key, { name: "" })} line={label(gameName(game))} score={<span className="k-tb-won-score" aria-label={banner.chips.map((c) => c.n).join(" : ")}>{banner.chips.map((c) => <span key={c.seat}>{c.n}</span>)}</span>} />
            : <GameOverScreen testid="over-banner" icon={<NdIcon name="flag" />} title={say(banner.title.key, { name: banner.title.name ?? "" })} line={banner.names}
            score={<span className="k-tb-won-score" aria-label={banner.chips.map((c) => c.n).join(" : ")}>{banner.chips.map((c) => <span key={c.seat}>{c.n}</span>)}</span>} />}</button>}
        <section className="k-panel k-pad8 k-grow k-gp-board k-tb-board" style={{ position: "relative" }} data-testid="table-board">
          {sheetEl}
          {talkEl}
          {!desk && !soloHere && !talk && !sheet && floatOn && floated && (
            <div aria-live="polite" className="chatfloat k-tb-float" key={floated.id} data-testid="talk-float"><div><b>{floated.name}</b> {floated.sticker ? chipWord(floated.sticker) : floated.text ?? ""}</div></div>)}
          {!desk && !soloHere && !talk && !sheet && <span className="k-tb-talk-open"><GameTalkOpenScreen label={say("app.table.talk_open")} icon={<NdIcon name="talks" />} onOpen={() => setTalk(true)} />
            <button type="button" className="k-tb-float-eye" aria-label={say("app.table.float_show")} aria-pressed={floatOn} onClick={flipFloat} data-testid="talk-float-eye"><NdIcon name="eye" /></button></span>}
          {/* docs/newdesign4 screens 94/95 `game-lost`/`game-draw` (nd4/screens/game-over.gen.tsx): the archive's result card; the
              bold line is the node's winner («You won / Nikos won / A draw»), the soft line the players, their score beside */}
          {/* docs/newdesign4 screen 102 `game-watch` (nd4/screens/game-watch.gen.tsx): a watcher sees the eye pill over the board */}
          {!view.is_playing && !soloHere && <GameWatchScreen line={watchLine(view.watching, say)} />}
          {!view.is_playing && !soloHere && <AdBoxScreen ad={adFor("watching")} />}
          {/* screen 99 `game-reconnect`: the room dropped and retries (table_room.ts «reconnecting»); gone once it is back */}
          {/* screen 96 `game-left`: the other player stood up; the node waits two minutes, then this seat wins */}
          {/* screen 98 `game-paused`: the pause all agreed to; any player resumes, else the node does after 30 min */}
          {paused && <GameOverScreen testid="paused" icon={<NdIcon name="hourglass" />} title={say("app.table.paused")} line={say("app.table.paused_line")} />}
          {paused && view.is_playing && <GameOverRowScreen id="resume" icon={<NdIcon name="rematch" />} title={say("app.table.resume")} line={say("app.table.resume_line")} chev={<NdIcon name="chev" />} onPick={() => void act(() => tables.propose(tableId, "resume"))} />}
          {/* screen 97 `game-timeout`: the last move was a pass, counted in a row of PASS_LIMIT */}
          {passed && !paused && <GameOverScreen testid="passed" icon={<NdIcon name="clock" />} title={say(passed.seat === view.seat ? "app.table.passed_you" : "app.table.passed_by", { name: view.seats.find((x) => x.seat === passed.seat)?.name ?? "" })} line={say("app.table.passed_line", { n: passed.n, of: PASS_LIMIT })} />}
          {gone && <GameOverScreen testid="gone" icon={<NdIcon name="hourglass" />} title={say("app.table.gone")} line={say("app.table.gone_line")} />}
          {gone && !waitGone && <GameOverRowScreen id="gone-leave" icon={<NdIcon name="back" />} title={say("app.table.gone_leave")} line={say("app.table.gone_leave_line")} chev={<NdIcon name="chev" />} onPick={stand} />}
          {gone && !waitGone && <GameOverRowScreen id="gone-wait" icon={<NdIcon name="clock" />} title={say("app.table.gone_wait")} line={say("app.table.gone_wait_line")} chev={<NdIcon name="chev" />} onPick={() => setWaitGone(true)} />}
          {reconnecting && <GameOverScreen testid="reconnecting" icon={<NdIcon name="wifi-off" />} title={say("app.table.reconnecting")} line={say("app.table.reconnecting_line")} />}
          
          {/* docs/newdesign4 screen 167 `dots-summary` (nd4/screens/game-over-row.gen.tsx): under my result three rows —
              rematch at the same table, keep talking, other tables (the list; «N open within 1 km» is in the brief) */}
          {banner && summary && view.is_playing && <GameOverRowScreen id="rematch" icon={<NdIcon name="rematch" />} title={say("app.table.over_rematch")} line={say("app.table.over_rematch_line")} chev={<NdIcon name="chev" />} onPick={() => void act(() => tables.propose(tableId, "rematch"))} />}
          {banner && summary && view.is_playing && !desk && <GameOverRowScreen id="talk" icon={<NdIcon name="talks" />} title={say("app.table.over_talk")} line={say("app.table.over_talk_line")} chev={<NdIcon name="chev" />} onPick={() => setTalk(true)} />}
          {banner && summary && view.is_playing && <GameOverRowScreen id="tables" icon={<NdIcon name="tables" />} title={say("app.table.over_tables")} line={near ? say("app.table.over_tables_near", { n: near }) : say("app.table.over_tables_line")} chev={<NdIcon name="chev" />} onPick={onBack} />}
          {/* screens 266/280: the slot under the summary; a lost game has its own, thinner one */}
          {banner && summary && view.is_playing && banner.title.key !== "app.table.won_by" && <AdBoxScreen ad={adFor("after-game")} />}
          {banner && view.is_playing && banner.title.key === "app.table.won_by" && <AdBoxScreen ad={adFor("game-lost")} />}
          {soloHere && soloOpen && !asks && <Solo tableId={tableId} kind={soloKind!} seated={view.playing} onClose={() => setSolo(false)} />}
          {/* table-solo-guest: the puzzle stays under the guest's card, pale and out of reach until the guest is answered */}
          {soloHere && soloOpen && asks && <div className="k-tb-dim" inert data-testid="solo-dim"><FootSlot.Provider value={null}><Solo tableId={tableId} kind={soloKind!} seated={view.playing} onClose={() => setSolo(false)} /></FootSlot.Provider></div>}
          {soloHere && !soloOpen && (
            // table-wait: the hourglass card in the board's place; the puzzle is a small link under the words
            <div className="k-tb-empty" data-testid="solo-wait">
              <span className="k-tb-hero"><NdIcon name="hourglass" /></span>
              <h2>{say("table.notStarted")}</h2>
              <button type="button" className="k-btn solo-open" onClick={() => setSolo(true)} data-testid="solo-open">{say(view.solo ? "app.solo.back" : "app.solo.open")}</button>
            </div>
          )}
          {/* table-wait / table-solo: an empty own table draws no board, the card or the puzzle stands in its place */}
          {!soloHere && <div className="tg-panel" data-class={view.class} data-set={view.set}>
            {zoomable(view.class, view.set) ? <Zoomed><Board klass={view.class} set={view.set} state={board?.state} seat={view.seat} seats={view.seats.filter((s) => s.role === "playing").map((s) => s.seat).sort((a, b) => a - b)} onMove={onMove} /></Zoomed> : <Board klass={view.class} set={view.set} state={board?.state} seat={view.seat} seats={view.seats.filter((s) => s.role === "playing").map((s) => s.seat).sort((a, b) => a - b)} onMove={onMove} />}
          </div>}
          {con.waiting && <p className="k-sub tg-con-wait" data-testid="con-waiting">{say("app.table.con_waiting")}</p>}
          {canApply(view) === "applied" && <p className="k-sub tg-con-wait" data-testid="applied">{say("app.table.applied")}</p>}
          {error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
          {error && offer && <OfferRefusal ads={ADS_ON} />}
        </section>
        {/* desktop-1440 table.svg: the talk at the table in the right column, as a talk's bubbles (the phone's sheet has none: kit hides it) */}
        {/* table-solo-guest: under the guest card the same hint, with the hourglass; no foot */}
        {soloHere && (soloOpen || guest) ? (
          <section className="k-panel k-tb-talk k-tb-empty" data-testid="solo-pane">
            <span className="k-tb-hero"><NdIcon name={guest ? "hourglass" : "tables"} /></span>
            <h2>{say("app.solo.waiting")}</h2>
          </section>
        ) : <section className="k-panel k-pad8 k-tb-talk" aria-label={label("table.say")}>
          <ol className="k-ch-list" data-testid="table-lines" aria-live="polite">
            {talkLines(view).map((l) => (
              <li key={l.id} className={`k-ch-row ${l.mine ? "k-ch-mine" : "k-ch-theirs"}`} aria-label={l.name}>
                <p className={l.sticker ? "k-ch-bubble k-ch-sticker" : "k-ch-bubble"}>{l.sticker ? chipWord(l.sticker) : l.text}</p>
              </li>
            ))}
          </ol>
        </section>}
        {/* what a game keeps under its board (the fleet strip, the poker bet, the durak row) is its own panel between the board and
            the foot, as battleship-place draws it — not inside the board's panel */}
        {held && canMove && (
          <section className="k-panel k-pad8 tg-held" data-testid="move-held">
            {(() => { const what = heldWords(held.m, gridOf(board?.state), say("app.table.move_held_takes"));
              return <span className="k-sub">{what ? say("app.table.move_held_what", { what }) : say("app.table.move_held")}</span>; })()}
            <button type="button" className="k-btn" onClick={() => setHeld(null)} data-testid="move-undo">{say("app.table.move_undo")}</button>
            <button type="button" className="k-cta" onClick={() => { const m = held.m; setHeld(null); send(m); }} data-testid="move-confirm">{say("app.table.move_confirm")}</button>
          </section>
        )}
        <BoardUnder klass={view.class} set={view.set} state={board?.state} seat={view.seat} onMove={onMove} />
        {/* The foot by the table's state (owner 27.10.2026, «Прототип + ввод»): *-wait «Stand · Start», *-over «Stand · Another
            round», a proposal «Decline · Accept», the con «… · the round is mine / agree», else the sticker strip (table.html);
            the players' input row (owner 14.10.2026: «вернуть текст игрокам») stays above it whenever the person plays. */}
        {!(soloHere && guest) && <section className="k-panel k-pad8 k-tb-foot" data-foot={soloHere && soloOpen && !guest ? "solo" : foot}>
          {/* the game's own turn buttons (roll, take, bets, ends) land here; the stickers step aside while it has any */}
          <div className="k-tb-acts" ref={setSlot} data-testid="foot-game" />
          {/* T-049.6: my table waits for a neighbour (the same condition as screen 172's waiting row): «Invite» beside the foot's own buttons */}
          {!right && view.is_playing && !(soloHere && (soloOpen || guest)) && (
            <div className="k-row"><button type="button" className="k-cta" data-outline="" onClick={() => void invite()} data-testid="table-invite"><NdIcon name="plus" /><span>{say("app.table.invite")}</span></button>{linkSaid && <span role="status" className="k-sub" data-testid="invite-said">{linkSaid}</span>}</div>
          )}
          {soloHere && soloOpen && !guest ? null : foot === "ask" ? (
            <div className="k-row">
              <button type="button" className="k-cta" data-outline="" onClick={() => void act(() => tables.answer(tableId, pending!.id, "decline"))} data-testid="decline-game">{say("web.table.decline")}</button>
              <button type="button" className="k-cta" onClick={() => void act(() => tables.answer(tableId, pending!.id, "accept"))} data-testid="accept-game"><NdIcon name="check" /><span>{say("web.table.accept")}</span></button>
            </div>
          ) : foot === "start" ? (
            <div className="k-row">
              <button type="button" className="k-tk-round" aria-label={say("table.stand")} onClick={stand} data-testid="foot-stand"><NdIcon name="door" /></button>
              <button type="button" className="k-cta" onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="start-game">
                <NdIcon name="rematch" /><span>{say(!board || board.over ? "web.game.rematch" : "web.table.start")}</span>
              </button>
            </div>
          ) : foot === "con" ? (
            // The con by agreement (checkers, chess, backgammon: the rules are the people's): «the round is mine», or agree to theirs;
            // at desk the strip stands under it (8-games *-turn), on phones kit.css hides it.
            <><div className="k-row">
              <button type="button" className="k-tk-round" aria-label={say("web.chat.more")} aria-haspopup="dialog" onClick={menu} data-testid="foot-more"><NdIcon name="more" /></button>
              <button type="button" className="k-cta" data-outline={con.offer === "claim" ? "" : undefined} onClick={() => void act(() => tables.move(tableId, board!.seq, { con: con.offer === "claim" ? "won" : "agree" }))} data-testid={`con-${con.offer}`}>
                <NdIcon name={con.offer === "claim" ? "wow" : "check"} /><span>{say(con.offer === "claim" ? "web.table.con_won" : "web.table.con_agree")}</span>
              </button>
            </div>
            {stickers}</>
          ) : foot === "apply" ? (
            // A watcher asks into the next round (§6.1); the host sees it over the puzzle (§6.2) and starts the game.
            <div className="k-row">
              <button type="button" className="k-cta" disabled={applying} onClick={() => { setApplying(true); void act(() => tables.say(tableId, { kind: "application", text: say("app.table.apply") })).finally(() => setApplying(false)); }} data-testid="apply">
                <NdIcon name="plus" /><span>{say("app.table.apply")}</span>
              </button>
            </div>
          ) : board && !board.over && !slotActs ? (
            // sheets 173 checkers-turn (phone, tablet, laptop) and 86 help-game: under a running game the foot has the input row
            // only; a game with turn buttons keeps the strip, kit.css hides it below desk and wide.css:524 shows it at desk
            null
          ) : (
            stickers
          )}
          {/* table.html: the input row under the strip; the round over (table-over, *-over) has the two buttons only */}
          {/* every archive *-turn sheet at phone and tablet: no input row under a running board; the laptop keeps «Message …» */}
          {!(soloHere && soloOpen && !guest) && footInput(view) && (desk || !board) && (
            <form className="k-row" onSubmit={sayLine}>
              <input className="k-tk-input" value={said} maxLength={128} onChange={(e) => setSaid(e.target.value)} placeholder={say("app.table.message")} aria-label={say("web.table.line")} data-testid="line-input" />
              <button type="submit" className="k-tk-send" aria-label={say("app.chat.send")} disabled={!said.trim()} data-testid="line-send"><NdIcon name="send" /></button>
            </form>
          )}
        </section>}
        {tablet ? <RailTablet active="tables" /> : <Rail active="tables" />}
      </div>
      </FootSlot.Provider>
    </Screen>
  );
}

/** Pass or give up, asked on a screen of their own (table-pass-confirm.html, table-giveup-confirm.html): the bar with back,
 *  the move's mark in its circle, what it costs, both answers outlined at the foot. */
function SureMove({ what, onCancel, onSure }: { what: "pass" | "resign"; onCancel: () => void; onSure: () => void }) {
  const pass = what === "pass";
  // 092/093 at the tablet (png/tablet-kypros-day): the confirm sits beside the archive's rail like the table
  const tablet = useDrawing() === "tablet";
  return (
    <main className="k-screen" data-screen={pass ? "table-pass-confirm" : "table-giveup-confirm"} data-width={tablet ? "tablet" : undefined}>
      <div className="k-col">
        <header className="k-row k-bar">
          <button type="button" className="k-bar-btn" aria-label={label("common.back")} onClick={onCancel} data-testid="sure-back"><NdIcon name="back" /></button>
          <h1 className="k-bar-title">{capital(say(pass ? "table.pass" : "table.resign"), LANG)}</h1>
        </header>
        {pass
          ? <ConfirmPlain id="sure-body" mark={<NdIcon name="skip" />} title={say("app.table.pass_sure")} lead={say("app.table.pass_price")} price={null}
              cancelId="sure-cancel" cancelText={say("app.table.sure_cancel")} onCancel={onCancel} okId="sure-ok" okText={say("app.table.sure_ok")} okMark={<NdIcon name="check" />} onOk={onSure} />
          : <ConfirmDanger id="sure-body" mark={<NdIcon name="giveup" />} title={say("app.table.giveup_sure")} lead={say("app.table.giveup_price")} price={null}
              cancelId="sure-cancel" cancelText={say("app.table.sure_cancel")} onCancel={onCancel} okId="sure-ok" okText={say("app.table.sure_ok")} okMark={<NdIcon name="check" />} onOk={onSure} />}
      </div>
      {tablet ? <RailTablet active="tables" /> : <Rail active="tables" />}
    </main>
  );
}

/** Screen 91: the big board under a magnifier — «+» (screen 90's key) grows it ZOOM times, the person drags it about, the small map in the
 *  corner frames the part seen, «Fit board» puts it back whole. The line, the map and both keys are the archive's (nd4/screens/zoom-*.gen.tsx). */
function Zoomed({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  const [frame, setFrame] = useState({ x: 0, y: 0, w: 1, h: 1 });
  const seen = (el: HTMLDivElement) => setFrame(zoomFrame(el.scrollLeft, el.scrollTop, { w: el.clientWidth, h: el.clientHeight }, { w: el.scrollWidth, h: el.scrollHeight }));
  if (!on) {
    return (
      <div className="tg-zoom" data-testid="zoom-off" onDoubleClick={() => setOn(true)}>
        {children}
        <ZoomInScreen label={say("app.table.zoom_in")} onClick={() => setOn(true)} />
      </div>
    );
  }
  const pct = (v: number) => `${v * 100}%`;
  return (
    <div className="tg-zoom" data-on="" data-testid="zoom-on">
      <ZoomLineScreen text={say("app.table.zoom_line")} />
      <div style={{ position: "relative" }}>
        <div className="tg-zoom-pan" ref={(el) => { if (el && frame.w === 1) seen(el); }} onScroll={(e) => seen(e.currentTarget)}>
          <div style={{ width: `${ZOOM * 100}%` }}>{children}</div>
        </div>
        <ZoomMapScreen x={pct(frame.x)} y={pct(frame.y)} w={pct(frame.w)} h={pct(frame.h)} />
        <ZoomFitScreen label={say("app.table.zoom_fit")} onClick={() => setOn(false)} />
      </div>
    </div>
  );
}
