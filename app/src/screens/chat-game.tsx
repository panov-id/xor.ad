// The game in a conversation, the shell only: the proposal and its answer, whose move, the end and another round,
// resign — through ChatGames (depth/core/chat_games.ts, the web's ChatGame.tsx calls the same). Three looks
// (docs/design/canvas/redesign/src/tables.html): no game yet is a page of twelve tiles and «Offer» (chat-game); a proposal is a card in the
// conversation (chat-game-waiting, chat-game-offer); a game on is a page of the two players, the board and «Back to talk» (chat-game-board,
// chat-game-over). The board itself is GameBoard's place: its props are what a table's board takes (the chat's view as a table's,
// asTableView), drawn by the games branch's Board.
// The web's testids: chat-game, game-propose, game-waiting, game-offer, game-accept, game-decline, game-turn,
// game-rematch, game-resign; new ones: game-board, game-line, game-hide, game-pick-<id>, game-more.
import { type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Client } from "@sdk/client.ts";
import { asTableView, ChatGames, type ChatGameView } from "@sdk/chat_games.ts";
import { GAMES, type Game } from "@sdk/new_table.ts";
import type { TableView } from "@sdk/tables.ts";
import { failedLine, label, say } from "../i18n";
import { ADS_ON } from "../shell/ads";
import { useMinWidth } from "../shell/useMinWidth";
import { Button, Card, Foot, Ico, List, Notice, Round, Row, Sheet, Top, Typing } from "../rw";
import { offerKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { CHIP_GAME, type GameStage, proposerKey, stageOf } from "./chat-game-logic";
import { OverlayCtx } from "./chat-menu";
import { Board, BoardUnder } from "./tables/boards";
import { FootSlot } from "./tables/foot-slot";
import { BoardArt, Face, GameTiles, Seat, Seats, TILE_IDS } from "./tables/parts";
import { RulesSheet } from "./tables/rules";
import { gameIcon, gameName as tableGameName } from "./tables/table-row";
import { movesIn } from "./tables/table-logic";

// dots are offered by the field's size («3x3»), which has no word of its own: the game's name stands for it
const gameName = (set: string): string => label(/^\dx\d$/.test(set) ? "web.class.dots" : `web.set.${set}`);
// the games two can play, in the tiles' order
const CHAT_GAMES: Game[] = TILE_IDS.map((id) => GAMES.find((g) => g.id === id)!).filter((g) => g.seats.includes(2));
/** The game a set belongs to (a set the list lacks: none, the die stands for it). */
const gameOfSet = (set: string): string | undefined => GAMES.find((g) => g.sets.includes(set))?.id;

/** The board's place: a table's board (screens/tables/boards.tsx Board) on the chat's game seen as a table — the same
 * panel, the state the node gives, my seat; a move only in my turn, and it goes to ChatGames.move (onMove). What a game
 * keeps under its panel (poker's actions, durak's take and done, the fleet's placing) stands here too, as at a table. */
export function GameBoard({ game, state, onMove }: { game: TableView; state: "mine" | "theirs" | "over"; onMove: (move: unknown) => void }) {
  return (
    <div className="chg-board" data-testid="game-board" data-class={game.class} data-set={game.set} data-state={state} aria-label={gameName(game.set)}>
      <div className="tg-panel" data-class={game.class} data-set={game.set}>
        <Board klass={game.class} set={game.set} state={game.board?.state} seat={game.seat} over={state === "over"} onMove={movesIn(state, onMove)} />
      </div>
      <BoardUnder klass={game.class} set={game.set} state={game.board?.state} seat={game.seat} over={state === "over"} onMove={movesIn(state, onMove)} />
    </div>
  );
}

export interface GameActions {
  onPropose: (game: { class: Game["klass"]; set: string }) => void;
  onAnswer: (accept: boolean) => void;
  onMove: (move: unknown) => void;
  onResign: () => void;
  onRematch: () => void;
  onHide: () => void;
}

/** A screen over the conversation: into the conversation's frame (OverlayCtx), where the frame is. */
function Over({ children }: { children: ReactNode }) {
  const host = useContext(OverlayCtx);
  return host?.el ? createPortal(children, host.el) : <>{children}</>;
}

/** The board's screen: at the desktop into the talks' middle column (`[data-slot="game-stage"]`, Inbox; desktop-1440
 *  5-talks/chat-game-board: the board in the middle, the talk at the right), elsewhere over the conversation. */
function Stage({ children }: { children: (desk: boolean) => ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // the slot is the board's only where the width's tokens say so (wide.css: --stage: on at --bp-desktop)
    const el = document.querySelector<HTMLElement>('[data-slot="game-stage"]');
    if (!el || getComputedStyle(el).getPropertyValue("--stage").trim() !== "on") return;
    el.dataset.on = "";
    setSlot(el);
    return () => { delete el.dataset.on; };
  }, []);
  return slot ? createPortal(children(true), slot) : <Over>{children(false)}</Over>;
}

