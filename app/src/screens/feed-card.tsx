// The phrase card and what hangs on it, in the redesign (docs/design/canvas/redesign/src/feed.html): the tiles of the feed (a phrase, one's own,
// a lost one, an offer, a table), the phrase opened (feed-card, feed-liked, both liked; its pieces are card-parts.tsx), its «…» as a sheet
// (hide, notice, block the author). The calls are the SDK's: client.like / hide / blockByPhrase /
// request("POST", "/report"), as the web's useCard makes them. The same testids as the web's where it has them:
// card, offer, text, mode, like, more, hide, notice, block.
import { type FormEvent, useEffect, useLayoutEffect, useState } from "react";
import { Said } from "../shell/failed";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, LANG, say, sayCount } from "../i18n";
import { Tour } from "../shell/Tour";
import type { TourStep } from "../shell/tour-logic";
import { useLayers } from "../shell/layers";
import { useMinWidth } from "../shell/useMinWidth";
import { Area, Badge, Button, Card, Check, Chip, Chips, Foot, Ico, Life, Line, List, Orb, Round, Row, Say, saySize, SheetIn, Stack, TileFoot } from "../rw";
import { Offer } from "./Offer";
import { InPane } from "./me/parts";
import { gameIcon, lineOf } from "./tables/table-row";
import { gameOfTable } from "@sdk/new_table.ts";
import { type FeedCard, langOf, type LikeOutcome, matchOf, offerLabel, offerReportUrl, peerName, tileFade, tileMetres, UNDO_HIDE_MS } from "./feed-logic";
import { storedPlace } from "../place";
import { distanceWord } from "./talks/talks-logic";
import { CardBothLine, CardBothTalk, CardChips, CardHand, CardHandLit, CardHead, CardNote, CardPhrase, Middle, OfferChips, OfferFoot, OfferPanel, Opened } from "./card-parts";

const modeWord = (mode: string): string => {
  const key = `web.mode.${mode}`;
  const word = say(key);
  return word === key ? mode : word;
};

function languageIn(lang: string | undefined): string | undefined {
  const l = langOf(lang);
  if (!l) return undefined;
  try {
    const name = new Intl.DisplayNames([LANG], { type: "language" }).of(l);
    return name && name.toLowerCase() !== l.toLowerCase() ? name : undefined;
  } catch { return undefined; }
}

/** The like's outcome in words; null while there is none. */
export function likeLine(o: LikeOutcome | null): string | null {
  if (!o) return null;
  if (o.state === "matched") return say("web.card.matched");
  if (o.state === "liked") return say("web.card.liked");
  if (o.cause === "stepped_away") return say("away.line");
  if (o.cause === "rapid") return say("write.rapid");
  return say("app.feed.like_other", { status: o.status });
}

/** The mode's icon on the open card. */
const MODE_ICON: Record<string, string> = { alone: "alone", company: "friends", friends: "friends", party: "party" };

/** How many columns the list has: the CSS says (--fd-cols in tokens/wide.css), the page follows it as the window changes. */
export function useColumns(ref: { current: HTMLElement | null }): number {
  const [n, setN] = useState(2);
  useLayoutEffect(() => {
    const read = () => {
      if (!ref.current) return;
      const v = parseInt(getComputedStyle(ref.current).getPropertyValue("--fd-cols"), 10);
      setN(v >= 1 ? v : 2);   // the prototype's two columns unless the wide layout says more
    };
    read();
    addEventListener("resize", read);
    return () => removeEventListener("resize", read);
  }, [ref]);
  return n;
}

/** The words of a tile are its button; rw-feed.css spreads its place over the whole tile, so what else the tile holds is read apart. */
function Words({ text, lang, onOpen, testid = "card-open" }: { text: string; lang?: string; onOpen: () => void; testid?: string }) {
  return <button type="button" className="rw-say rw-feed-open" data-size={saySize(text)} lang={lang} onClick={onOpen} data-testid={testid}>{text}</button>;
}
const Likes = ({ n }: { n: number }) => <><span className="sr-only">{say("app.feed.likes_n", { n })}</span><span aria-hidden="true">{n}</span></>;
const Lit = () => <span className="rw-feed-lit" role="img" aria-label={say("app.feed.you_liked")} data-testid="liked-mark"><Ico name="hand" size={18} /></span>;

