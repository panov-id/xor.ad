import { here } from "../base.ts";
// The feed (sosed Dusk: w1_feed, w1_feed-error, w1_feed-hidden-return, w1_feed-blocked, w2_feed-empty; the card and its
// «…» are feed-card.tsx). The cards of the circle the viewer names, thirty at a time and more by cursor (protocol §6),
// through the SDK the unlock seated (client.feed, hide/unhide, blockByPhrase) — the web's calls, web screens/Feed.tsx
// and screens/logic/useFeed.ts, in this shell's frame. The same testids: cards, card, loading, error, quiet, more,
// gone (data-why), hidden-undo, hidden-undo-error; new ones: retry, wider, radius-<m>.
//
// The «say it» chip opens the composer (Composer.tsx, w3_composer). The header has the sheet's two icons: the search (a filter over
// the phrases already loaded, no node call) and the menu (feed-menu.tsx); under the title the density step (client.density, never a
// number); a table the node puts between the phrases is a row that opens it (tablet_834_Feed); one's own phrase just sent stands over
// the list with its «take down» (client.takeDown). Not here yet: the place picker (docs/newsdesign/place-flow.svg waits for the owner);
// the sheet's numbers in the radius chips (the node gives a step, never a count) and the distance and age on the tile (the feed has none).
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Client, Radius } from "@sdk/client.ts";
import { failedLine, label, say } from "../i18n";
import { storedPlace } from "../place";
import { useLayers } from "../shell/layers";
import { useSkeleton } from "../shell/loading";
import { Covered } from "../shell/pane";
import type { Tab } from "../shell/TabBar";
import { useMinWidth } from "../shell/useMinWidth";
import { LikesBody } from "./talks/Likes";
import { useLikesHelp } from "./talks/likes-help";
import { CardScreen, likeLine, OwnTile, TableTile, Tile } from "./feed-card";
import { FeedBlocked, FeedHidden, FeedKinds, FeedOffline, FeedQuiet, FeedSearchFoot, FeedSearchRow, Ghosts } from "./feed-parts";
import { part } from "./card-parts";
import { MyPhrase } from "./MyPhrase";
import { radiusText, RadiusSheet } from "./feed-radius";
import { Tour } from "../shell/Tour";
import { markTourSeen, shouldAutoShow, type TourStep, tourSeen } from "../shell/tour-logic";
import { retryDelay, scrolledUp } from "./feed-scroll";
import { AdNative, AdSlot } from "../nd4/screens/ad.gen";
import { LostOpen } from "./LostOpen";
import { ADS_ON, adFor } from "../shell/ads";
import { withAd } from "../shell/ads-logic";
import { Button, Fab, Fill, Foot, List, Place, Round, Row, RwScreen, SheetIn, Tiles, Top } from "../rw";
import { useDrawing } from "../nd4/drawing";
import { useFitWords } from "./fit-words";
import {
  cardEntry, cardOf, type Topic, talkRow, feedRows, type FeedCard, type Gone, likeOutcome, type LikeOutcome, mergePage, opensOwnPhrase, radiusWord, type SentPhrase, type Step, stepKey, stepOf, takedownVerdict, UNDO_HIDE_MS, widenedTo, noteWidened, widerRadius, withLike, withoutCard, withoutLike, ownFade, ownLeft, ownLive, langOf,
} from "./feed-logic";

/** The head's «more» (owner, 28.10): likes I gave, a new table, the place. Testids: feed-menu, menu-likes, menu-table, menu-place. */
function FeedMenu({ onLikes, onNewTable, onPlace, onClose }: { onLikes?: () => void; onNewTable?: () => void; onPlace?: () => void; onClose: () => void }) {
  const items = [
    { id: "menu-likes", icon: "hand",text: say("app.likes.title"), go: onLikes },
    { id: "menu-table", icon: "tables", text: say("app.tables.start"), go: onNewTable },
    { id: "menu-place", icon: "place", text: say("app.feed.place"), go: onPlace },
  ];
  return (
    <SheetIn title={say("app.feed.menu")} onClose={onClose}>
      <List data-testid="feed-menu">{items.map((m) => m.go && <Row key={m.id} icon={m.icon} title={m.text} go onClick={m.go} data-testid={m.id} />)}</List>
    </SheetIn>
  );
}

