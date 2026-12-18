// "Tables" (sosed Dusk w3_tables): the tables near the person, the second tab of the bar. GET /tables in the circle,
// thirty at a time and more by cursor (web screens/TableList.tsx, П18) through the SDK the unlock seated (client.tables):
// above the list «My tables» — where the person sits and what they liked, wherever those stand (П18b; the list leaves them
// out). The testids are the web's: new-table, tables, table-card, tables-mine, table-mine, quiet, error, more, loading;
// new ones: retry.
//
// Not here yet: the search in the header; the red dot on the chats tab; the table itself (w3_table-*): a row's «Watch» is
// drawn and shut (aria-disabled) until `onTable` is given — nothing opens from it.
import { useEffect, useMemo, useRef, useState } from "react";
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
import { NdIcon } from "../../shell/NdIcon";
import { Screen } from "../../shell/Screen";
import { Skeleton } from "../../shell/Skeleton";
import { type Tab, TabBar } from "../../shell/TabBar";
import { useEvery } from "../move-parts";
import { apart, freshTables, liveBanner, mergeTables, START_GAMES, subParts, TABLES_LOOK_MS, TABLES_RADIUS, timeLeft } from "./tables-logic";
import { facePair, fullShown, TABLES_FULL_KEY } from "./table-logic";
import { countsLine, gameIcon, gameName, lineOf, TableTile } from "./table-row";
import { TableMinePlayScreen } from "../../nd4/screens/table-mine-play.gen";
import { TableMineWaitScreen } from "../../nd4/screens/table-mine-wait.gen";
import { TablesNoteScreen } from "../../nd4/screens/tables-note.gen";
import { radiusText } from "../feed-radius";
import { GameChip, TablesHead, TablesStrip } from "../../nd4/screens/tables-head.gen";
import { TablesEmpty } from "../../nd4/screens/tables-empty.gen";