/** A phrase in the feed (sheet feed-cards): the words, «fades soon» and the likes under them. How far it is, the open card says. `on`: open beside. */
export function Tile({ card, on, busy, onOpen, onLike }: { card: FeedCard; on?: boolean; busy: boolean; onOpen: () => void; onLike: () => void }) {
  if (card.offer) return <OfferTile card={card} on={on} busy={busy} onOpen={onOpen} onLike={onLike} />;
  // 64 «Lost», 65 «Found» (db/096): the mark over the words. The feed does not carry the seen marks (relay/node/src/routes/feed.ts): the open card reads them (LostOpen)
  if (card.kind === "lost" || card.kind === "stray") {
    return (
      <div className="rw-tile" data-testid="card" data-id={card.id} data-kind="lost">
        <Badge icon={card.kind === "stray" ? "check" : "alert"}>{say(card.kind === "stray" ? "app.feed.stray_badge" : "app.feed.lost_badge")}</Badge>
        <Words text={card.text} lang={langOf(card.lang)} onOpen={onOpen} />
      </div>
    );
  }
  const liked = card.liked === true;
  return (
    <div className="rw-tile" data-testid="card" data-id={card.id} data-on={on ? "" : undefined}>
      <Words text={card.text} lang={langOf(card.lang)} onOpen={onOpen} />
      {(card.soon || liked || card.like_count > 0) && (
        <TileFoot likes={!liked && card.like_count > 0 ? <Likes n={card.like_count} /> : undefined}>{card.soon && <span>{say("app.feed.fades_soon")}</span>}{liked && <Lit />}</TileFoot>
      )}
    </div>
  );
}

/** One's own phrase (sheets feed-sent, my-phrase): «yours · here» over the words, what is left of it and the likes under; `checking`: the queue reads it first (screen 36). */
export function OwnTile({ id, text, lang, checking, left, likes = 0, testid = "sent", onOpen }: { id?: string; text: string; lang?: string; checking?: boolean; left?: number | null; likes?: number; testid?: string; onOpen: () => void }) {
  return (
    <div className="rw-tile" data-on="" data-testid={testid} data-id={id} data-state={checking ? "checking" : undefined}>
      <p className="rw-lbl rw-ink rw-feed-tag" data-testid="sent-status">{say(checking ? "app.my.checking" : "app.my.tag")}</p>
      <Words text={text} lang={lang} onOpen={onOpen} />
      {!checking && (typeof left === "number" || likes > 0) && <TileFoot likes={likes > 0 ? <Likes n={likes} /> : undefined}>{typeof left === "number" && <Life left={left} wide />}</TileFoot>}
    </div>
  );
}

/** An offer among the phrases: the discount and whose it is. A neighbour's phrase with a discount is liked right here. */
function OfferTile({ card, on, busy, onOpen, onLike }: { card: FeedCard; on?: boolean; busy: boolean; onOpen: () => void; onLike: () => void }) {
  const offer = card.offer;
  // A venue's offer is no feed message: no count, no mode, and nothing to like (relay/node/src/routes/feed.ts venueOffers); its round button opens the card.
  const isVenue = card.kind === "offer";
  return (
    <div className="rw-tile" data-testid="card" data-id={card.id} data-on={on ? "" : undefined} data-accent="">
      <Line gap={8} wrap><Badge icon="offer"><span data-testid="offer">{offerLabel(offer?.discount_value ?? "")}</span></Badge><span className="rw-lbl">{isVenue ? offer?.venue_name ?? "" : say("app.feed.in_n", { n: card.like_count })}</span></Line>
      <Words text={card.text} lang={langOf(card.lang)} onOpen={onOpen} />
      <TileFoot>
        <span className="rw-grow" data-testid="mode">{isVenue ? "" : modeWord(card.mode)}{card.liked ? ` · ${say("app.feed.you_too")}` : ""}{card.farther_than_asked ? ` · ${say("app.feed.farther")}` : ""}</span>
        <Round icon={isVenue ? "chev" : "hand"} className="rw-feed-like" label={isVenue ? label("web.card.phrase") : say("web.card.like")} aria-pressed={isVenue ? undefined : card.liked === true} disabled={busy || card.liked === true}
          onClick={isVenue ? onOpen : onLike} data-testid="tile-like" data-lit={card.liked ? "" : undefined} />
      </TileFoot>
    </div>
  );
}

