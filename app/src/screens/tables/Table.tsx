// A table (docs/design/canvas/redesign/src/tables.html: table-creator, table-guest, table-more; a round follows the chat's board there): the head —
// back, the game and the table's name, «?», «…»; who sits with the line of the move and the ring of its minutes; the board on its card; the foot by
// the table's state. At 1440 the panel at the side has what the phone keeps in sheets: the rules while one waits, else the hall — the facts, the
// talk, a watcher's seat and what watching means. The web's Table.tsx moves: the view once (Tables.view), then the room's frames laid on it
// (depth/web-platform table_room.ts, depth/core applyFrame); moves, passes, proposals and lines through depth/core Tables. The node keeps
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
import { Bones, Bubble, Button, Card, Empty, Fill, Foot, Ico, List, Notice, Round, Row, RwScreen, Sheet, SheetIn, Square, Squares, Top } from "../../rw";
import { ConfirmDanger, ConfirmPlain } from "../../rw/confirm";
import { RULES } from "../../nd4/screens/rules.gen";   // the full pages of the rules: their pictures and their words stay the archive's
import { BoardArt, Seat, Seats, TableFacts } from "./parts";
import { RulesAside, rulesWords } from "./rules";
import { GameSettings } from "./settings";
import { settingsScreen } from "./settings-logic";
import { NdIcon } from "../../shell/NdIcon";
import { Tour } from "../../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../../shell/tour-logic";
import { Board, BoardUnder } from "./boards";
import { FootSlot } from "./foot-slot";
import { Solo } from "./solo";
import { soloOf, soloShown } from "./solo-logic";
import { gameIcon, gameName, variantWord } from "./table-row";
import { useMinWidth } from "../../shell/useMinWidth";
import { goneOf, passedOf, PASS_LIMIT, pausedOf, watchLine, guestAway, nearbyCount, freeSeats, MOVE_SECONDS, canApply, canNudge, conStep, facePair, firstAction, footInput, footOf, menuTiles, sureStill, overBanner, meLine, moveRing, lastMinute, STICKER_CHIPS, moveHint, seatReady, tableTitle, startLot, startCount, shouldRefetch, type StartPending, talkLines, floatLine, FLOAT_MS, gridOf, laidOut,theirMove, heldWords, type Grid, floatOnOf, confirmMovesOn, zoomable, zoomFrame, ZOOM, waitLine, inviteChats, tableLink, inviteText } from "./table-logic";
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
  const gameWord = game ? label(gameName(game)) : label("table.title");
  const title = view ? tableTitle(gameWord, view.name) : label("table.title");
  const bar = (more?: ReactNode) => (
    <header className="rw-top rw-tables-top">
      <Round icon="back" label={label("common.back")} onClick={onBack} data-testid="table-back" />
      <h1 className="rw-place"><Ico name={game ? gameIcon(game.id) : "tables"} /><span>{view?.name || gameWord}{view?.name && game && <small>{gameWord}</small>}</span></h1>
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
      <RwScreen name="table" title={title} tab="tables" sub aside={null}>
        {bar()}
        <Fill mid={!!elsewhere || !!error}>{elsewhere ? (
          <Empty icon="tables" title={say("app.table.elsewhere")} testid="seated-elsewhere">
            {onTable && <Button onClick={() => onTable(elsewhere)} data-testid="to-my-table">{say("app.table.to_mine")}</Button>}
          </Empty>
        ) : error ? <Notice icon="alert" role="alert" data-testid="error">{error}</Notice> : <div aria-busy="true"><Bones kind="rows" count={4} /></div>}</Fill>
      </RwScreen>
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
  // «…» (sheet table-more): what ends or passes the move first and wide, the rest in squares, «Leave» an outline
  const tile = (testid: string, icon: string, word: string, run: () => void, danger = false) => (
    <Square key={testid} data-testid={testid} icon={icon} title={capital(word, LANG)} tone={danger ? "danger" : undefined} onClick={() => { close(); run(); }} />
  );
  const menu = () => {
    const tiles = menuTiles({ canPass: first !== "start" && !!onMove, canResign: view.is_playing && started, canNudge: canNudge(view) && !nudge, canSticker: view.is_playing, canPause: view.is_playing && started && !paused && !pending, canNewGame: view.is_playing && !pending }).map((t) =>
      t === "pass" ? tile("pass", "skip", say("table.pass"), () => setSure("pass"))
      : t === "resign" ? tile("resign", "giveup", say("table.resign"), () => setSure("resign"))
      : t === "pause" ? tile("menu-pause", "hourglass", say("app.table.pause"), () => void act(() => tables.propose(tableId, "pause")))
      : t === "newgame" ? tile("menu-newgame", "rematch", say("app.table.new_game"), () => void act(() => tables.propose(tableId, "rematch")))
      : t === "nudge" ? tile("menu-nudge", "clock", say("app.table.nudge"), () => void poke())
      : t === "stickers" ? tile("menu-stickers", "sticker", say("web.sticker.title"), () => setSheet(true))
      : t === "like" ? tile("like", "good", say("table.like"), () => void act(() => tables.like(tableId)))
      : tile("table-stand", "door", say("table.stand"), stand, true));
    tiles.push(tile("menu-confirm", "check", say(confirmOn ? "app.table.confirm_off" : "app.table.confirm_on"), flipConfirm));
    tiles.push(tile("menu-float", "eye", say(floatOn ? "app.table.float_hide" : "app.table.float_show"), flipFloat));
    if (game && settingsScreen(game.id)) tiles.push(tile("menu-settings", "filter", say("app.settings.title"), () => setSettings(true)));
    const wide = tiles.filter((x) => x.key === "pass" || x.key === "resign");
    open("table-more", (
      <SheetIn title={title} onClose={close}>
        <div className="rw-tables-menu" data-testid="table-menu">
          {wide.length > 0 && <Squares data-wide="">{wide}</Squares>}
          <Squares>{tiles.filter((x) => !wide.includes(x))}</Squares>
        </div>
      </SheetIn>
    ));
  };

  // T-049.6 «Invite»: the sheet of my open talks (a pick opens that talk with the invitation in its field, the person sends it) and
  // «Share the link» (the system menu, else a copy)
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
      <SheetIn title={say("app.table.invite_title")} onClose={close}>
        <div className="rw-stack" data-testid="invite-sheet">
          {chats.length === 0 && <p className="rw-sub" data-testid="invite-none">{say("app.table.invite_none")}</p>}
          {chats.length > 0 && <List>{chats.map((c) => (
            <Row key={c.id} icon="talks" title={c.name} go data-testid={`invite-chat-${c.id}`} onClick={() => { close(); onChat?.(c, inviteText(say, title, tableLink(location.origin, tableId))); }} />
          ))}</List>}
          <Button icon="send" onClick={() => void shareLink()} data-testid="invite-share">{say("app.table.invite_share")}</Button>
        </div>
      </SheetIn>
    ));
  };

  if (sure && sureStill(sure, view)) {
    // the view of this render: the seq the pass names is the board's now, not the one when «…» opened
    const go = sure === "pass" ? () => tables.pass(tableId, board!.seq) : () => tables.resign(tableId);
    return <SureMove what={sure} onCancel={() => setSure(null)} onSure={() => { setSure(null); void act(go); }} />;
  }
  // «Rules»: the game's short rules, their link the full ones; «back» steps full → short → the table
  const ruleSet = game ? RULES[game.id] : undefined;
  if (rules && ruleSet && game) {
    const words = rulesWords(`${game.id}.${rules}`);
    const Short = ruleSet.short, Full = ruleSet.full;
    return (
      <RwScreen name="table-rules" title={words[0]} tab="tables" sub aside={null} data-testid="table-rules" data-nd4-game={game.id}>
        <Top title={words[0]} onBack={() => setRules(rules === "full" ? "short" : false)} backTestid="rules-back" />
        <Fill col>
          {rules === "short" ? <Short t={words} onFull={() => setRules("full")} /> : <Full t={words} />}
          {rules === "full" && <AdBoxScreen ad={adFor("rules")} />}
        </Fill>
      </RwScreen>
    );
  }
  if (settings && game && settingsScreen(game.id)) {
    const words = say("app.settings.title");
    return (
      <RwScreen name="table-settings" title={words} tab="tables" sub aside={null} data-testid="table-settings" data-nd4-game={game.id}>
        <Top title={words} note={title} onBack={() => setSettings(false)} backTestid="settings-back" />
        <Fill col>
          <GameSettings screen={settingsScreen(game.id)!} variant={label(variantWord(game.id, view.set))} confirmOn={confirmOn} onConfirm={flipConfirm} floatOn={floatOn} onFloat={flipFloat} />
        </Fill>
      </RwScreen>
    );
  }

  const sticker = (id: string) => void act(() => tables.say(tableId, { kind: "sticker", sticker: id }));
  const chipIcon = (id: string) => CHIP_ICON[id] ?? "good";
  // the strip of stickers, one element for every place that shows it
  const stickers = (
    <div className="rw-tables-chips" role="group" aria-label={say("web.sticker.title")} data-testid="stickers">
      {STICKER_CHIPS.map((id) => <button key={id} type="button" aria-label={chipWord(id)} onClick={() => sticker(id)} data-testid={`sticker-${id}`}><Ico name={chipIcon(id)} /></button>)}
    </div>
  );
  // all the stickers with their words: one is sent and the sheet closes
  const sheetEl = sheet && (
    <Sheet title={say("web.sticker.title")} onClose={() => setSheet(false)} testid="stickers-sheet">
      <Squares>{STICKER_CHIPS.map((id) => <Square key={id} pick icon={chipIcon(id)} iconSize={32} title={chipWord(id)} data-testid={`sticker-${id}`} aria-pressed={undefined} onClick={() => { setSheet(false); sticker(id); }} />)}</Squares>
    </Sheet>
  );
  // one draft for the form of the panel, of the foot and of the talk's sheet
  const sayLine = (e: { preventDefault: () => void }) => { e.preventDefault(); const text = said.trim(); if (text) void act(() => tables.say(tableId, { kind: "line", text })).then(() => setSaid("")); };
  const lineForm = (field: string, go: string) => (
    <form className="rw-line" data-gap="8" onSubmit={sayLine}>
      <div className="rw-fld rw-grow"><input value={said} maxLength={128} onChange={(e) => setSaid(e.target.value)} placeholder={say("app.table.message")} aria-label={say("web.table.line")} data-testid={field} /></div>
      <Round type="submit" icon="send" label={say("app.chat.send")} aria-disabled={said.trim() ? undefined : true} data-testid={go} />
    </form>
  );
  const talked = talkLines(view);
  const bubble = (l: (typeof talked)[number]) => l.sticker ? <span className="rw-line" data-gap="8"><Ico name={chipIcon(l.sticker)} />{chipWord(l.sticker)}</span> : l.text ?? "";
  // «Talk with …»: the lines, five quick stickers, all of them behind «…», and the message field
  const others = view.seats.filter((x) => x.role === "playing" && x.seat !== view.seat).map((x) => x.name).join(", ");
  const talkEl = talk && (
    <Sheet title={others ? say("app.table.talk_with", { name: others }) : say("table.say")} onClose={() => setTalk(false)} testid="talk-sheet" closeTestid="talk-close">
      <div className="rw-stack rw-tables-lines">
        {talked.map((l) => <Bubble key={l.id} mine={l.mine} data-testid={l.mine ? "talk-mine" : "talk-theirs"}>{!l.mine && <small className="rw-tables-by">{l.name}</small>}{bubble(l)}</Bubble>)}
        {talked.length === 0 && <p className="rw-sub">{say("rw.tables.talk_text")}</p>}
      </div>
      <div className="rw-tables-chips" role="group" aria-label={say("web.sticker.title")}>
        {STICKER_CHIPS.slice(0, 5).map((id) => <button key={id} type="button" aria-label={chipWord(id)} onClick={() => sticker(id)} data-testid={`talk-chip-${id}`}><Ico name={chipIcon(id)} /></button>)}
        <button type="button" aria-label={say("web.sticker.title")} onClick={() => { setTalk(false); setSheet(true); }} data-testid="talk-reactions"><Ico name="more" /></button>
      </div>
      {lineForm("talk-input", "talk-send")}
    </Sheet>
  );
  const head = bar(<>
    <Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="table-help" />
    <Round icon="more" label={say("web.chat.more")} aria-haspopup="dialog" onClick={menu} data-testid="table-more" />
  </>);
  // the neighbour who asks to play (screen 107): no name on the card (owner 12.11 «Как в архиве»: «you'll see the name after you accept»)
  const guestCard = guest && (
    <Card role="dialog" aria-label={say("app.solo.guest")} data-on="" data-testid="solo-guest">
      <Row icon="me" title={say("app.solo.guest")} note={guest.away ? say("app.solo.guest_away", { m: guest.away }) : say("app.solo.guest_hidden")} className="rw-tables-bare" />
      <div className="rw-line">
        <Button kind="soft" onClick={() => void act(() => tables.refuse(tableId, guest.seat, say("web.table.decline")))} data-testid="guest-refuse">{say("app.solo.guest_no")}</Button>
        <Button icon="rematch" onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="guest-start">{say("app.solo.guest_yes")}</Button>
      </div>
    </Card>
  );
  const refused = <>{error && <Notice icon="alert" role="alert" data-testid="error">{error}</Notice>}{error && offer && <OfferRefusal ads={ADS_ON} />}</>;
  const minutes = say("app.table.minutes", { n: MOVE_SECONDS / 60 });
  // data-nd4-game, data-nd4-step: what the round is at, for the name of a shot
  const page = (step: string | undefined, aside: ReactNode, children: ReactNode) => (
    <RwScreen name="table" title={title} tab="tables" sub aside={aside} asideLabel={say("app.table.card_title")} data-testid="table" data-id={tableId} data-nd4-game={game?.id} data-nd4-step={step}>
      {head}
      {tour && <Tour steps={gameTourSteps(!!view && zoomable(view.class, view.set))} onClose={() => { markTourSeen(GAME_TOUR); setTour(false); }} />}
      {children}
    </RwScreen>
  );
  const free = freeSeats(view);
  const freeSeat = (i: number) => <Seat key={`free-${i}`} free name={say("app.table.free_seat")} testid="seat-free" />;

  // before the first move a player sees the seats, the board laid out, the time of a move, the rules and «Ready» (a proposal to start); the
  // node has no per-seat «ready» before a proposal
  const before = view.is_playing && !soloHere && !board?.over && !started && (!pending || answered);
  if (before) {
    const playing = view.seats.filter((s) => s.role === "playing").sort((a, b) => a.seat - b.seat);
    // alone at my table nobody can start: «Waiting for a neighbour», the other seat free, «Ready» off
    const alone = playing.length < 2;
    const stateOf = (seat: number) => { const r = seatReady(pending, seat); return r === "ready" ? say("app.start.ready") : r === "getting" ? say("app.start.getting") : ""; };
    const lot = startLot(pending, view.seat, (seat) => playing.find((s) => s.seat === seat)?.name, say);
    const count = startCount(pending, Date.now() / 1000, say);
    return page(alone ? "wait" : "start", !desk || !game ? null : <RulesAside game={game.id} onAll={() => setRules("full")} />, <>
      <Fill data-testid="table-start">
        {/* the host sees a guest who asks to play here too, «Play» starts the round with them (crowd 17.11: every host waited alone) */}
        {guestCard}
        <div>
          <h2 className="rw-h1" data-testid="start-head">{free > 0 && (view.seat_count ?? 2) > 2 ? say("app.table.wait_more", { n: free }) : say(alone ? "app.table.wait_title" : "app.start.head")}</h2>
          {(alone || free > 0) && <p className="rw-sub">{waitLine(view, Date.now() / 1000, say)}</p>}
          {lot.has && <p className="rw-sub" data-testid="start-lot"><b>{lot.a}</b> · {lot.b}</p>}
        </div>
        <Seats>
          {playing.map((s) => <Seat key={s.seat} up={s.seat === view.seat} name={s.seat === view.seat ? say("app.start.you") : s.name} note={stateOf(s.seat) || undefined} testid={`start-seat-${s.seat}`} />)}
          {Array.from({ length: alone ? Math.max(1, free) : free }, (_, i) => freeSeat(i))}
        </Seats>
        <div className="rw-tables-hall">{game && <BoardArt game={game.id} className="rw-rise" />}</div>
        <TableFacts game={game?.id} clock={minutes} onRules={() => setRules("short")} />
        {refused}
      </Fill>
      <Foot>
        <Round icon="door" size={24} label={say("table.stand")} className="rw-tables-key" onClick={stand} data-testid="start-leave" />
        {/* the other proposed: «Ready» is my yes to it (crowd 16.11: the start screen had no «Accept», every second player stuck) */}
        <Button icon="check" off={(alone && !asks) || (!!pending && !proposed)} onClick={() => void act(() => proposed ? tables.answer(tableId, pending!.id, "accept") : tables.propose(tableId, "rematch"))} data-testid="start-game">
          {say("app.start.go")}{count.has && <small role="timer" data-testid="start-count">{count.text}</small>}</Button>
      </Foot>
    </>);
  }

  const puzzle = soloHere && soloOpen;              // the puzzle is on the board's place
  const quiet = soloHere && (soloOpen || !!guest);  // the players, the talk and their line step aside
  const ended = !!board?.over;
  // what a seat says under the name: the line of my move or of the round, a nudge heard; the ring of the move's minutes at its end
  const seatLine = view.is_playing || started || ended ? line : say("table.notStarted");
  const hint = board?.turn === view.seat && !ended && game ? moveHint(game.id, board.state, view.seat) : null;
  const ringEl = (testid: string, hidden = false) => ring && (
    <span className="k-ring k-tb-ring" style={{ "--k-ring": ring.share } as CSSProperties} {...(hidden ? { "aria-hidden": true } : { role: "img", "aria-label": say("app.table.minutes", { n: ring.minutes }) })} data-testid={testid}><span aria-hidden="true">{ring.minutes}</span></span>
  );
  const seats = (
    <Seats>
      {left && (
        <Seat testid="face-left" up={board?.turn === left.seat && !ended} icon={ended ? "flag" : "me"} name={left.seat === view.seat ? say("app.start.you") : left.name || "?"}
          note={<span data-testid={ended ? "over" : "turn"}>{seatLine}{nudged && board?.turn === view.seat && !ended && <span role="status" data-testid="nudged"> · {say("app.table.nudged")}</span>}</span>}>{ringEl("move-ring")}</Seat>
      )}
      {right && (
        <Seat testid="face-right" up={board?.turn === right.seat && !ended} name={right.name}
          note={nudge ? <span role="status" data-testid="nudge-said">{say(nudge === "sent" ? "app.table.nudge_sent" : "app.table.nudge_wait")}</span> : hint ? <span data-testid="move-hint">{say(hint.key, hint.args)}</span> : undefined} />
      )}
      {!right && freeSeat(0)}
      {/* more than two at the table: a phone keeps the pair (the one to move is always in it) */}
      {wideTable && rest.map((s) => <Seat key={s.seat} testid={`face-${s.seat}`} name={s.name} />)}
    </Seats>
  );
  const applyEl = foot === "apply" && (
    // a watcher asks into the next round (§6.1); the host sees it over the puzzle (§6.2) and starts the game
    <Button icon="plus" wait={applying} className="rw-tables-low" onClick={() => { setApplying(true); void act(() => tables.say(tableId, { kind: "application", text: say("app.table.apply") })).finally(() => setApplying(false)); }} data-testid="apply">{say("app.table.apply")}</Button>
  );
  const why = (head: string, words: string) => <div className="rw-stack rw-tables-why" data-gap="8"><h3 className="rw-h3">{say(head)}</h3><p className="rw-sub">{say(words)}</p></div>;
  const hall = !desk ? null : quiet ? (
    <div className="rw-state" data-testid="solo-pane"><Ico name={guest ? "hourglass" : "tables"} size={40} /><h2 className="rw-h2">{say("app.solo.waiting")}</h2></div>
  ) : <>
    <h2 className="rw-h2">{say("rw.tables.hall")}</h2>
    {!view.is_playing && seats}
    {view.is_playing && <p className="rw-line rw-h3" data-testid="round-status"><Ico name="clock" /><span className="rw-grow">{line}</span>{ringEl("status-ring", true)}</p>}
    <TableFacts game={game?.id} clock={minutes} onRules={() => setRules("short")} />
    {!view.is_playing && why("rw.tables.watch_title", "rw.tables.watch_text")}
    {talked.length === 0 && why("rw.tables.talk_title", "rw.tables.talk_text")}
    <ol className="rw-stack rw-tables-lines" data-testid="table-lines" aria-live="polite">
      {talked.map((l) => <li key={l.id} aria-label={l.name} data-mine={l.mine ? "" : undefined}><Bubble mine={l.mine}>{bubble(l)}</Bubble></li>)}
    </ol>
    {view.is_playing && footInput(view) && <>{stickers}{lineForm("line-input", "line-send")}</>}
    {applyEl}
  </>;
  const playingSeats = view.seats.filter((s) => s.role === "playing").map((s) => s.seat).sort((a, b) => a - b);
  const boardEl = <Board klass={view.class} set={view.set} state={board?.state} seat={view.seat} seats={playingSeats} over={ended} onMove={onMove} />;
  const score = banner && banner.chips.length > 0 && <span className="rw-h1" aria-label={banner.chips.map((c) => c.n).join(" : ")}>{banner.chips.map((c) => c.n).join(" : ")}</span>;
  const won = banner?.title.key === "app.table.won_you";
  // under a running round the foot has the talk wide and the eye; with an answer to give they are round, beside it
  const runs = !!board && !ended;
  const strip = foot === "stickers" && !desk && !runs && !slotActs;
  const talkWide = foot === "stickers" && !strip && !canNudge(view) && view.is_playing;
  const eye = <Round icon="eye" size={24} label={say("app.table.float_show")} aria-pressed={floatOn} className="rw-tables-key" onClick={flipFloat} data-testid="talk-float-eye" />;
  return page(ended ? (summary ? "summary" : "over") : board && board.turn === view.seat ? "turn" : undefined, hall, <FootSlot.Provider value={slot}>
    {sheetEl}
    {talkEl}
    {/* «Nikos moved: f6 → e5. Your move.», read aloud */}
    <p className="rw-sub rw-tables-heard" aria-live="polite" data-testid="their-move">{heard}</p>
    <Fill className="rw-tables-round">
      {soloHere && guestCard}
      {!(soloHere && (guest || soloOpen)) && (view.is_playing || !desk) && seats}
      {!view.is_playing && !soloHere && <p className="rw-line rw-sub" data-gap="8" role="status" data-testid="watching"><Ico name="eye" size={20} /><span>{watchLine(view.watching, say)}</span></p>}
      {/* my own table before a neighbour sits: «seen within 1 km · open 1 h 40 min» (waitLine: the node's area_radius and open_until) */}
      {!right && view.is_playing && !quiet && <Notice icon="hourglass" data-testid="table-waiting"><b>{say("app.table.wait_title")}</b>{waitLine(view, Date.now() / 1000, say)}</Notice>}
      {!right && view.is_playing && !quiet && <AdBoxScreen ad={adFor(wideTable ? "while-you-wait-wide" : "while-you-wait")} />}
      {/* the move's last minute */}
      {last && !quiet && (
        <p className="rw-line rw-h3" role="timer" data-testid="last-minute"><Ico name="hourglass" /><span className="rw-life rw-grow" data-wide=""><i aria-hidden="true" style={{ "--left": String(parseFloat(last.left) / 100) } as CSSProperties} /></span><b>{last.time}</b><span className="rw-sub">{say("app.table.of_minute")}</span></p>
      )}
      {/* the round is over: whose it is and the score; a tap opens «what next» */}
      {banner && (
        <button type="button" className="rw-card rw-tables-over" data-on={won ? "" : undefined} onClick={() => setSummary(true)} disabled={summary || !view.is_playing} aria-label={say("app.table.over_open")} data-testid="over-open">
          <span className="rw-line" role="status" data-testid="over-banner"><Ico name={won ? "star" : "flag"} size={32} /><span className="rw-grow"><b className="rw-h2">{say(banner.title.key, { name: won ? "" : banner.title.name ?? "" })}</b><small>{won && game ? gameWord : banner.names}</small></span>{score}</span>
        </button>
      )}
      {paused && <Notice icon="hourglass" data-testid="paused"><b>{say("app.table.paused")}</b>{say("app.table.paused_line")}</Notice>}
      {/* the last move was a pass, counted in a row of PASS_LIMIT */}
      {passed && !paused && <Notice icon="clock" data-testid="passed"><b>{say(passed.seat === view.seat ? "app.table.passed_you" : "app.table.passed_by", { name: view.seats.find((x) => x.seat === passed.seat)?.name ?? "" })}</b>{say("app.table.passed_line", { n: passed.n, of: PASS_LIMIT })}</Notice>}
      {/* the other player stood up; the node waits two minutes, then this seat wins */}
      {gone && <Notice icon="hourglass" data-testid="gone"><b>{say("app.table.gone")}</b>{say("app.table.gone_line")}</Notice>}
      {reconnecting && <Notice icon="wifi-off" data-testid="reconnecting"><b>{say("app.table.reconnecting")}</b>{say("app.table.reconnecting_line")}</Notice>}
      {(paused && view.is_playing) || (gone && !waitGone) || (banner && summary && view.is_playing) ? (
        <List>
          {paused && view.is_playing && <Row icon="rematch" title={say("app.table.resume")} note={say("app.table.resume_line")} go onClick={() => void act(() => tables.propose(tableId, "resume"))} data-testid="over-resume" />}
          {gone && !waitGone && <Row icon="door" title={say("app.table.gone_leave")} note={say("app.table.gone_leave_line")} go onClick={stand} data-testid="over-gone-leave" />}
          {gone && !waitGone && <Row icon="clock" title={say("app.table.gone_wait")} note={say("app.table.gone_wait_line")} go onClick={() => setWaitGone(true)} data-testid="over-gone-wait" />}
          {banner && summary && view.is_playing && <>
            <Row icon="rematch" title={say("app.table.over_rematch")} note={say("app.table.over_rematch_line")} go onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="over-rematch" />
            <Row icon="talks" title={say("app.table.over_talk")} note={say("app.table.over_talk_line")} go onClick={() => setTalk(true)} data-testid="over-talk" />
            <Row icon="tables" title={say("app.table.over_tables")} note={near ? say("app.table.over_tables_near", { n: near }) : say("app.table.over_tables_line")} go onClick={onBack} data-testid="over-tables" />
          </>}
        </List>
      ) : null}
      {banner && summary && view.is_playing && banner.title.key !== "app.table.won_by" && <AdBoxScreen ad={adFor("after-game")} />}
      {banner && view.is_playing && banner.title.key === "app.table.won_by" && <AdBoxScreen ad={adFor("game-lost")} />}
      {!view.is_playing && !soloHere && <AdBoxScreen ad={adFor("watching")} />}
      <section className="rw-card rw-tables-field" data-watch={view.is_playing ? undefined : ""} data-testid="table-board">
        {puzzle && !asks && <Solo tableId={tableId} kind={soloKind!} seated={view.playing} onClose={() => setSolo(false)} />}
        {/* the puzzle stays under the guest's card, pale and out of reach until the guest is answered */}
        {puzzle && asks && <div className="rw-tables-dim" inert data-testid="solo-dim"><FootSlot.Provider value={null}><Solo tableId={tableId} kind={soloKind!} seated={view.playing} onClose={() => setSolo(false)} /></FootSlot.Provider></div>}
        {soloHere && !soloOpen && (
          // an empty own table draws no board: the hourglass, and the way to a puzzle meanwhile
          <Empty icon="hourglass" title={say("table.notStarted")} testid="solo-wait">
            <Button kind="soft" onClick={() => setSolo(true)} data-testid="solo-open">{say(view.solo ? "app.solo.back" : "app.solo.open")}</Button>
          </Empty>
        )}
        {!soloHere && (
          <div className="k-gp-board rw-tables-place">
            {laidOut(board) || !game ? (
              <div className="chg-board" data-class={view.class} data-set={view.set}>
                <div className="tg-panel" data-class={view.class} data-set={view.set}>{zoomable(view.class, view.set) ? <Zoomed>{boardEl}</Zoomed> : boardEl}</div>
              </div>
            ) : <BoardArt game={game.id} />}
          </div>
        )}
        {!soloHere && !talk && !sheet && floatOn && floated && (
          <div aria-live="polite" className="chatfloat rw-tables-float" key={floated.id} data-testid="talk-float"><b>{floated.name}</b> {floated.sticker ? chipWord(floated.sticker) : floated.text ?? ""}</div>
        )}
      </section>
      {/* what a game keeps under its board (the fleet strip, the poker bet, the durak row) stands between the board and the foot */}
      <BoardUnder klass={view.class} set={view.set} state={board?.state} seat={view.seat} over={ended} onMove={onMove} />
      {/* from the tablet up a watcher reads what watching means; at 1440 the panel says it */}
      {!view.is_playing && !soloHere && wideTable && !desk && <Card className="rw-tables-beside">{why("rw.tables.watch_title", "rw.tables.watch_text")}<p className="rw-sub">{say("rw.tables.talk_text")}</p></Card>}
      {con.waiting && <p className="rw-sub rw-center" data-testid="con-waiting">{say("app.table.con_waiting")}</p>}
      {canApply(view) === "applied" && <p className="rw-sub rw-center" role="status" data-testid="applied">{say("app.table.applied")}</p>}
      {refused}
    </Fill>
    {/* «Confirm moves» on: a move waits for «Confirm move» or «Undo» */}
    {held && canMove && (
      <Card className="rw-tables-held" data-testid="move-held">
        {(() => { const what = heldWords(held.m, gridOf(board?.state), say("app.table.move_held_takes"));
          return <p className="rw-h3">{what ? say("app.table.move_held_what", { what }) : say("app.table.move_held")}</p>; })()}
        <div className="rw-line">
          <Button kind="soft" onClick={() => setHeld(null)} data-testid="move-undo">{say("app.table.move_undo")}</Button>
          <Button icon="check" onClick={() => { const m = held.m; setHeld(null); send(m); }} data-testid="move-confirm">{say("app.table.move_confirm")}</Button>
        </div>
      </Card>
    )}
    {/* The foot by the table's state (owner 27.10.2026, «Прототип + ввод»): the game's own turn buttons first, then a proposal «Decline · Accept»,
        «Stand · Start», the con «… · the round is mine / agree», a watcher's application, else the talk; my table that waits has «Invite» */}
    {!(soloHere && guest) && <>
      <div className="k-tb-acts rw-tables-acts" ref={setSlot} data-testid="foot-game" />
      {strip && stickers}
      {!puzzle && !board && !desk && footInput(view) && lineForm("line-input", "line-send")}
      {!right && view.is_playing && !quiet && (
        <div className="rw-line" data-wrap=""><Button kind="soft" icon="plus" onClick={() => void invite()} data-testid="table-invite">{say("app.table.invite")}</Button>{linkSaid && <span role="status" className="rw-sub" data-testid="invite-said">{linkSaid}</span>}</div>
      )}
      {!puzzle && (
        <Foot data-foot={foot}>
          {foot === "con" && <Round icon="more" size={24} label={say("web.chat.more")} aria-haspopup="dialog" className="rw-tables-key" onClick={menu} data-testid="foot-more" />}
          {foot === "start" && <Round icon="door" size={24} label={say("table.stand")} className="rw-tables-key" onClick={stand} data-testid="foot-stand" />}
          {!soloHere && (talkWide
            ? <Button kind="soft" icon="talks" onClick={() => setTalk(true)} data-testid="talk-open">{say("app.table.talk_open")}</Button>
            : <Round icon="talks" size={24} label={say("app.table.talk_open")} className="rw-tables-key" onClick={() => setTalk(true)} data-testid="talk-open" />)}
          {!soloHere && (foot === "stickers" || foot === "apply") && eye}
          {foot === "stickers" && canNudge(view) && !nudge && <Button kind="soft" icon="clock" onClick={() => void poke()} data-testid="nudge">{capital(say("app.table.nudge"), LANG)}</Button>}
          {foot === "ask" && <>
            <Button kind="soft" onClick={() => void act(() => tables.answer(tableId, pending!.id, "decline"))} data-testid="decline-game">{say("web.table.decline")}</Button>
            <Button icon="check" onClick={() => void act(() => tables.answer(tableId, pending!.id, "accept"))} data-testid="accept-game">{say("web.table.accept")}</Button>
          </>}
          {foot === "start" && <Button icon="rematch" onClick={() => void act(() => tables.propose(tableId, "rematch"))} data-testid="start-game">{capital(say(!board || ended ? "web.game.rematch" : "web.table.start"), LANG)}</Button>}
          {/* the con by agreement (checkers, chess, backgammon: the rules are the people's): «the round is mine», or agree to theirs */}
          {foot === "con" && <Button kind={con.offer === "claim" ? "soft" : "main"} icon={con.offer === "claim" ? "wow" : "check"} onClick={() => void act(() => tables.move(tableId, board!.seq, { con: con.offer === "claim" ? "won" : "agree" }))} data-testid={`con-${con.offer}`}>
            {capital(say(con.offer === "claim" ? "web.table.con_won" : "web.table.con_agree"), LANG)}</Button>}
          {!desk && applyEl}
        </Foot>
      )}
    </>}
  </FootSlot.Provider>);
}

