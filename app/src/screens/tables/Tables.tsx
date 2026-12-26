// "Tables" (docs/design/canvas/redesign/src/tables.html): the tables near the person, the second tab. GET /tables in the circle, thirty at a time
// and more by cursor (web screens/TableList.tsx, П18) through the SDK the unlock seated (client.tables): «All tables» — what stands nearby, «My
// tables» — where the person sits and what they liked, the nearby ones under them (П18b; the nearby list leaves them out). At 1440 the panel at
// the side shows one of them closer: the first, then the one the pointer rests on or the focus stands on.
// The testids are the web's: new-table, tables, table-card, tables-mine, table-mine, quiet, error, more, loading, retry.
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useDeep } from "../../shell/deep";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";

// the list's places in depth (shell/deep.ts): /tables/mine is the person's own tables
export const TABLES_TABS = ["mine"] as const;
import type { Client } from "@sdk/client.ts";
import { GAMES, gameById, gameOfTable, type TableCard, tableCounts } from "@sdk/new_table.ts";
import { Tables as TablesApi, turnOf } from "@sdk/tables.ts";
import { label, say } from "../../i18n";
import { storedPlace } from "../../place";
import { useSkeleton } from "../../shell/loading";
import { useMinWidth } from "../../shell/useMinWidth";
import { Bones, Button, Chip, Empty, Failed, Fill, Ico, Life, Notice, nth, Round, Row, RwScreen, Top } from "../../rw";
import type { Tab } from "../../shell/TabBar";
import { useEvery } from "../move-parts";
import { TalksPane } from "../talks/TalksPane";
import { apart, freshTables, liveBanner, mergeTables, START_GAMES, subParts, TABLES_LOOK_MS, TABLES_RADIUS, timeLeft } from "./tables-logic";
import { facePair, fullShown, TABLES_FULL_KEY } from "./table-logic";
import { BoardArt, Dots, Face, Seat, Seats, TableFacts } from "./parts";
import { RulesSheet } from "./rules";
import { countsLine, gameIcon, gameName, lineOf, TableTile } from "./table-row";
import { radiusText } from "../feed-radius";

/** The longest a table may stand open, in minutes (the wizard's last choice): the bar of what is left is a share of it. */
const LONGEST_MIN = 240;
/** How long the pointer rests on a card before the side panel shows it: on its way to the panel it crosses others. */
const REST_MS = 200;
type Left = ReturnType<typeof timeLeft>;
const leftWord = (left: Left): string | null => left && say(left.h === 0 ? "app.tables.left_m" : left.m === 0 ? "app.tables.left_h" : "app.tables.left_hm", left);