/** A table between the phrases: the game's face, the free seats, the name, who sits and who watches. */
export function TableTile({ card, onOpen }: { card: FeedCard; onOpen?: () => void }) {
  const line = lineOf(card as never);
  const game = gameOfTable(card.game ?? "", card.set);
  const free = typeof card.free_seats === "number" ? card.free_seats : 0;
  return (
    <div className="rw-tile" data-testid="table-card" data-id={card.id}>
      <span className="rw-feed-game"><span className="rw-feed-face" aria-hidden="true"><Ico name={game ? gameIcon(game.id) : "tables"} size={26} /></span>{free > 0 && <Badge>{sayCount("app.nt.seats", free)}</Badge>}</span>
      <button type="button" className="rw-h3 rw-feed-open" onClick={onOpen} disabled={!onOpen}>{line.title}</button>
      <span className="rw-sub">{line.meta}</span>
    </div>
  );
}

/** HELP_tours.md «Фраза» (newdesign4 55): the hand, the marks, «…». */
export const cardTourSteps = (): TourStep[] => [1, 2, 3].map((n) => ({ target: ["like", "card-likes", "more-menu"][n - 1], round: n !== 2, title: say(`app.tour.card.${n}.title`), text: say(`app.tour.card.${n}.text`) }));

/** Someone's phrase opened: over the feed on a phone and a tablet, in the feed's side panel at 1440. */
export function CardScreen({ client, card, onTalk, onBack, onGone, onLike, onUnlike, needPhrase = false, onSay, tour, setTour }: {
  client: Client;
  card: FeedCard;
  /** newdesign4 55: «?» rings the hand, the marks, «…» in turn (HELP_tours.md «Фраза»). The feed holds it: a window turned across 1440 draws this
   *  card anew in the other place, and the help stays open. */
  tour: boolean; setTour: (on: boolean) => void;
  /** «Open talk» of the matched card (w1_card-matched): the talk with this neighbour, by the match's id. */
  onTalk?: (matchId?: string) => void;
  onBack: () => void;
  onGone: (why: "hidden" | "blocked", id: string, handle?: string) => void;
  onLike: (card: FeedCard) => Promise<LikeOutcome>;
  /** card-in «Take back»: true once the node took the like back. */
  onUnlike?: (card: FeedCard) => Promise<boolean>;
  /** card-need: no live phrase of one's own, so «I'm in» would be refused; the card offers to say one first. */
  needPhrase?: boolean;
  /** «say one»: opens the composer */
  onSay?: () => void;
}) {
  const desk = useMinWidth("--bp-desktop");
  // offer-exit.svg: the offer's own link opens its exit (Offer.tsx) in place of the card; the code as the web reads it (web useCard.ts)
  const [exit, setExit] = useState<string | null>(null);
  const link = card.offer?.redirect && !card.offer.redirect_disabled ? card.offer.redirect.split("/o/").pop()?.split("/")[0] ?? null : null;
  const { open } = useLayers();
  // Opened on a card the node already marks matched (feed row match_id): the same state a like's answer leaves, so card-both stands after a reload (screen 52, owner 02.11.2026).
  const [outcome, setOutcome] = useState<LikeOutcome | null>(() => matchOf(card));
  const [busy, setBusy] = useState(false);
  const lit = card.liked === true || (outcome !== null && outcome.state !== "refused");
  const language = languageIn(card.lang);
  const line = likeLine(outcome);
  // Both in (w1_card-matched): the note names the one who is in too; the like's answer holds the match's id, the inbox holds its name.
  const matched = outcome?.state === "matched";
  const [peer, setPeer] = useState<string | null>(null);
  useEffect(() => {
    if (outcome?.state !== "matched") return;
    let live = true;
    client.inbox().then((rows) => { if (live) setPeer(peerName(rows, outcome.matchId)); }).catch(() => {});
    return () => { live = false; };
  }, [outcome, client]);
  async function like() {
    setBusy(true);
    try { setOutcome(await onLike(card)); } finally { setBusy(false); }
  }
  async function unlike() {
    if (!onUnlike) return;
    setBusy(true);
    try { if (await onUnlike(card)) setOutcome(null); } finally { setBusy(false); }
  }
  // card-need: not liked, not matched, and no phrase of one's own alive
  const need = needPhrase && !lit && !matched && card.kind !== "offer";
  const count = card.like_count + (lit && !card.liked ? 1 : 0);
  if (exit) {
    const page = <Offer code={exit} client={client} onBack={() => setExit(null)} />;
    // at the desktop the exit stands in the card's pane, as Me's sub-pages do (offer-exit.svg)
    return desk ? <div className="k-me-pane" data-testid="offer-pane"><InPane.Provider value={true}>{page}</InPane.Provider></div> : page;
  }
  // how far an offer is: measured here from my place to its published centre (feed-logic.ts tileMetres), none without a chosen place; a phrase says no distance (owner 13.12)
  const metres = tileMetres(card, storedPlace());
  const far = metres === null ? null : distanceWord(metres);
  const dist = far ? say(far.key, { n: far.n }) : "";
  const fades = { fade: tileFade(card), fadeText: say(card.soon ? "app.feed.fades_soon" : "app.feed.fades") };
  const openMore = () => open("card-more", <MoreSheet client={client} card={card} onGone={onGone} />);
  // Screen 62: a venue's offer has no hand (owner 29.11, question 22: «Say it with this offer» removed); liked and both-in stay the phrase card's.
  // A neighbour's phrase with a discount also has card.offer (relay/node/src/routes/feed.ts): the panel and the chips show the discount, but no venue, and its hand stays «I'm in», or the match is lost.
  const offer = card.offer;
  const venueOffer = card.kind === "offer" && !!offer;
  const hand = matched
          ? <><CardBothLine line={peer ? `${say("app.card.both")} · ` : say("app.card.both")} name={peer ?? ""} /><CardBothTalk talkText={say("app.card.talk_open")} onTalk={() => onTalk?.(outcome.matchId)} /></>
          : lit
            ? <><CardNote testid="like-line" state={outcome?.state} text={line ?? say("web.card.liked")} /><CardHandLit label={say("app.card.take_back")} off={busy || !onUnlike} onUnlike={() => void unlike()} /></>
            : <>{line && <CardNote testid="like-line" state={outcome?.state} text={line} />}{venueOffer ? null : <><CardHand label={say("app.feed.im_in")} off={busy} onLike={need && onSay ? () => open("card-need", <NeedSheet onSay={() => onSay()} />) : () => void like()} />
              {/* screen 53, owner 29.11: «Write a phrase» stands on the card, no need to press the hand first */}
              {need && onSay && (<Button kind="soft" fit className="rw-feed-line" onClick={() => onSay()} data-testid="card-need-say">{say("app.card.need_say")}</Button>)}</>}</>;
  return (
    <Opened name="card" title={label("web.card.phrase")} pane={desk} data-id={card.id}>
      <CardHead backLabel={say("common.back")} onBack={onBack} moreLabel={say("web.card.more")} onMore={openMore} helpLabel={say("app.tour.help")} onHelp={() => setTour(true)} />
      <Middle>
        {offer ? <OfferPanel venue={venueOffer ? offer.venue_name ?? "" : ""} text={card.text} lang={langOf(card.lang)} conditions={[offer.conditions ? say("web.card.conditions", { conditions: offer.conditions }) : "", venueOffer && offer.promo_code ? say("app.card.promo", { code: offer.promo_code }) : ""].filter(Boolean).join(" · ")} {...fades} />
          : <CardPhrase text={card.text} lang={langOf(card.lang)} {...fades} />}
        {offer ? <OfferChips fromVenue={venueOffer ? say("app.card.from_venue") : modeWord(card.mode)} discount={offerLabel(offer.discount_value)} dist={dist} />
          : <CardChips likes={count} likesLabel={say("app.feed.likes_n", { n: count })} lit={lit} icon={MODE_ICON[card.mode] ?? "phrase"} mode={modeWord(card.mode)} language={language} />}
        {offer ? <OfferFoot linkLabel={say("app.offer.leaving")} onLink={link ? () => setExit(link) : undefined}>{hand}</OfferFoot> : hand}
      </Middle>
      {tour && <Tour steps={cardTourSteps()} onClose={() => setTour(false)} />}
    </Opened>
  );
}