/** Pass or give up, asked on a screen of its own: what it costs, and two answers; only giving up is an outline. */
function SureMove({ what, onCancel, onSure }: { what: "pass" | "resign"; onCancel: () => void; onSure: () => void }) {
  const pass = what === "pass", title = capital(say(pass ? "table.pass" : "table.resign"), LANG);
  const Ask = pass ? ConfirmPlain : ConfirmDanger;
  return (
    <RwScreen name={pass ? "table-pass-confirm" : "table-giveup-confirm"} title={title} tab="tables" sub aside={null}>
      <Top title={title} onBack={onCancel} backTestid="sure-back" />
      <Ask id="sure-body" mark={<NdIcon name={pass ? "skip" : "giveup"} />} title={say(pass ? "app.table.pass_sure" : "app.table.giveup_sure")} lead={say(pass ? "app.table.pass_price" : "app.table.giveup_price")} price={null}
        cancelId="sure-cancel" cancelText={say("app.table.sure_cancel")} onCancel={onCancel} okId="sure-ok" okText={say("app.table.sure_ok")} okMark={<NdIcon name="check" />} onOk={onSure} />
    </RwScreen>
  );
}

/** The big board under a magnifier: «+» grows it ZOOM times, the person drags it about, the small map in the corner frames the part seen,
 *  «Fit board» puts it back whole. */