/** `beside`: the talks for the panel of 1440 when there is no table to show; without it they are drawn here and a press leads to the talks' tab. */
export function Tables({ client, onTab, onNewTable, onTable, beside }: { client: Client; onTab: (tab: Tab) => void; onNewTable: (game?: string) => void; onTable?: (id: string) => void; beside?: ReactNode }) {
  const place = useRef(storedPlace()).current;
  const [items, setItems] = useState<TableCard[]>([]);
  const [mine, setMine] = useState<TableCard[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [mineAt, goMine] = useDeep("/tables", TABLES_TABS);
  const tab: "all" | "mine" = mineAt === "mine" ? "mine" : "all";
  const setTab = (t: "all" | "mine") => goMine(t === "mine" ? "mine" : null, t !== "mine");   // the list first; the person's own tables (tables-mine) are the second tab
  const [filter, setFilter] = useState<string | null>(null);   // a game of the strip: only its tables
  const [fullClosed, setFullClosed] = useState(false);
  const full = useRef((() => { try { return Number(localStorage.getItem(TABLES_FULL_KEY)); } catch { return null; } })()).current;
  const live = useRef(true);
  const paged = useRef(false);   // a page after the cursor is drawn: the quiet look keeps it
  const skeleton = useSkeleton(state === "loading");
  async function load(after?: string) {
    setState("loading");
    try {
      const page = await client.tables({ lat: place.lat, lon: place.lon, radius: TABLES_RADIUS, after });
      if (!live.current) return;
      setItems((was) => mergeTables(was, page.items as TableCard[], after));
      paged.current = !!after;
      if (!after) setMine((page.mine ?? []) as TableCard[]);
      setNext(page.next ?? null);
      setState("ready");
    } catch {
      if (!live.current) return;
      setState("failed");
    }
  }
  useEffect(() => {
    live.current = true;
    void load();
    return () => { live.current = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // the quiet look while the list is open and seen: no skeleton, a failed look keeps what is drawn
  useEvery(TABLES_LOOK_MS, () => document.hidden ? undefined : client.tables({ lat: place.lat, lon: place.lon, radius: TABLES_RADIUS }).then((page) => {
    if (!live.current) return;
    setItems((was) => freshTables(was, page.items as TableCard[], paged.current));
    setMine((page.mine ?? []) as TableCard[]);
  }).catch(() => {}), state === "ready");

  const ofGame = (c: TableCard) => !filter || gameOfTable(c.game, c.set)?.id === filter;
  const list = apart(items, mine).filter(ofGame);
  const own = mine.filter(ofGame);
  const showMine = mine.length > 0 && tab === "mine";
  const title = label("web.tables.title");
  // the banner of the person's own live game (a table of theirs whose seats are all taken); the turn and the clock come
  // from that table's view when the node gives it, else the banner says what the list knows (the counts, the time the table is open)
  const liveCard = mine.find((c) => { const k = tableCounts(c); return k.seated > 0 && k.seated >= k.seats; });
  const liveId = liveCard?.id;
  const [liveView, setLiveView] = useState<{ id: string; turn: ReturnType<typeof turnOf>; other: string | null } | null>(null);
  const tablesApi = useMemo(() => new TablesApi(client), [client]);
  useEffect(() => {
    if (!liveId) { setLiveView(null); return; }
    let on = true;
    tablesApi.view(liveId).then((a) => {
      if (!on || a.status !== 200) return;
      setLiveView({ id: liveId, turn: turnOf(a.body), other: facePair(a.body).right?.name ?? null });
    }).catch(() => {});
    return () => { on = false; };
  }, [liveId, tablesApi]);
  const nothing = state === "ready" && items.length === 0 && mine.length === 0;
  const lost = state === "failed" && items.length === 0 && mine.length === 0;

  const desk = useMinWidth("--bp-desktop");
  const [near, setNear] = useState<string | null>(null);   // the card the side panel shows
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);
  const onRest = (id: string) => (on: boolean) => { clearTimeout(rest.current); if (on) rest.current = setTimeout(() => setNear(id), REST_MS); };
  const shown = [...own, ...list].find((c) => c.id === near) ?? (showMine ? own[0] ?? list[0] : list[0] ?? own[0]);
  const [rules, setRules] = useState<string | null>(null);
  const toTalks = () => onTab("chats");
  const aside = !desk ? null
    : shown ? <TableAside key={shown.id} card={shown} mine={mine.some((c) => c.id === shown.id)} onOpen={onTable && (() => onTable(shown.id))} onRules={setRules} />
    : beside ?? <TalksPane client={client} inside actions={{ onOpenMatch: toTalks, onOpenChat: toTalks, onLikes: toTalks }} />;

  return (
    <RwScreen name="tables" title={title} tab="tables" onTab={onTab} aside={aside} asideLabel={shown ? say("app.table.card_title") : label("app.talks.title")}>
      {/* where the tables are looked for is said, not pressed: the circle of the tables is fixed (TABLES_RADIUS) */}
      <Top>
        <p className="rw-place"><Ico name="place" size={20} /><span><span data-testid="tables-where">{place.chosen ? place.name : say("web.place.none")}</span> <small>{radiusText(TABLES_RADIUS)}</small></span></p>
        <Round icon="plus" label={label("web.newTable.title")} onClick={() => onNewTable()} data-testid="new-table" />
      </Top>
      {/* the person's tables have no game chips */}
      <div className="rw-tables-strip" data-testid="tables-strip">
        <Chip on={tab === "all" && !filter} onClick={() => { setTab("all"); setFilter(null); }} data-testid="tables-tab-all">{say("app.tables.all")}</Chip>
        {mine.length > 0 && <Chip on={tab === "mine"} onClick={() => { setTab("mine"); setFilter(null); }} data-testid="tables-tab-mine">{label("web.tables.mine")}</Chip>}
        {!showMine && GAMES.map((g) => (
          <Round key={g.id} icon={gameIcon(g.id)} label={label(gameName(g))} aria-pressed={filter === g.id} className="rw-tables-game" onClick={() => setFilter(filter === g.id ? null : g.id)} data-testid={`filter-${g.id}`} />
        ))}
      </div>
      {/* the node turned a new table away this hour; the note stays until the hour is out, the cross hides it for this visit */}
      {fullShown(full, Date.now()) && !fullClosed && (
        <div className="rw-line rw-tables-full" data-testid="tables-full">
          <Notice icon="hourglass"><b>{say("app.tables.full_title")}</b>{say("app.tables.full_line")}</Notice>
          <Round icon="close" label={say("app.tables.full_close")} onClick={() => setFullClosed(true)} data-testid="tables-full-close" />
        </div>
      )}
      {nothing ? (
        <Fill mid>
          <Empty icon="dice" title={say("app.tables.empty_title")} text={<>{say("app.tables.empty_line", { r: radiusText(TABLES_RADIUS) })} {say("app.tables.empty_line2")}</>} testid="quiet">
            <Button icon="plus" onClick={() => onNewTable()} data-testid="new-table-empty">{label("web.newTable.title")}</Button>
          </Empty>
          <AdBoxScreen ad={adFor("no-tables")} />
        </Fill>
      ) : lost ? (
        <Fill mid className="rw-tables-failed"><Failed title={say("rw.tables.error_title")} text={say("rw.tables.error_text")} onAgain={() => void load()} testid="error" /></Fill>
      ) : (
        <Fill className="rw-tables-list">
          {/* the look failed over a list already drawn: a line, the list stays */}
          {state === "failed" && (
            <div className="rw-line" data-wrap="" data-testid="error">
              <Notice icon="wifi-off" role="alert"><b>{say("rw.tables.error_title")}</b>{say("rw.tables.error_text")}</Notice>
              <Button kind="soft" icon="refresh" fit onClick={() => void load()} data-testid="retry">{say("rw.common.again")}</Button>
            </div>
          )}
          {/* the person's own live game, one line above the list: whose move, how long it has */}
          {liveCard && !showMine && (() => {
            const c = tableCounts(liveCard);
            const game = gameOfTable(liveCard.game, liveCard.set);
            const view = liveView?.id === liveCard.id ? liveView : null;
            const { title: liveTitle, sub } = liveBanner(liveCard, game ? label(gameName(game)) : label("table.title"), countsLine(c.seated, c.seats, c.watching), view, Date.now() / 1000, say);
            return <Row card icon={gameIcon(game?.id)} title={liveTitle} note={sub} go className="rw-tables-live" aria-disabled={onTable ? undefined : true} onClick={() => onTable?.(liveCard.id)} data-testid="tables-live" data-id={liveCard.id} />;
          })()}
          {showMine && (
            <ul className="rw-tables-own" aria-label={label("web.tables.mine")} data-testid="tables-mine">
              {own.map((card, i) => <OwnTable key={card.id} card={card} d={i} onOpen={onTable && (() => onTable(card.id))} onRest={onRest(card.id)} />)}
            </ul>
          )}
          {list.length > 0 && <h2 className="rw-lbl" data-testid="tables-playing">{say("app.tables.nearby")}</h2>}
          <ul className="rw-tables-cards" data-testid="tables">
            {list.map((card, i) => <TableTile key={card.id} id={card.id} card={card} title={lineOf(card).title} meta={lineOf(card).meta} testid="table-card" d={i} onOpen={() => onTable?.(card.id)} onRest={onRest(card.id)} />)}
          </ul>
          {state === "loading" && skeleton && <div data-testid="loading" aria-busy="true"><Bones kind="rows" count={5} /></div>}
          {next && state === "ready" && <Button kind="soft" className="rw-tables-more" onClick={() => void load(next)} data-testid="more">{say("app.feed.more_cards")}</Button>}
          {state === "ready" && <AdBoxScreen ad={adFor("tables-list")} />}
        </Fill>
      )}
      {/* «Start a game»: the first four games, and «New», the wizard with none picked */}
      {!nothing && !showMine && (
        <section className="rw-stack rw-tables-start" aria-labelledby="tables-start" data-testid="tables-start">
          <h2 id="tables-start" className="rw-lbl">{say("app.tables.start")}</h2>
          <div className="rw-tables-starts">
            {START_GAMES.slice(0, 4).map((id) => (
              <button key={id} type="button" className="rw-tables-begin" onClick={() => onNewTable(id)} data-testid={`start-${id}`}><Ico name={gameIcon(id)} size={30} /><span>{label(gameName(gameById(id)!))}</span></button>
            ))}
            <button type="button" className="rw-tables-begin" data-new="" onClick={() => onNewTable()} data-testid="start-new"><Ico name="plus" size={30} /><span>{say("rw.tables.new")}</span></button>
          </div>
        </section>
      )}
      {rules && <RulesSheet game={rules} onClose={() => setRules(null)} />}
    </RwScreen>
  );
}

/** One's own table: what it waits for, its name, and how long it is still open. */
function OwnTable({ card, d, onOpen, onRest }: { card: TableCard; d: number; onOpen?: () => void; onRest: (on: boolean) => void }) {
  const c = tableCounts(card);
  const left = timeLeft(card.open_until, Date.now() / 1000);
  const words = subParts([countsLine(c.seated, c.seats, c.watching), leftWord(left)]);
  return (
    <li data-testid="table-mine" data-id={card.id}>
      <button type="button" className="rw-card rw-rise" data-on="" style={nth(d)} aria-disabled={onOpen ? undefined : true} onClick={onOpen}
        onPointerEnter={() => onRest(true)} onPointerLeave={() => onRest(false)} onFocus={() => onRest(true)} data-testid="table-open">
        <span className="rw-line">
          <Face game={gameOfTable(card.game, card.set)?.id} />
          <span className="rw-lbl rw-grow">{say(c.seated >= c.seats ? "app.tables.playing" : "app.table.wait_title")}</span>
          <Dots seated={c.seated} seats={c.seats} watching={c.watching} />
        </span>
        <span className="rw-say">{lineOf(card).title}</span>
        {left ? <Life left={(left.h * 60 + left.m) / LONGEST_MIN}>{words}</Life> : <span className="rw-sub">{words}</span>}
      </button>
    </li>
  );
}

/** The panel of 1440: one table closer — its board, who sits, the time of a move, the rules, and the way in. */
function TableAside({ card, mine, onOpen, onRules }: { card: TableCard; mine: boolean; onOpen?: () => void; onRules: (game: string) => void }) {
  const game = gameOfTable(card.game, card.set), c = tableCounts(card), { title, meta } = lineOf(card);
  const waits = mine && c.seated < c.seats;
  return (
    <>
      <p className="rw-lbl">{say(mine ? "rw.tables.my_table" : "app.table.card_title")}</p>
      <h2 className="rw-h1" data-testid="aside-title">{waits ? say("app.table.wait_title") : title}</h2>
      <p className="rw-sub">{waits ? subParts([title, leftWord(timeLeft(card.open_until, Date.now() / 1000))]) : meta}</p>
      {game && <BoardArt game={game.id} className="rw-tables-mini" />}
      <Seats>
        {Array.from({ length: Math.min(c.seated, c.seats) }, (_, i) => <Seat key={i} up={mine && i === 0} name={mine && i === 0 ? say("app.start.you") : say("rw.tables.neighbour")} />)}
        {c.seated < c.seats && <Seat free name={say("app.table.free_seat")} />}
      </Seats>
      <TableFacts onRules={game && (() => onRules(game.id))} />
      {onOpen && (
        <Button kind={mine ? "soft" : "main"} icon={mine ? gameIcon(game?.id) : undefined} className="rw-tables-low" onClick={onOpen} data-testid="aside-open">
          {say(mine ? "rw.tables.to_board" : c.seated >= c.seats ? "app.tables.watch" : "app.table.card_sit")}
        </Button>
      )}
    </>
  );
}