export function Tables({ client, onTab, onNewTable, onTable }: { client: Client; onTab: (tab: Tab) => void; onNewTable: (game?: string) => void; onTable?: (id: string) => void }) {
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
  // screen 79: the banner of the person's own live game (a table of theirs whose seats are all taken); the turn and the clock come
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
  return (
    <Screen name="tables" title={title} className="k-screen">
      <div className="k-col">
        {/* screen 79: the archive's head row and strip; the person's tables have no game chips on the phone's «Mine» (tables-mine.html) */}
        <TablesHead name={place.chosen ? place.name : say("web.place.none")} sub={`· ${radiusText(TABLES_RADIUS)}`} newLabel={label("web.newTable.title")} onNew={() => onNewTable()} />
        <TablesStrip allLabel={say("app.tables.all")} allOn={tab === "all" && !filter} onAll={() => { setTab("all"); setFilter(null); }}
          mineLabel={label("web.tables.mine")} mineOn={tab === "mine"} onMine={mine.length > 0 ? () => { setTab("mine"); setFilter(null); } : undefined}
          games={showMine ? null : GAMES.map((g) => (
            <GameChip key={g.id} label={label(gameName(g))} on={filter === g.id} onPress={() => setFilter(filter === g.id ? null : g.id)}
              icon={<NdIcon name={gameIcon(g.id)} />} testid={`filter-${g.id}`} />
          ))} />
        {nothing ? (
          // screen 82: the middle is the archive's (nd4 tables-empty.gen.tsx), the head and the strip above stay the app's
          <section className="k-body">
            <TablesEmpty title={say("app.tables.empty_title")} line={say("app.tables.empty_line", { r: radiusText(TABLES_RADIUS) })} line2={say("app.tables.empty_line2")}
              newText={label("web.newTable.title")} onNew={() => onNewTable()} />
            <AdBoxScreen ad={adFor("no-tables")} />
          </section>
        ) : (
          <section className="k-body">
            {state === "failed" && (
              <div className="k-note" data-tone="error" data-testid="error">
                <NdIcon name="wifi-off" /><span role="alert">{say("app.tables.err_body")}</span>
                <button type="button" className="k-btn" onClick={() => void load()} data-testid="retry"><NdIcon name="refresh" /><span>{say("app.feed.retry")}</span></button>
              </div>
            )}
            {/* tables-full: the node turned a new table away this hour; the note stays on top until the hour is out */}
            {/* screen 81: the archive's note — a bold line, a soft line, a cross that hides it for this visit (the mark stays: the hour still runs) */}
            {fullShown(full, Date.now()) && !fullClosed && (
              <TablesNoteScreen title={say("app.tables.full_title")} line={say("app.tables.full_line")} closeLabel={say("app.tables.full_close")} onClose={() => setFullClosed(true)} />
            )}
            {/* screen 79: the person's own live game, one line above the list: whose move, how long it has */}
            {liveCard && !showMine && (() => {
              const c = tableCounts(liveCard);
              const game = gameOfTable(liveCard.game, liveCard.set);
              const view = liveView?.id === liveCard.id ? liveView : null;
              const { title: liveTitle, sub } = liveBanner(liveCard, game ? label(gameName(game)) : label("table.title"), countsLine(c.seated, c.seats, c.watching), view, Date.now() / 1000, say);
              return (
                <button type="button" className="k-tb-live" data-testid="tables-live" data-id={liveCard.id} onClick={onTable && (() => onTable(liveCard.id))} aria-disabled={onTable ? undefined : true}>
                  <span className="k-tb-live-face"><NdIcon name={gameIcon(game?.id)} /></span>
                  <span className="k-tb-live-text">
                    <b>{liveTitle}</b>
                    <span>{sub}</span>
                  </span>
                  <NdIcon name="chev" />
                </button>
              );
            })()}
            {/* desktop-1440 tables.svg: «Mine» and «Nearby» one under the other, each under its small head (kit: the phone hides the heads) */}
            {mine.length > 0 && <h2 className="k-tb-label"><NdIcon name="me" /><span>{label("web.tables.mine")}</span></h2>}
            {mine.length > 0 && (
              <ul className="k-grid2 k-tb-grid" hidden={!showMine} aria-label={label("web.tables.mine")} data-testid="tables-mine">
                {/* screen 80: the archive's rows — a full table (the game is on) lit, a table waiting for neighbours with its seat dots */}
                {own.map((card) => {
                  const line = lineOf(card);
                  const c = tableCounts(card);
                  const icon = <NdIcon name={gameIcon(gameOfTable(card.game, card.set)?.id)} />;
                  const open = onTable && (() => onTable(card.id));
                  // screen 80: «… · 1 h 40 min left» when the table was set for a time (the node's open_until)
                  const left = timeLeft(card.open_until, Date.now() / 1000);
                  const words = subParts([countsLine(c.seated, c.seats, c.watching),
                    left && say(left.h === 0 ? "app.tables.left_m" : left.m === 0 ? "app.tables.left_h" : "app.tables.left_hm", left)]);
                  return (
                    <li key={card.id} className="k-tb-row" data-testid="table-mine" data-id={card.id}>
                      {c.seated >= c.seats
                        ? <TableMinePlayScreen icon={icon} title={line.title} line={words} onOpen={open} />
                        : <TableMineWaitScreen icon={icon} title={line.title} line={words} onOpen={open}
                            dots={Array.from({ length: Math.max(1, c.seats) }, (_, k) => <i key={k} className="k-tb-dot" data-on={k < c.seated ? "yes" : undefined} />)} />}
                    </li>
                  );
                })}
              </ul>
            )}
            {list.length > 0 && <h2 className="k-tb-label" data-nearby="yes" data-mine={showMine ? "yes" : undefined} data-testid="tables-playing"><NdIcon name="nearby" /><span>{say("app.tables.nearby")}</span></h2>}
            {(
              <ul className="k-grid2 k-tb-grid" hidden={showMine} data-testid="tables">
                {list.map((card) => <TableTile key={card.id} id={card.id} card={card} title={lineOf(card).title} meta={lineOf(card).meta} testid="table-card" onOpen={onTable && (() => onTable(card.id))} />)}
              </ul>
            )}
            {state === "loading" && skeleton && <div className="k-grid2" data-testid="loading"><div className="k-tile k-ghost" /><div className="k-tile k-ghost" /></div>}
            {/* screen 79 «Start a game»: the games as faces in a row, the last tile «+» is the head's «+» (the wizard with no game picked) */}
            <section className="tb-start" aria-labelledby="tables-start" data-testid="tables-start" hidden={showMine}>
              <h2 id="tables-start">{say("app.tables.start")}</h2>
              <ul>
                {START_GAMES.slice(0, 4).map((id) => (
                  <li key={id}><button type="button" onClick={() => onNewTable(id)} aria-label={label(gameName(gameById(id)!))} data-testid={`start-${id}`}><NdIcon name={gameIcon(id)} /></button></li>
                ))}
                <li><button type="button" onClick={() => onNewTable()} aria-label={label("web.newTable.title")} data-testid="start-new"><NdIcon name="plus" /></button></li>
              </ul>
            </section>
            {state === "ready" && !nothing && <AdBoxScreen ad={adFor("tables-list")} />}
            {next && state === "ready" && !showMine && <button type="button" className="k-btn" onClick={() => void load(next)} data-testid="more">{say("app.feed.more_cards")}</button>}
          </section>
        )}
        <TabBar active="tables" onSelect={onTab} />
      </div>
    </Screen>
  );
}