function Zoomed({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  const [frame, setFrame] = useState({ x: 0, y: 0, w: 1, h: 1 });
  const seen = (el: HTMLDivElement) => setFrame(zoomFrame(el.scrollLeft, el.scrollTop, { w: el.clientWidth, h: el.clientHeight }, { w: el.scrollWidth, h: el.scrollHeight }));
  if (!on) {
    return (
      <div className="tg-zoom" data-testid="zoom-off" onDoubleClick={() => setOn(true)}>
        {children}
        <Round icon="search" label={say("app.table.zoom_in")} className="rw-tables-zoom" onClick={() => setOn(true)} data-testid="zoom-in" />
      </div>
    );
  }
  const pct = (v: number) => `${v * 100}%`;
  return (
    <div className="tg-zoom" data-on="" data-testid="zoom-on">
      <p className="rw-lbl rw-tables-hint" role="status" data-testid="zoom-line">{say("app.table.zoom_line")}</p>
      <div className="rw-tables-zoomed">
        <div className="tg-zoom-pan" ref={(el) => { if (el && frame.w === 1) seen(el); }} onScroll={(e) => seen(e.currentTarget)}>
          <div style={{ width: `${ZOOM * 100}%` }}>{children}</div>
        </div>
        <span className="rw-tables-map" aria-hidden="true" data-testid="zoom-map"><i data-testid="zoom-frame" style={{ left: pct(frame.x), top: pct(frame.y), width: pct(frame.w), height: pct(frame.h) }} /></span>
        <Round icon="close" label={say("app.table.zoom_fit")} className="rw-tables-zoom" onClick={() => setOn(false)} data-testid="zoom-fit" />
      </div>
    </div>
  );
}