export function ChatGamePane({ chatId, view, stage, peer, me, busy, error, offer = false, actions }:
  { chatId: string; view: ChatGameView | null; stage: GameStage; peer: string; me: string; busy: boolean; error: string | null; offer?: boolean; actions: GameActions }) {
  const host = useContext(OverlayCtx);
  const table = useMemo(() => (view ? asTableView(chatId, view, { mine: me, theirs: peer }) : null), [chatId, view, me, peer]);
  const [pick, setPick] = useState<string>(CHAT_GAMES.find((g) => g.sets.includes(CHIP_GAME.set))?.id ?? CHAT_GAMES[0].id);
  const [more, setMore] = useState(false);
  const [rules, setRules] = useState(false);
  // the board's own turn buttons (roll, draw, the letters) land in the foot, as at a table: under the field they were cut off (T-082 F44/F45)
  const [foot, setFoot] = useState<HTMLElement | null>(null);
  const wide = useMinWidth("--bp-tablet");
  const errorLine = error && <><Notice icon="alert" role="alert" data-testid="error">{error}</Notice>{offer && <OfferRefusal ads={ADS_ON} />}</>;

  // no game yet: the twelve tiles, the chosen one lit, «Offer» at the foot; «?» is the chosen game's rules
  if (stage.at === "none") {
    const chosen = CHAT_GAMES.find((g) => g.id === pick) ?? CHAT_GAMES[0];
    return (
      <Stage>{() => (
        <div className="k-ch-full rw-tables-page" data-testid="chat-game" data-stage="none">
          <Top title={label("app.chat.game")} onBack={actions.onHide} backLabel={say("app.game.hide")} backTestid="game-hide">
            <Round kind="help" label={say("app.start.rules")} aria-haspopup="dialog" onClick={() => setRules(true)} data-testid="game-rules" />
          </Top>
          <GameTiles ids={CHAT_GAMES.map((g) => g.id)} name={label("app.chat.game")} on={chosen.id} onPick={setPick} testid={(id) => `game-pick-${id}`} />
          {errorLine}
          <Foot><Button icon="send" wait={busy} onClick={() => actions.onPropose({ class: chosen.klass, set: chosen.sets[0] })} data-testid="game-propose"><span data-testid="game-caption">{say("app.game.propose", { game: label(tableGameName(chosen)) })}</span></Button></Foot>
          {rules && <RulesSheet game={chosen.id} onClose={() => setRules(false)} />}
        </div>
      )}</Stage>
    );
  }

  // a proposal: a card under the talk's lines; mine waits, theirs has the two answers and, from the tablet up, the board laid out
  if (stage.at === "offered") {
    const id = gameOfSet(stage.set);
    return (
      <section className="rw-stack" data-testid="chat-game" data-stage="offered">
        {view && view.board && <p className="sr-only" data-testid="game-line">{say(proposerKey(view), { name: peer })}</p>}
        {stage.mine ? (
          <Card className="rw-tables-ask rw-rise">
            <div className="rw-line">
              <Face game={id} />
              <div className="rw-grow" role="status"><p className="rw-h3" data-testid="game-waiting">{say("app.game.waiting")}</p><p className="rw-sub">{gameName(stage.set)}</p></div>
              <span aria-hidden="true"><Typing label="" /></span>
            </div>
          </Card>
        ) : (
          <Card className="rw-tables-ask rw-rise" data-wide="" data-testid="game-offer">
            {wide && id && <BoardArt game={id} />}
            <div className="rw-stack rw-grow" data-gap="16">
              <div className="rw-line"><Face game={id} /><p className="rw-h3 rw-grow" role="status">{stage.kind === "rematch" ? say("app.game.rematch_offered", { name: peer }) : say("app.game.offered", { name: peer, game: gameName(stage.set) })}</p></div>
              <div className="rw-line">
                <Button kind="soft" off={busy} onClick={() => actions.onAnswer(false)} data-testid="game-decline">{say("app.game.decline")}</Button>
                <Button icon="check" off={busy} onClick={() => actions.onAnswer(true)} data-testid="game-accept">{say("app.game.accept")}</Button>
              </div>
            </div>
          </Card>
        )}
        {errorLine}
      </section>
    );
  }

  // a game on, or over: the two players, the board, the foot
  const over = stage.at === "over", mineUp = stage.at === "playing" && stage.turn === "mine", theirsUp = stage.at === "playing" && stage.turn === "theirs";
  const turnWord = over ? say("app.game.over") : mineUp ? say("app.game.your_move") : theirsUp ? say("app.game.their_move") : null;
  const turn = (whose?: "mine" | "theirs") => <span data-testid="game-turn" data-turn={whose}>{turnWord}</span>;
  return (
    <Stage>{(desk) => (
      <div className="k-ch-full rw-tables-page" data-testid="chat-game" data-stage={stage.at}>
        {/* a phone keeps the talk's own head; from the tablet up the talk stands under the board or beside it, and the head is the game's */}
        {host && !wide && !desk ? host.bar(actions.onHide, say("app.game.to_chat"), false) : (
          <header className="rw-top">
            <Round icon="back" label={say("app.game.to_chat")} onClick={actions.onHide} data-testid="game-back" />
            <h1 className="rw-place" data-testid="game-title"><Ico name={view ? gameIcon(gameOfSet(view.set)) : "dice"} /><span>{view ? say("app.game.title", { game: gameName(view.set) }) : label("app.chat.game")}</span></h1>
            {host && !desk && <Round icon="more" label={`${say("app.chat.more")}: ${peer}`} onClick={host.onMore} data-testid="game-talk-more" />}
          </header>
        )}
        {view && view.board && <p className="sr-only" data-testid="game-line">{say(proposerKey(view), { name: peer })}</p>}
        <Seats>
          <Seat up={mineUp} icon={over ? "flag" : "me"} name={me} note={over ? turn() : mineUp ? turn("mine") : undefined} />
          <Seat up={theirsUp} name={peer} note={theirsUp ? turn("theirs") : undefined} />
        </Seats>
        {errorLine}
        <FootSlot.Provider value={foot}>
          <section className="rw-card rw-tables-field k-gp-board">
            {table && table.board && <GameBoard game={table} state={over ? "over" : mineUp ? "mine" : "theirs"} onMove={actions.onMove} />}
          </section>
        </FootSlot.Provider>
        <Foot className="rw-tables-foot">
          {!over && <Round icon="more" size={24} label={say("app.chat.more")} aria-haspopup="dialog" className="rw-tables-key" onClick={() => setMore(true)} data-testid="game-more" />}
          <Button kind="soft" icon={over ? undefined : "talks"} onClick={actions.onHide} data-testid="game-hide">{say("app.game.to_chat")}</Button>
          {over && <Button icon="rematch" wait={busy} onClick={actions.onRematch} data-testid="game-rematch">{say("app.game.rematch")}</Button>}
          <div className="k-tb-acts rw-tables-acts" ref={setFoot} data-testid="game-acts" />
        </Foot>
        {more && (
          <Sheet title={label("app.chat.game")} onClose={() => setMore(false)} testid="game-menu">
            <List><Row icon="giveup" tone="danger" title={say("app.game.resign")} disabled={busy} onClick={() => { setMore(false); actions.onResign(); }} data-testid="game-resign" /></List>
          </Sheet>
        )}
      </div>
    )}</Stage>
  );
}

