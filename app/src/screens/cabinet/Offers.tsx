// The advertiser's offers — tiles, a live one first, then what ran out or was hidden after complaints; a tile opens the offer's numbers — and
// the form for a new one with the card as a neighbour will see it. The web's cabinet (web/src/adv/Cabinet.tsx Offers, NewOffer) through the
// same calls (depth/core/cabinet.ts holds them and the readings: the offer's face, the end of a discount). The days, «Stop», «Edit» and the
// reply to a complaint have nothing on the node (BACKEND_GAPS 08.11) and are not drawn.
// T-090.11, the sheets cabinet-offers, cabinet-new-offer(-past, -far) of docs/design/canvas/redesign/src/offers.html, rw-offers.css.
import { type ReactNode, useEffect, useState } from "react";
import {
  clock, dayAhead, DISCOUNT_MAX_DAYS, discountEnd, endProblem, inOrder, momentIn, OFFER_TEXT_MAX, type Offer, offerFace, type OfferFace, offers, publish,
  type Refusal, refusalMessage, type Venue, venues,
} from "@sdk/cabinet.ts";
import { label, say, sayCount, LANG } from "../../i18n";
import { Button, Card, Field, Foot, Ico, Life, nth, Orb, Row } from "../../rw";
import { Bad } from "../me/look";
import { CabScreen, DayField, Pills, type Ways } from "./parts";

const notTaken = (status: number) => say("web.cabinet.notTaken", { status });

/** An offer's card as the feed shows it: whose, the discount and the words, for whom and when, how long. `left`: of its life, 0…1. */
function Seen({ venue, from, text, when, left, until, testid, status, children }: { venue?: string; from?: string; text: string; when?: string; left: number; until: string; testid?: string; status?: string; children?: ReactNode }) {
  return (
    <article className="rw-offers-see" data-testid={testid} data-status={status}>
      {venue && <p className="rw-offers-whose"><Ico name="offer" size={20} /><span>{venue}{from && <small> · {from}</small>}</span></p>}
      <p className="rw-say">{text}</p>
      {when && <p className="rw-sub">{when}</p>}
      {until && <Life left={left}>{until}</Life>}
      {children}
    </article>
  );
}
const lifeOf = (o: Offer): number => {
  const from = Date.parse(o.published_at), to = Date.parse(o.discount_until);
  return o.status === "active" && to > from ? (to - Date.now()) / (to - from) : 0;
};

/** What the node counts of an offer: the link's visits, the complaints, the venue's circle; under them its card and its link. */
function Numbers({ offer, face, circle, aside }: { offer: Offer; face: OfferFace; circle?: number; aside?: boolean }) {
  return (
    <>
      <div className="rw-offers-nums">
        <p className="rw-offers-num"><b data-testid={aside ? undefined : "stat-a"}>{String(face.visits)}</b><small>{say("app.cabinet.visits")}</small></p>
        <p className="rw-offers-num" data-many={face.many ? "" : undefined}><b data-testid={aside ? undefined : "stat-b"}>{String(face.complaints)}</b><small>{say("app.cabinet.complaints")}</small></p>
        <p className="rw-offers-num"><b>{circle ? say("app.cabinet.metres", { m: circle }) : "—"}</b><small>{say("app.cabinet.radius")}</small></p>
      </div>
      <Seen venue={face.venue || say("app.cabinet.offer")} text={`${face.big} · ${face.text}`} when={offer.conditions ?? undefined} left={lifeOf(offer)} until={face.live ? say("app.cabinet.until", { time: face.until }) : ""}
        testid={aside ? undefined : "adv-offer"} status={face.live ? "active" : "expired"}>
        {!face.live && (
          <>
            <p className="rw-offers-state"><Ico name="clock" size={16} />{label("web.cabinet.offerExpired")}</p>
            <p className="rw-sub">{say("app.cabinet.visits")} <b data-testid={aside ? undefined : "adv-offer-visits"}>{face.visits}</b> · {say("app.cabinet.complaints")} <b data-bad={face.many ? "yes" : undefined} data-testid={aside ? undefined : "adv-offer-complaints"}>{face.complaints}</b></p>
          </>
        )}
      </Seen>
      {offer.external_url && <div className="rw-offers-rows"><Row icon="link" title={offer.external_url} data-testid={aside ? undefined : "offer-url"} /></div>}
      <p className="rw-sub rw-offers-last">{say("app.cabinet.stats_note")}</p>
    </>
  );
}