/** Screen 53 `card-need`: the hand pressed with no phrase of one's own alive. */
function NeedSheet({ onSay }: { onSay: () => void }) {
  const { close } = useLayers();
  return (
    <SheetIn title={say("app.card.need_title")} onClose={close}>
      <p className="rw-feed-lines" data-testid="card-need">{say("app.card.need")}</p>
      <Foot>
        <Button kind="soft" onClick={close} data-testid="need-later">{say("app.card.need_later")}</Button>
        <Button onClick={() => { close(); onSay(); }} data-testid="need-say">{say("app.card.need_say")}</Button>
      </Foot>
    </SheetIn>
  );
}

type Panel = "menu" | "block" | "notice" | "noticed";
const NOTICE_WHY = ["spam", "rude", "unsafe", "else"] as const;
type NoticeWhy = (typeof NOTICE_WHY)[number];

/** Also screen 111's «…» over their phrase (MatchWaiting.tsx). «…» of the card in a sheet: Hide, Notice (Art. 16 DSA, as the web sends it), Block the author (asked twice). */
export function MoreSheet({ client, card, onGone }: { client: Client; card: FeedCard; onGone: (why: "hidden" | "blocked", id: string, handle?: string) => void }) {
  const { close } = useLayers();
  const [panel, setPanel] = useState<Panel>("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [why, setWhy] = useState<NoticeWhy | null>(null);
  const [bona, setBona] = useState(false);
  const [ref, setRef] = useState("");
  // A venue has no author to block: its third row is «no discount given», on the landing's report page (owner 02.11).
  const reportUrl = card.kind === "offer" ? offerReportUrl(card.id, card.offer?.redirect) : null;

  async function act(run: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await run(); } catch (e) { setError(failedLine(e)); } finally { setBusy(false); }
  }
  const hide = () => act(async () => { const handle = await client.hide(card.id); close(); onGone("hidden", card.id, handle); });
  const block = () => act(async () => { await client.blockByPhrase(card.id); close(); onGone("blocked", card.id); });
  const notice = (e: FormEvent) => {
    e.preventDefault();
    return act(async () => {
      // Sent unsigned: the notifier's identity is not attached to a notice (docs/dsa/SPEC_RU.md §6; web useCard sendNotice).
      const answer = await client.request<{ id?: string }>("POST", "/report", {
        target_kind: card.kind === "offer" ? "offer" : "feed_message", target_id: card.id, reason_text: [why && say(`app.notice.${why}`), reason.trim()].filter(Boolean).join(": "),
        notifier_name: null, notifier_email: null, bona_fide: true, lang: LANG, source: "app-card",
      }, false);
      if (answer.status !== 202 || !answer.body?.id) throw new Said(say("web.card.notice_refused", { status: answer.status }));
      // The archive's «Also block this neighbour» tick is left out (owner 11.11.2026): a signed block sent with the unsigned
      // notice would let the node pair them by phrase and time; blocking is the «…» menu's own action
      setRef(answer.body.id);
      setPanel("noticed");
    });
  }

  const failed = error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>;
  // screen 58 `notice-sent`: the complaint is taken, with its reference
  if (panel === "noticed") {
    return (
      <SheetIn title={label("web.card.notice")} onClose={close}>
        <Stack gap={16} center data-panel="noticed">
          <Orb icon="check" hero />
          <h3 className="rw-h1" data-testid="noticed">{say("app.card.noticed_head")}</h3>
          <p className="rw-lead" data-testid="noticed-lines">{say("app.card.noticed_ref", { ref })}<br />{say("app.card.noticed_next")}</p>
        </Stack>
        <Button onClick={close} data-testid="noticed-back">{say("app.card.noticed_back")}</Button>
      </SheetIn>
    );
  }
  // screen 57 `notice`: what's wrong as chips, the note optional, the good-faith tick the node asks (bona_fide, Art. 16 DSA), without the
  // archive's «Also block» (owner 11.11); sent once a reason and the tick are given
  if (panel === "notice") {
    return (
      <SheetIn title={label("web.card.notice")} onClose={close}>
        <form className="rw-stack" data-gap="16" data-testid="card-more" data-panel="notice" onSubmit={(e) => { if (!why || !bona) { e.preventDefault(); return; } void notice(e); }}>
          <Card><Say size="s">{card.text}</Say></Card>
          <Stack gap={8}>
            <p className="rw-lbl">{say("app.notice.what")}</p>
            <Chips label={say("app.notice.what")}>{NOTICE_WHY.map((w) => <Chip key={w} on={why === w} onClick={() => setWhy(w)} data-testid={`notice-${w}`}>{say(`app.notice.${w}`)}</Chip>)}</Chips>
          </Stack>
          <Area label={say("app.notice.note")} value={reason} onChange={setReason} rows={3} data-testid="notice-reason" />
          <Check checked={bona} onChange={setBona} data-testid="notice-bona">{say("web.card.notice_bona")}</Check>
          <p className="rw-sub">{say("app.notice.line_a")} {say("app.notice.line_b")}</p>
          {failed}
          <Foot>
            <Button kind="soft" onClick={() => setPanel("menu")} data-testid="notice-back">{say("common.back")}</Button>
            <Button type="submit" wait={busy} disabled={!why || !bona} data-testid="notice-send">{say("app.notice.send")}</Button>
          </Foot>
        </form>
      </SheetIn>
    );
  }
  if (panel === "block") {
    return (
      <SheetIn title={say("app.feed.block_author")} onClose={close}>
        <Stack gap={16} data-testid="card-more" data-panel="block">
          <Stack gap={16} center><Orb icon="block" ask /><p className="rw-lead">{say("web.card.block_warning")}</p></Stack>
          {failed}
          <Foot>
            <Button kind="soft" onClick={() => setPanel("menu")} data-testid="block-no">{say("web.card.block_no")}</Button>
            <Button kind="danger" wait={busy} onClick={() => void block()} data-testid="block-yes">{say("web.card.block_yes")}</Button>
          </Foot>
        </Stack>
      </SheetIn>
    );
  }
  return (
    <SheetIn title={label("web.card.phrase")} onClose={close} closeTestid="more-cancel">
      <List data-testid="card-more" data-panel="menu">
        <Row icon="hide" title={say("app.card.more_hide")} note={say("app.card.more_hide_sub", { n: UNDO_HIDE_MS / 1000 })} aria-disabled={busy || undefined} onClick={() => { if (!busy) void hide(); }} data-testid="hide" />
        <Row icon="flag" title={label("web.card.notice")} note={say("app.card.more_notice_sub")} go onClick={() => setPanel("notice")} data-testid="notice" />
        <Row icon="block" tone="danger" title={say(reportUrl ? "app.card.complain" : "app.feed.block_author")} note={say(reportUrl ? "app.card.complain_sub" : "app.card.more_block_sub")} go
          onClick={() => { if (!reportUrl) return setPanel("block"); window.open(reportUrl, "_blank", "noopener"); close(); }} data-testid="block" />
      </List>
      {failed}
    </SheetIn>
  );
}