/** The chat's game held for the screen: read on open and on each board or proposal frame (`bump`, ChatSession). */
export function ChatGame({ client, chatId, bump, peer, onHide }: { client: Client; chatId: string; bump: number; peer: string; onHide: () => void }) {
  const games = useMemo(() => new ChatGames(client), [client]);
  const [view, setView] = useState<ChatGameView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  async function read() {
    const got = await games.view(chatId).catch(() => null);
    if (!got) return;
    if (got.status === 404) setView(null);
    else if (got.status === 200) setView(got.body);
  }
  useEffect(() => { void read(); }, [bump]); // eslint-disable-line react-hooks/exhaustive-deps
  async function act(run: () => Promise<{ status: number; body?: unknown }>): Promise<boolean> {
    setBusy(true);
    setError(null);
    setOffer(false);
    try {
      const answer = await run();
      if (answer.status >= 400) {
        // a link or a phone in the game's words: the words by the ads flag, and the offer button
        const key = offerKey(answer, ADS_ON);
        if (key) { setOffer(true); setError(say(key)); } else setError(say("app.game.refused", { status: answer.status }));
      }
      await read();
      return answer.status < 400;
    } catch (e) {
      setError(failedLine(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const stage = stageOf(view);
  return (
    <ChatGamePane chatId={chatId} view={view} stage={stage} peer={peer} me={say("web.game.you")} busy={busy} error={error} offer={offer} actions={{
      onPropose: (game) => void act(() => games.propose(chatId, game.class, game.set)),
      onAnswer: (accept) => void act(() => (stage.at === "offered" && stage.kind === "rematch"
        ? games.answerRematch(chatId, stage.id, accept ? "accept" : "decline")
        : games.answer(chatId, accept ? "accept" : "decline"))).then((ok) => { if (!accept && ok && stage.at === "offered" && stage.kind === "game") onHide(); }),
      onMove: (move) => void act(() => games.move(chatId, view?.board?.seq ?? 0, move)),
      onResign: () => void act(() => games.resign(chatId)),
      onRematch: () => void act(() => games.rematch(chatId)),
      onHide,
    }} />
  );
}