export function Offers({ ways }: { ways: Ways }) {
  const [rows, setRows] = useState<Offer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const [places, setPlaces] = useState<ReadonlyMap<string, number>>(new Map());
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    void offers().then((a) => (a.status === 200 ? setRows(inOrder(a.body!.items)) : setError(notTaken(a.status)))).catch(() => setError(notTaken(0)));
    void venues().then((a) => {
      if (a.status !== 200) return;
      setNames(new Map(a.body!.items.map((v) => [v.id, v.name])));
      setPlaces(new Map(a.body!.items.flatMap((v) => (v.place ? [[v.id, v.place.area_radius] as const] : []))));
    }).catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows?.find((o) => o.id === pick) ?? null;
  // «Offers» of the menu leads from an offer back to the list
  const inside: Ways = { ...ways, onOffers: () => setPick(null) };
  if (shown) {
    const face = offerFace(shown, names), named = `${face.big} ${face.text}`;
    // an offer the complaints hid (the node's «hidden»): why, in the node's terms, and «Change»
    if (shown.status === "hidden") {
      return (
        <CabScreen name="cabinet-offer-stopped" title={say("app.cabinet.stopped_title")} note={face.venue} at="offers" ways={inside} onBack={() => setPick(null)} fill={{ col: true, mid: true }} data-status="hidden"
          foot={<Foot col><Button icon="pen" onClick={ways.onNew} data-testid="offer-change">{say("app.cabinet.stopped_change")}</Button></Foot>}>
          <Card className="rw-rise"><p className="rw-say">{named}</p>{shown.conditions && <p className="rw-sub">{shown.conditions}</p>}</Card>
          <Card on className="rw-rise" style={nth(1)} data-testid="stopped-why">
            <p className="rw-line"><span className="rw-ink"><Ico name="alert" size={28} /></span><b className="rw-h2 rw-grow">{say("app.cabinet.stopped_why")}</b></p>
            <p className="rw-lead">{say("app.cabinet.stopped_text")}</p>
          </Card>
        </CabScreen>
      );
    }
    return (
      <CabScreen name="cabinet-offer-stats" title={named} note={say("app.cabinet.offer_tag", { venue: face.venue })} at="offers" ways={inside} onBack={() => setPick(null)} fill={{ col: true, mid: true }} data-status={face.live ? "active" : "expired"}>
        <Card className="rw-rise"><Numbers offer={shown} face={face} circle={places.get(shown.venue_id)} /></Card>
      </CabScreen>
    );
  }
  // the panel of the wide screens: the first of the list, a live one if there is any; a tap on any tile opens that offer
  const beside = rows?.find((o) => o.status !== "hidden"), besideFace = beside && offerFace(beside, names);
  return (
    <CabScreen name="cabinet-offers" title={say("app.cabinet.offers_title")} at="offers" list ways={inside} fill={{ className: "rw-offers-fill" }} sideLabel={say("app.cabinet.offer")}
      side={beside && besideFace && <><h2 className="rw-h2">{`${besideFace.big} ${besideFace.text}`}</h2><p className="rw-lbl">{say("app.cabinet.offer_tag", { venue: besideFace.venue })}</p><Numbers offer={beside} face={besideFace} circle={places.get(beside.venue_id)} aside /></>}>
      <div className="rw-offers-list" role="group" aria-label={say("app.cabinet.offers_title")} data-testid="cab-grid">
        {rows?.map((o, i) => {
          const face = offerFace(o, names), status = face.live ? "active" : o.status === "hidden" ? "hidden" : "expired";
          return (
            <button key={o.id} type="button" className="rw-offers-offer rw-rise" style={nth(i)} data-on={o === beside ? "" : undefined} aria-pressed={o.id === pick} onClick={() => setPick(o.id)} data-testid="offer-tile" data-status={status}>
              <span className="rw-offers-sign-ico" data-live={face.live ? "" : undefined}><Ico name={face.live ? "offer" : status === "hidden" ? "hide" : "clock"} size={26} /></span>
              <span className="rw-offers-words">
                <b>{face.big}</b> <span className="rw-h3">{face.text}</span>
                <span className="rw-sub">{face.live ? `${say("app.cabinet.until", { time: face.until })} · ${sayCount("app.cabinet.visits_n", face.visits)}` : o.status === "hidden" ? say("app.cabinet.stopped_why") : label("web.cabinet.offerExpired")}</span>
              </span>
            </button>
          );
        })}
        <button type="button" className="rw-offers-offer rw-rise" data-add="" style={nth(rows?.length ?? 0)} onClick={ways.onNew} data-testid="offer-new">
          <span className="rw-offers-sign-ico"><Ico name="plus" size={26} /></span><span className="rw-offers-words"><span className="rw-h2">{say("app.cabinet.new_offer")}</span></span>
        </button>
      </div>
      <Bad error={error} />
    </CabScreen>
  );
}