/** the last tile's delay and its rise (rw-feed.css) */
const ENTER_MS = 1500;

export const FEED_TOUR = "feed";
export const feedTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["radius-open", "card", "write"][n - 1], title: say(`app.tour.feed.${n}.title`), text: say(n === 2 ? "rw.feed.tour_phrase" : `app.tour.feed.${n}.text`) }));

export function Feed({ client, onTab, onCompose, sent = null, onTakenDown, onLikes, onNewTable, onTable, onPlace, onTalk }: {
  client: Client; onTab?: (tab: Tab) => void; onCompose?: (radius: Radius) => void;
  /** One's own phrase just sent (Composer's answer), shown over the list until it is taken down or the feed is left. */
  sent?: SentPhrase | null; onTakenDown?: () => void;
  /** The menu's ways out: the likes I gave, a new table; a table row opens its table. */
  onLikes?: () => void; onNewTable?: () => void; onTable?: (id: string) => void; onPlace?: () => void;
  /** «Open talk» on a matched card: the inbox row of that match (a chat or a match); the list of talks when it is not found. */
  onTalk?: (row: Record<string, unknown>) => void;
}) {
  const { open: openSheet, close: closeSheet } = useLayers();
  const drawing = useDrawing();
  // my-marks at 1440/1920: the desktop shows the likes in the feed's body under the feed's head; the phone opens the likes screen
  const desk = useMinWidth("--bp-desktop");
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  useFitWords(panel);
  const [likesOn, setLikesTab] = useState(false);
  const [likesCount, setLikesCount] = useState("");
  const likesHelp = useLikesHelp();
  const likesTab = desk && likesOn; // a window shrunk under the desktop drops back to the feed
  const [step, setStep] = useState<Step | null>(null);
  const [takingDown, setTakingDown] = useState(false);
  const [takedownRefused, setTakedownRefused] = useState<number | null>(null);
  const place = useRef(storedPlace()).current;
  const [radius, setRadius] = useState<Radius>(1000);
  // screen 33's chips: null is «All» (no topic sent); a topic is the node's (T-043), set from the phrase's text
  const [topic, setTopic] = useState<Topic | null>(null);
  // the phone's radius chip and, at 1440+, a second press on the pressed round radius (radius.svg) open the same sheet
  const openTalk = async (matchId?: string) => {
    try { const row = talkRow(await client.inbox(), matchId); if (row && onTalk) { onTalk(row); return; } } catch { /* the list of talks is the way out */ }
    onTab?.("chats");
  };
  const radiusSheet = () => openSheet("radius", <RadiusSheet radius={radius} onPick={(r) => { setLikeNote(null); setRadius(r); closeSheet(); }} onPlace={onPlace && (() => { closeSheet(); onPlace(); })} onDone={closeSheet} />);
  const [items, setItems] = useState<FeedCard[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [gone, setGone] = useState<Gone | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [undoError, setUndoError] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [cardTour, setCardTour] = useState(false);   // the open phrase's «?»: held here, for the phrase is drawn anew when the window crosses 1440
  // card-need (owner 28.10): a like needs a live phrase of one's own (routes/likes.ts, 409). The profile's phrases with an
  // end still ahead are the live ones (routes/identity.ts: one waiting for the queue has none), so the card says «say yours
  // first» before the press; a 409 on a like asks the profile again.
  const [needPhrase, setNeedPhrase] = useState(false);
  const [own, setOwn] = useState<Array<{ id: string; expires_at?: number }>>([]);
  const checkOwn = () => client.profile().then((p) => { setOwn(p?.phrases ?? []); setNeedPhrase(!ownLive(p?.phrases, Date.now())); }).catch(() => {});
  useEffect(() => { void checkOwn(); }, [client, sent]);
  const [liking, setLiking] = useState<string | null>(null);
  const [likeNote, setLikeNote] = useState<LikeOutcome | null>(null);
  const [query, setQuery] = useState<string | null>(null);   // null: the search is closed
  const skeleton = useSkeleton(state === "loading");
  const covered = useContext(Covered);
  // the tiles come up one after another the first time alone, not again on the way back from a phrase
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    if (state !== "ready" || !entering) return;
    const t = setTimeout(() => setEntering(false), ENTER_MS);
    return () => clearTimeout(t);
  }, [state, entering]);
  // the head stands over the list and never leaves, so on a phone only the kinds come and go: past the first screenful and going up, their
  // chips lie over the list (33 `nearby-scroll-up`)
  const [up, setUp] = useState(false);
  // newdesign4 34/35, HELP_tours.md «Лента»: the place line, a phrase, «write»; its step 3 (the kind chips) waits for kinds on the node (BACKEND_GAPS 33)
  const [tour, setTour] = useState(() => shouldAutoShow(tourSeen(FEED_TOUR), navigator.webdriver));
  useEffect(() => {
    if (drawing !== "phone" || !panel) return;
    let last = 0;
    const on = () => {
      const from = last, y = panel.scrollTop;
      setUp((was) => scrolledUp(was, from, y));
      last = y;
    };
    panel.addEventListener("scroll", on, { passive: true });
    return () => { panel.removeEventListener("scroll", on); setUp(false); };
  }, [drawing, panel]);

  // The system Back closes an open card, it does not leave the feed: opening pushes an entry, the popstate lands the
  // card from the entry now under it, and the card's own «back» is that same Back (history.back) so the entry goes too.
  // Back is asynchronous: until its popstate lands, the card's entry is still current, so a tap then would be eaten by it.
  const goingBack = useRef(false);
  // only on the feed's own address: under a layer (the composer at 1440) the layer keeps its address
  const cardPath = (id: string) => (here().startsWith("/feed") ? `/feed/${encodeURIComponent(id)}` : location.href);
  function openCard(id: string) {
    if (goingBack.current) return;
    // Already on a card's entry (a second tap before the redraw): swap the card, never stack a second entry Back must eat.
    // the open phrase has its address, /feed/<id> (owner 07.11.2026: «роуты привязаны к экранам»)
    if (cardOf(history.state)) history.replaceState({ ...history.state, card: id }, "", cardPath(id));
    else history.pushState(cardEntry(history.state, id), "", cardPath(id));
    setCardTour(false);
    setOpened(id);
  }
  function closeCard() {
    if (cardOf(history.state)) { goingBack.current = true; history.back(); }
    else setOpened(null);
  }
  useEffect(() => {
    // After a reload the card is gone from the screen but its entry is not; drop the name so Back past it opens nothing.
    // the address goes back to /feed with it: the card's words are not kept over a reload
    if (cardOf(history.state) || here().startsWith("/feed/")) history.replaceState(withoutCard(history.state), "", here().startsWith("/feed/") ? "/feed" : location.href);
    const onPop = () => { goingBack.current = false; setCardTour(false); setOpened(cardOf(history.state)); };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  // A page asked before the radius changed is stale: its answer would mix the old circle into the new one (web
  // useFeed, D2). Every radius starts a generation; only an answer of the current one is drawn.
  const generation = useRef(0);
  const [widened, setWidened] = useState<number | null>(null);
  async function load(after?: string) {
    const mine = generation.current;
    setState("loading");
    try {
      const page = await client.feed({ lat: place.lat, lon: place.lon, radius, after, topic });
      if (mine !== generation.current) return;
      setItems((was) => mergePage(was, page.items as FeedCard[], after));
      if (!after) { const w = widenedTo(radius, page as { radius_used?: unknown }); setWidened(w); noteWidened(radius, w); }
      setNext(page.next ?? null);
      setState("ready");
    } catch {
      if (mine !== generation.current) return;
      setState("failed");
    }
  }
  useEffect(() => {
    generation.current += 1;
    void load();
    return () => { generation.current += 1; };
  }, [radius, topic]); // eslint-disable-line react-hooks/exhaustive-deps
  // a new topic is a new feed: the old cursor and the old page go, the load starts from the first page
  function pickTopic(k: Topic | null) {
    if (k === topic) return;
    setNext(null);
    setItems([]);
    setTopic(k);
  }
  // screen 42: the failed feed asks again by itself (retryDelay), and at once when the device is back online
  const tries = useRef(0);
  useEffect(() => {
    if (state === "ready") tries.current = 0;
    if (state !== "failed") return;
    const again = () => { tries.current += 1; void load(); };
    const t = setTimeout(again, retryDelay(tries.current));
    window.addEventListener("online", again);
    return () => { clearTimeout(t); window.removeEventListener("online", again); };
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  // The step under the circle (GET /feed/density): one word, never the number; a refusal keeps the step it had.
  useEffect(() => {
    let live = true;
    client.density({ lat: place.lat, lon: place.lon, radius })
      .then((answer) => { const s = stepOf(answer.status, answer.body); if (live && s) setStep(s); })
      .catch(() => {});
    return () => { live = false; };
  }, [radius]); // eslint-disable-line react-hooks/exhaustive-deps

  // My own phrase comes down (DELETE /feed/:id, web useFeed takeDown): a refusal is said under the line with the node's number.
  async function takeDown(id: string) {
    if (takingDown) return;
    setTakingDown(true);
    setTakedownRefused(null);
    const verdict = takedownVerdict(await client.takeDown(id).then((a) => a.status, () => 0));
    setTakingDown(false);
    if (!verdict.ok) { setTakedownRefused(verdict.status); return; }
    setItems((was) => was.filter((c) => c.id !== id));
    if (sent?.id === id) onTakenDown?.();
    closeCard();
    void checkOwn();
  }

  // «hidden · return» stands UNDO_HIDE_MS after a phrase was hidden (owner 14.10.2026), then goes; the phrase stays
  // hidden — «Me → hidden → return» still brings it back.
  useEffect(() => {
    setUndoError(null);
    if (gone?.why !== "hidden") { setUndoing(false); return; }
    setUndoing(true);
    const timer = setTimeout(() => setUndoing(false), UNDO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [gone]);
  function bringBack() {
    if (!gone?.handle) return;
    client.unhide(gone.handle)
      .then((answer) => {
        if (answer.status !== 204 && answer.status !== 200) throw new Error(`${answer.status}`);
        setUndoing(false);
        setGone(null);
        void load();
      })
      .catch((e: Error) => setUndoError(failedLine(e)));
  }

  // The hand and «I'm in»: POST /feed/:id/like; the card in the list takes the like at once (the node's count comes with the next page).
  async function like(card: FeedCard): Promise<LikeOutcome> {
    setLiking(card.id);
    try {
      const answer = await client.like(card.id);
      const outcome = likeOutcome(answer.status, answer.body);
      if (outcome.state === "refused" && outcome.status === 409) void checkOwn();
      if (outcome.state !== "refused") setItems((was) => was.map((c) => (c.id === card.id ? withLike(c) : c)));
      return outcome;
    } catch {
      return { state: "refused", cause: "other", status: 0 };
    } finally {
      setLiking(null);
    }
  }
  // card-in «Take back» (owner 28.10): DELETE /feed/:id/like; «unliked» lowers the card at once, «spent» (a match came of it) keeps it.
  async function unlike(card: FeedCard): Promise<boolean> {
    setLiking(card.id);
    try {
      const answer = await client.unlike(card.id);
      const taken = answer.status === 200 && answer.body?.state === "unliked";
      if (taken) setItems((was) => was.map((c) => (c.id === card.id ? withoutLike(c) : c)));
      return taken;
    } catch {
      return false;
    } finally {
      setLiking(null);
    }
  }
  async function likeFromTile(card: FeedCard) {
    const outcome = await like(card);
    setLikeNote(outcome.state === "liked" ? null : outcome);
  }

  // the feed's list without one's just-sent phrase (its own tile stands first); a failed load shows no old phrases, they may be gone (spec 27)
  const rows = state === "failed" ? [] : feedRows(items, gone, query ?? "").filter((r) => !sent?.id || r.card.id !== sent.id);
  const searching = !!query?.trim();
  const phrases = rows.filter((r) => r.tone !== null);
  const widerTo = widerRadius(radius);
  const card = opened ? items.find((c) => c.id === opened) ?? null : null;
  const lostOpen = card?.kind === "lost" || card?.kind === "stray";
  // display:none drops the focused tile with the feed (review-panel 15.11; back-walk LK: focus on null without this):
  // the tile that opened 66 takes the focus back when it closes. The scroll needs nothing: LK keeps 756 -> 756 without help.
  const keptFocus = useRef<Element | null>(null);
  if (lostOpen && !keptFocus.current) keptFocus.current = document.activeElement;
  useLayoutEffect(() => {
    if (lostOpen || !keptFocus.current) return;
    if (keptFocus.current instanceof HTMLElement && keptFocus.current.isConnected) keptFocus.current.focus({ preventScroll: true });
    keptFocus.current = null;
  }, [lostOpen]);
  const placeName = place.chosen ? place.name : say("web.place.none");
  const note = likeLine(likeNote);
  const quiet = state === "ready" && !searching && rows.length === 0 && !sent;   // spec 26: the quiet screen's own button replaces «write»
  const sentKey = sent ? sent.id ?? "sent" : null;
  const openOwn = opensOwnPhrase(opened, card, own, sentKey);
  const ownCard = opened ? items.find((c) => c.id === opened) : undefined;
  const ownText = opened === sentKey ? sent?.text : ownCard?.text;
  // What is open: one's own phrase (37) or someone else's (51); a lost one has its own screen (66). At 1440 it stands in the feed's side panel,
  // below that over the feed, which stays mounted under it, hidden (shell/pane.tsx Covered): its place in the list is there on the way back.
  const ownOpen = openOwn && opened !== null && ownText !== undefined;
  const phraseOpen = ownOpen || (card !== null && !lostOpen);
  const endOf = (id: string | null | undefined) => own.find((f) => f.id === id)?.expires_at;
  const leftOf = (id: string) => { const left = ownLeft(endOf(id), Date.now()); return left && part(ownFade(left.left)); };
  const phrase = ownOpen
    ? <MyPhrase key={opened} text={ownText} lang={ownCard?.lang} checking={opened === sentKey && sent?.state === "checking"} expiresAt={endOf(opened)}
        likes={ownCard?.like_count ?? 0} refusedStatus={takedownRefused} onBack={() => { setTakedownRefused(null); closeCard(); }}
        onDelete={opened === "sent" ? undefined : () => void takeDown(opened)} deleting={takingDown} onNew={onCompose ? () => onCompose(radius) : undefined} />
    : <>{card && card.kind !== "lost" && card.kind !== "stray" && (
        <CardScreen
          key={card.id}
          client={client}
          card={card}
          onTalk={(matchId) => void openTalk(matchId)}
          onBack={closeCard}
          onLike={like}
          onUnlike={unlike}
          needPhrase={needPhrase}
          onSay={onCompose ? () => onCompose(radius) : undefined}
          tour={cardTour}
          setTour={setCardTour}
          onGone={(why, id, handle) => { closeCard(); setOpened(null); setLikeNote(null); setGone({ why, id, handle }); }}
        />
      )}</>;

  return (
    <>
      <Covered.Provider value={covered || (phraseOpen && !desk)}>
      {/* a phrase over the feed shuts it (the phone); at the desk it stands in the side panel, and the menu stays live
          (crowd flow-1028-223505: Nino at 1920 could not press «Me» with a phrase open) */}
      {/* newdesign4 66 lost-open is a whole screen with its own rail at every width: the feed under it is hidden, or the
          notice stood below the feed, off screen (back-walk LO 15.11: lost-text at y 992 of 844 at 390) */}
      {/* data-nd4-id: which state of the feed this is, the name of the shot for the walks */}
      <RwScreen name="feed" title={say("app.tab.feed")} tab="feed" onTab={onTab} aside={phraseOpen && desk ? phrase : undefined} asideLabel={phraseOpen && desk ? label("web.card.phrase") : undefined}
        data-nd4-id={state === "loading" ? "feed-loading" : state === "failed" ? "feed-error" : quiet ? "feed-empty"
          : searching ? "feed-search" : gone?.why === "blocked" ? "feed-blocked" : gone?.why === "hidden" && undoing ? "feed-hidden" : undefined}
        inert={card && !desk ? true : undefined} hidden={lostOpen ? true : undefined}>
            <div className="rw-feed-head" data-testid="feed-head">
              {likesTab ? (
                <Top title={say("app.likes.title")} onBack={() => setLikesTab(false)} backLabel={say("app.feed.phrases")} backTestid="likes-back">
                  <span className="rw-lbl" data-testid="likes-count">{likesCount}</span>
                  <Round kind="help" label={say("app.help.label")} onClick={likesHelp} data-testid="likes-help" />
                </Top>
              ) : query === null ? (
                <Top>
                  <Place note={radiusText(radius)} aria-label={say("app.feed.place_radius", { r: radiusText(radius) })} onClick={radiusSheet} data-testid="radius-open" data-coach="place"><span data-testid="feed-where">{placeName}</span></Place>
                  <Round icon="hand" label={say("app.likes.title")} aria-pressed={likesTab} onClick={() => (desk ? setLikesTab(!likesOn) : onLikes?.())} data-testid="seg-likes" />
                  <Round icon="search" label={say("app.feed.search")} aria-expanded={false} onClick={() => setQuery("")} data-testid="search-open" />
                  <Round icon="more" label={say("app.feed.menu")} onClick={() => openSheet("menu", <FeedMenu onClose={closeSheet} onLikes={onLikes && (() => { closeSheet(); onLikes(); })} onNewTable={onNewTable && (() => { closeSheet(); onNewTable(); })} onPlace={onPlace && (() => { closeSheet(); onPlace(); })} />)} data-testid="feed-more" />
                  <Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="feed-help" />
                </Top>
              ) : (
                <FeedSearchRow q={query} onQ={setQuery} label={say("app.feed.search")} closeText={say("app.feed.search_cancel")} onClose={() => setQuery(null)}
                  counted={searching && state === "ready" && rows.length > 0} count={say("app.feed.search_count", { n: rows.length, r: radiusText(radius) })} />
              )}
              {step && <p className="rw-sub" role="status" data-testid="nearby" data-step={step}>{say(stepKey(step))}</p>}
              {drawing === "phone" && up && query === null && !likesTab && <FeedKinds topic={topic} onPick={pickTopic} />}
            </div>
            <Fill className="k-feed-panel" ref={setPanel}>
              {likesTab ? <LikesBody client={client} onGo={() => setLikesTab(false)} onCount={setLikesCount} /> : <>
              {undoError && <p className="rw-bad" role="alert" data-testid="hidden-undo-error">{undoError}</p>}
              {note && <p className="rw-sub" role="status" data-testid="like-note">{note}</p>}
              {state === "failed" && (
                <FeedOffline title={say("app.feed.err_title")} body={say("app.feed.err_body")} note={say("app.feed.err_auto")} retryLabel={say("app.feed.retry")} onRetry={() => void load()} />
              )}
              {state === "ready" && widened !== null && rows.length > 0 && (() => { const w = radiusWord(widened); return (
                <p className="rw-sub" role="status" data-testid="feed-widened" data-radius={widened}>{say("app.feed.widened", { r: say(w.key, { n: w.n }) })}</p>
              ); })()}
              {state === "ready" && searching && rows.length === 0 && <p className="rw-lead rw-feed-line" role="status" data-testid="search-none">{say("app.feed.search_none")}</p>}
              {quiet && (
                <FeedQuiet title={say("app.feed.quiet_title")} body={say("app.feed.quiet_body", { r: radiusText(radius) })}
                  sayLabel={say("app.feed.quiet_say")} onSay={onCompose ? () => onCompose(radius) : undefined}
                  widerLabel={widerTo ? say("app.feed.quiet_wider", { r: radiusText(widerTo) }) : undefined} onWider={widerTo ? () => setRadius(widerTo) : undefined} ad={adFor("quiet-feed")} />
              )}
              {state !== "failed" && (rows.length > 0 || (sent && !searching)) && (
                <Tiles data-testid="cards" data-in={entering ? "" : undefined}>
                  {sent && !searching && <OwnTile key="sent" id={sent.id} text={sent.text} checking={sent.state === "checking"} left={sent.id ? leftOf(sent.id) : null}
                    likes={items.find((c) => c.id === sent.id)?.like_count} onOpen={() => openCard(sentKey!)} />}
                  {withAd(rows, ADS_ON).map((r) => (r === null
                    ? <div key="ad-native"><AdNative sponsored={say("app.ad.sponsored")} slot={say("app.ad.slot")} text={say("app.ad.native_text")} note={say("app.ad.native_note")} /></div>
                    : r.tone === null
                      ? <TableTile key={r.card.id} card={r.card} onOpen={onTable && (() => onTable(r.card.id))} />
                      : opensOwnPhrase(r.card.id, r.card, own, null)
                        ? <OwnTile key={r.card.id} id={r.card.id} testid="card" text={r.card.text} lang={langOf(r.card.lang)} left={leftOf(r.card.id)} likes={r.card.like_count} onOpen={() => openCard(r.card.id)} />
                        : <Tile key={r.card.id} card={r.card} on={desk && opened === r.card.id} busy={liking === r.card.id} onOpen={() => openCard(r.card.id)} onLike={() => void likeFromTile(r.card)} />
                  ))}
                </Tiles>
              )}
              {skeleton && <Ghosts more={rows.length > 0} />}
              {/* newdesign4 277: under the found phrases, the ad slot (behind the flag) and that search sees only live phrases */}
              {searching && state === "ready" && rows.length > 0 && <FeedSearchFoot ad={<AdSlot ad={adFor("search-results")} />} note={say("app.feed.search_live_only")} />}
              </>}
            </Fill>
            {!likesTab && next && state !== "failed" && rows.length > 0 && (
              <Foot className="rw-feed-more"><Button kind="soft" fit wait={state === "loading"} onClick={() => void load(next)} data-testid="more">{say("app.feed.more_cards")}</Button></Foot>
            )}
          {tour && <Tour steps={feedTourSteps()} onClose={() => { markTourSeen(FEED_TOUR); setTour(false); }} />}
          {gone?.why === "blocked" && <FeedBlocked text={say("app.feed.blocked_gone")} />}
          {gone?.why === "hidden" && undoing && <FeedHidden text={say("app.feed.hidden_gone")} undoText={say("app.feed.hidden_undo")} onUndo={bringBack} ms={`${UNDO_HIDE_MS}ms`} />}
        {onCompose && !likesTab && !quiet && (
          <Fab label={say("app.compose.title")} onClick={() => onCompose(radius)} data-testid="write" />
        )}
      </RwScreen>
      </Covered.Provider>
      {lostOpen && card && <LostOpen key={card.id} client={client} card={card} onBack={closeCard} onLike={like} onThanks={onCompose ? () => { closeCard(); onCompose(radius); } : undefined} />}
      {phraseOpen && !desk && phrase}
    </>
  );
}