// A new offer: the pills are the node's discount_value (what kind) and its conditions (for whom, when), «Send for check» publishes. The venue
// (when there are several) is one more row of pills; the promo code and the link sit behind «Terms, promo code, link».
export const OFFER_KINDS = ["minus10", "minus15", "minus20", "two_for_one", "gift"] as const;
export const OFFER_FOR = ["one", "two", "group"] as const;
export const OFFER_WHEN = ["now", "today", "weekdays", "weekends"] as const;

/** The line of what is wrong with the day comes in sight: in a language with longer words it stands below the fold of a phone. */
const inSight = (line: HTMLElement | null) => line?.scrollIntoView?.({ block: "center" });

export function NewOffer({ ways }: { ways: Ways }) {
  const [rows, setRows] = useState<Venue[] | null>(null);
  const [venue, setVenue] = useState("");
  const [text, setText] = useState("");
  const [kind, setKind] = useState<(typeof OFFER_KINDS)[number]>("minus15");
  const [who, setWho] = useState<(typeof OFFER_FOR)[number] | null>(null);
  const [when, setWhen] = useState<(typeof OFFER_WHEN)[number] | null>(null);
  const [day, setDay] = useState(() => dayAhead(7));
  const [more, setMore] = useState(false);
  const [promo, setPromo] = useState("");
  const [url, setUrl] = useState("");
  const [done, setDone] = useState<Offer | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void venues().then((a) => {
      const verified = a.status === 200 ? a.body!.items.filter((v) => v.verification_status === "verified") : [];
      setRows(verified);
      if (verified[0]) setVenue(verified[0].id);
    }).catch(() => setRows([]));
  }, []);
  const problem = endProblem(day);
  const discount = say(`app.cabinet.kind.${kind}`);
  const conditions = [who && say(`app.cabinet.for.${who}`), when && say(`app.cabinet.when.${when}`)].filter(Boolean).join(" · ");
  const ready = venue !== "" && text.trim() !== "" && problem === null && !busy;
  const end = discountEnd(day);
  const at = rows?.find((v) => v.id === venue);
  async function go() {
    if (!ready || !end) return;
    setBusy(true);
    setRefused(null);
    try {
      const answer = await publish({
        venue_id: venue, offer_text: text.trim(), discount_value: discount, discount_until: end.toISOString(),
        ...(conditions ? { conditions } : {}),
        ...(promo.trim() ? { promo_code: promo.trim() } : {}),
        ...(url.trim() ? { external_url: url.trim() } : {}),
      });
      if (answer.status === 201) return setDone(answer.body as Offer);
      const error = (answer.body as Refusal | null)?.error;
      setRefused(error?.reason === "duplicate" ? say("web.cabinet.duplicate") : refusalMessage(answer) ?? notTaken(answer.status));
    } catch {
      setRefused(notTaken(0));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <CabScreen name="cabinet-published" title={say("web.cabinet.published")} at="offers" ways={ways} fill={{ col: true, mid: true }}
        foot={<Foot col><Button icon="offer" onClick={ways.onOffers} data-testid="offer-to-list">{say("app.cabinet.my_offers")}</Button></Foot>}>
        <Card className="rw-center rw-offers-said rw-rise">
          <Orb hero icon="check" />
          <p className="rw-lead" data-testid="offer-published">{say("web.cabinet.publishedNote")}</p>
          {done.external_url && <p className="rw-h3" data-testid="offer-published-link">{say("web.cabinet.link", { link: done.link.replace(/^https:\/\//, "") })}</p>}
          <p className="rw-sub">{say("web.cabinet.cardLives", { until: momentIn(LANG, done.discount_until) })} {say("web.cabinet.noEdit")}</p>
        </Card>
      </CabScreen>
    );
  }

  const until = end ? say("app.cabinet.until", { time: clock(end.toISOString()) }) : "";
  const words = text.trim() ? `${discount} · ${text.trim()}` : discount;
  // the card as a neighbour will see it: over the form on a phone; from 820 in the panel, with a phrase beside it
  const preview = (
    <>
      <p className="rw-line" data-gap="8"><span className="rw-ink"><Ico name="eye" size={20} /></span><b className="rw-h3">{say("app.cabinet.preview_live")}</b></p>
      <Seen venue={at?.name || say("app.cabinet.offer")} from={at?.place ? say("app.cabinet.circle", { m: at.place.area_radius }) : undefined} text={words} when={conditions} left={1} until={until} testid="offer-preview-card" />
      <p className="rw-lbl">{say("rw.offers.beside")}</p>
      <article className="rw-offers-see" aria-hidden="true"><p className="rw-say">{say("rw.offers.sample")}</p><p className="rw-line"><Life left={0.7}>{say("app.cabinet.metres", { m: 200 })}</Life><span className="rw-likes"><Ico name="hand" size={20} />2</span></p></article>
      <p className="rw-sub rw-offers-last">{say("app.cabinet.lives")}</p>
    </>
  );
  return (
    <CabScreen name="cabinet-new-offer" title={say("app.cabinet.new_offer")} note={at?.name} at="offers" ways={ways} onBack={ways.onOffers} fill={{ className: "rw-offers-form" }}
      side={preview} sideLabel={say("app.cabinet.preview_live")} sideFirst sideClass="rw-offers-preview"
      foot={<>
        <p className="rw-sub rw-offers-mid">{say("app.cabinet.offer_note")}</p>
        <Foot><Button icon="send" wait={busy} off={!ready} onClick={() => void go()} data-testid="offer-publish">{say("app.cabinet.send_check")}</Button></Foot>
      </>}
      phone={
        <article className="rw-offers-see" data-testid="offer-preview-card">
          <p className="rw-lbl">{say("app.cabinet.preview_live")}</p><p className="rw-say">{words}</p><Life left={1}>{[conditions, until].filter(Boolean).join(" · ")}</Life>
        </article>
      }>
      <label className="rw-offers-text">
        <span className="rw-lbl">{label("web.cabinet.field.text")}</span>
        <textarea rows={1} value={text} onChange={(e) => setText(e.target.value.replace(/\s*\n\s*/g, " ").slice(0, OFFER_TEXT_MAX))} data-testid="offer-text" />
        <span className="rw-lbl rw-end" data-testid="offer-left">{`${text.length} / ${OFFER_TEXT_MAX}`}</span>
      </label>
      {rows !== null && rows.length === 0 && <p className="rw-sub" data-testid="offer-no-venue">{say("web.cabinet.noVenue")}</p>}
      {rows !== null && rows.length > 1 && <Pills name={label("web.cabinet.field.venue")} value={venue} onPick={setVenue} testid="offer-venue" all={rows.map((v) => ({ value: v.id, text: v.name, testid: "offer-venue-chip" }))} />}
      <Pills name={label("app.cabinet.kind_label")} value={kind} onPick={setKind} all={OFFER_KINDS.map((v) => ({ value: v, text: say(`app.cabinet.kind.${v}`), testid: `offer-kind-${v}` }))} />
      <Pills name={label("app.cabinet.for_label")} value={who} onPick={(v) => setWho(v === who ? null : v)} all={OFFER_FOR.map((v) => ({ value: v, text: say(`app.cabinet.for.${v}`), testid: `offer-for-${v}` }))} />
      <Pills name={label("app.cabinet.when_label")} value={when} onPick={(v) => setWhen(v === when ? null : v)} all={OFFER_WHEN.map((v) => ({ value: v, text: say(`app.cabinet.when.${v}`), testid: `offer-when-${v}` }))} />
      <DayField text={label("web.cabinet.field.discountTo")} value={day} min={dayAhead(0)} max={dayAhead(DISCOUNT_MAX_DAYS)} bad={problem !== null} describedBy={problem ? "offer-day-problem" : undefined} onChange={setDay} testid="offer-until" />
      {problem && <p id="offer-day-problem" ref={inSight} className="rw-offers-err" role="alert" data-state={problem} data-testid="offer-lives"><Ico name="alert" size={20} />{problem === "past" ? say("app.cabinet.day_past") : label("web.cabinet.within90")}</p>}
      <button type="button" className="rw-offers-more" aria-expanded={more} onClick={() => setMore(!more)} data-testid="offer-more">
        <Ico name="link" /><span className="rw-grow">{say("app.cabinet.more")}{!more && (url.trim() || promo.trim()) && <small>{[promo.trim(), url.trim()].filter(Boolean).join(" · ")}</small>}</span><Ico name={more ? "down" : "chev"} size={18} />
      </button>
      {more && (
        <>
          <Field label={label("web.cabinet.field.promo")} icon="offer" maxLength={64} autoComplete="off" value={promo} onChange={setPromo} data-testid="offer-promo" />
          <Field label={label("web.cabinet.field.url")} icon="link" autoComplete="off" hint={say("web.cabinet.noShorteners")} value={url} onChange={setUrl} data-testid="offer-url" />
        </>
      )}
      <Bad error={refused && say("web.cabinet.refused", { reason: refused })} />
    </CabScreen>
  );
}
