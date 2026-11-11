// w4_cabinet-offers and w4_cabinet-new-offer: the advertiser's offers — a live one as a coral card, an expired one
// as a line with its visits and complaints — and the form for a new one (text, discount, the day it ends, Preview).
// The web's cabinet (web/src/adv/Cabinet.tsx Offers, NewOffer) through the same calls (depth/core/cabinet.ts holds
// them and the readings: the offer's face, the end of a discount, the letters left). What the sheet does not draw
// is here in the sheet's own pieces: the terms, the promo code and the link behind "More", the last look
// ("what a neighbour will see") and "Published". Not drawn yet, so not here: the reply to a complaint.
import { type ReactNode, useEffect, useState } from "react";
import {
  clock, dayAhead, DISCOUNT_MAX_DAYS, discountEnd, discountLabel, endProblem, inOrder, OFFER_TEXT_MAX, type Offer, offerFace, type OfferFace, offers, publish,
  type Refusal, refusalMessage, textLeft, type Venue, venues,
} from "@sdk/cabinet.ts";
import { label, say, sayCount, LANG } from "../../i18n";
import { NdIcon } from "../../shell/NdIcon";
import { Field } from "../register-parts";
import { ErrorLine } from "../me/parts";
import { DayField, Frame } from "./parts";
import { momentIn } from "@sdk/cabinet.ts";
import { brand } from "@brand";
import { useDrawing } from "../../nd4/drawing";
import { CabChipScreen } from "../../nd4/screens/cab-chip.gen";
import { CabOfferTileScreen as OfferTile } from "../../nd4/screens/cab-offer-tile.gen";
import { CabOffersScreen } from "../../nd4/screens/cab-offers.gen";
import { CabOffersScreenTablet } from "../../nd4/screens/cab-offers-tablet.gen";
import { CabOffersScreenLaptop } from "../../nd4/screens/cab-offers-laptop.gen";
import { CabOfferStoppedScreen } from "../../nd4/screens/cab-offer-stopped.gen";
import { CabOfferStoppedScreenTablet } from "../../nd4/screens/cab-offer-stopped-tablet.gen";
import { CabOfferStoppedScreenLaptop } from "../../nd4/screens/cab-offer-stopped-laptop.gen";
import { CabOfferStatsScreen } from "../../nd4/screens/cab-offer-stats.gen";
import { CabOfferStatsScreenTablet } from "../../nd4/screens/cab-offer-stats-tablet.gen";
import { CabOfferStatsScreenLaptop } from "../../nd4/screens/cab-offer-stats-laptop.gen";
import { CabNewOfferScreen } from "../../nd4/screens/cab-new-offer.gen";
import { CabNewOfferScreenTablet } from "../../nd4/screens/cab-new-offer-tablet.gen";
import { CabNewOfferScreenLaptop } from "../../nd4/screens/cab-new-offer-laptop.gen";

const notTaken = (status: number) => say("web.cabinet.notTaken", { status });

function LiveOffer({ face, testid }: { face: OfferFace; testid?: string }) {
  return (
    <article className="k-tile" data-accent="" data-testid={testid} data-status="active">
      <div className="k-row">
        <span className="k-badge-white" aria-hidden="true"><NdIcon name="offer" /></span>
        <div className="k-stack k-row-text">
          <b className="k-row-name">{face.venue ? say("app.cabinet.offer_tag", { venue: face.venue }) : say("app.cabinet.offer")}</b>
          <span className="k-meta">{say("app.cabinet.until", { time: face.until })}</span>
        </div>
      </div>
      <p className="k-card-text" data-size="l">{face.big}</p>
      <p className="k-card-text">{face.text}</p>
    </article>
  );
}

function DoneOffer({ face }: { face: OfferFace }) {
  return (
    <article className="k-tile" data-testid="adv-offer" data-status="expired">
      <div className="k-row">
        <span className="k-badge k-badge-row" data-c="3" aria-hidden="true"><NdIcon name="offer" /></span>
        <h2 className="k-row-name k-row-text">{`${face.big} ${face.text}`}</h2>
        <span className="k-state">{label("web.cabinet.offerExpired")}</span>
      </div>
      <dl className="k-pairs">
        <div><dt>{say("app.cabinet.visits")}</dt><dd data-testid="adv-offer-visits">{face.visits}</dd></div>
        <div><dt>{say("app.cabinet.complaints")}</dt><dd data-bad={face.many ? "yes" : undefined} data-testid="adv-offer-complaints">{face.complaints}</dd></div>
      </dl>
    </article>
  );
}

// newdesign4 screen 156 from the archive at 390/820/1440: the offers as tiles — live (coral, the link's visits), stopped
// (expired; the node has no «in check» state, BACKEND_GAPS 08.11) — and «New offer» last; the chosen one's card under them.
export function Offers({ onNew, onVenues, onAccount }: { strip?: ReactNode; onAccount: () => void; onNew: () => void; onVenues: () => void }) {
  const [rows, setRows] = useState<Offer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const [places, setPlaces] = useState<ReadonlyMap<string, number>>(new Map());
  const [pick, setPick] = useState<string | null>(null);
  const drawing = useDrawing();
  useEffect(() => {
    void offers().then((a) => (a.status === 200 ? setRows(inOrder(a.body!.items)) : setError(notTaken(a.status)))).catch(() => setError(notTaken(0)));
    void venues().then((a) => {
      if (a.status !== 200) return;
      setNames(new Map(a.body!.items.map((v) => [v.id, v.name])));
      setPlaces(new Map(a.body!.items.flatMap((v) => (v.place ? [[v.id, v.place.area_radius] as const] : []))));
    }).catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows?.find((o) => o.id === pick) ?? null;
  const list = (
    <>
      {rows?.map((o, i) => {
        const face = offerFace(o, names);
        return (
          <OfferTile key={o.id} live={face.live} check={false} stopped={!face.live} add={false} d={Math.min(i + 1, 4)} testid="offer-tile" status={face.live ? "active" : o.status === "hidden" ? "hidden" : "expired"}
            pressed={o.id === pick} onOpen={() => setPick(o.id)} name={`${face.big} ${face.text}`}
            meta={face.live ? `${say("app.cabinet.until", { time: face.until })} · ${sayCount("app.cabinet.visits_n", face.visits)}` : o.status === "hidden" ? say("app.cabinet.stopped_why") : label("web.cabinet.offerExpired")} />
        );
      })}
      <OfferTile live={false} check={false} stopped={false} add d={4} testid="offer-new" status="" pressed={false} onOpen={onNew} name={say("app.cabinet.new_offer")} meta="" />
    </>
  );
  // newdesign4 screen 157: a chosen offer opens its numbers — the link's visits and the complaints the node counts, the
  // venue's circle; the days, «Stop» and «Edit» have nothing on the node (BACKEND_GAPS 08.11). Its card and link under them.
  if (shown) {
    const face = offerFace(shown, names);
    // newdesign4 screen 158: an offer the complaints hid (the node's «hidden») — why, in the node's terms, and «Change»
    if (shown.status === "hidden") {
      const Stopped = drawing === "laptop" ? CabOfferStoppedScreenLaptop : drawing === "tablet" ? CabOfferStoppedScreenTablet : CabOfferStoppedScreen;
      return (
        <main className="k-screen nd-screen" data-screen="cabinet-offer-stopped" data-width={drawing} data-bare="" data-status="hidden">
          <Stopped backLabel={say("app.reg.back")} onBack={() => setPick(null)} title={say("app.cabinet.stopped_title")} venue={face.venue}
            offer={`${face.big} ${face.text}`} terms={shown.conditions ?? ""} why={say("app.cabinet.stopped_why")} whyText={say("app.cabinet.stopped_text")}
            changeText={say("app.cabinet.stopped_change")} onChange={onNew} extra={null}
            venuesText={say("app.cabinet.venues")} onVenues={onVenues} offersText={say("app.cabinet.offers_title")} onOffers={() => setPick(null)}
            newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
            word={say("app.cabinet.word", { name: brand.name })} />
        </main>
      );
    }
    const circle = places.get(shown.venue_id);
    const Stats = drawing === "laptop" ? CabOfferStatsScreenLaptop : drawing === "tablet" ? CabOfferStatsScreenTablet : CabOfferStatsScreen;
    return (
      <main className="k-screen nd-screen" data-screen="cabinet-offer-stats" data-width={drawing} data-bare="" data-status={face.live ? "active" : "expired"}>
        <Stats backLabel={say("app.reg.back")} onBack={() => setPick(null)} title={`${face.big} ${face.text}`} venue={say("app.cabinet.offer_tag", { venue: face.venue })}
          aNum={String(face.visits)} aText={say("app.cabinet.visits")} bNum={String(face.complaints)} bText={say("app.cabinet.complaints")}
          cNum={circle ? say("app.cabinet.metres", { m: circle }) : "—"} cText={say("app.cabinet.radius")} days={false} note={say("app.cabinet.stats_note")}
          extra={<>
            {face.live ? <LiveOffer face={face} testid="adv-offer" /> : <DoneOffer face={face} />}
            {shown.external_url && <p className="k-panel k-row k-reg" data-testid="offer-url"><NdIcon name="link" /><span className="k-meta">{shown.external_url}</span></p>}
          </>}
          venuesText={say("app.cabinet.venues")} onVenues={onVenues} offersText={say("app.cabinet.offers_title")} onOffers={() => setPick(null)}
          newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
          word={say("app.cabinet.word", { name: brand.name })} />
      </main>
    );
  }
  const Drawn = drawing === "laptop" ? CabOffersScreenLaptop : drawing === "tablet" ? CabOffersScreenTablet : CabOffersScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-offers" data-width={drawing} data-bare="">
      <Drawn list={list} listLabel={say("app.cabinet.offers_title")} error={<ErrorLine text={error} />} pane={null}
        venuesText={say("app.cabinet.venues")} onVenues={onVenues} offersText={say("app.cabinet.offers_title")} onOffers={() => setPick(null)}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}

// newdesign4 screen 155 from the archive at 390/820/1440: the live preview over the form, the archive's kind/for/when chips
// (kind is the node's discount_value, for and when its conditions), «Send for check» publishes. The venue (when there
// are several), the discount's last day, the promo code and the link are not drawn but the node takes them: they sit
// under the chips in the archive's chip and field pieces (BACKEND_GAPS 08.11). «Published» stays this file's own.
export const OFFER_KINDS = ["minus10", "minus15", "minus20", "two_for_one", "gift"] as const;
export const OFFER_FOR = ["one", "two", "group"] as const;
export const OFFER_WHEN = ["now", "today", "weekdays", "weekends"] as const;

export function NewOffer({ onList, onVenues, onAccount }: { strip?: ReactNode; onAccount: () => void; onList: () => void; onVenues: () => void }) {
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
  const drawing = useDrawing();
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
      <Frame name="cabinet-published" title={say("web.cabinet.published")} strip={null}
        foot={<button type="button" className="k-cta" onClick={onList} data-testid="offer-to-list"><NdIcon name="offer" /><span>{say("app.cabinet.my_offers")}</span></button>}>
        <p className="k-sub" data-testid="offer-published">{say("web.cabinet.publishedNote")}</p>
        {done.external_url && <p className="k-meta" data-testid="offer-published-link">{say("web.cabinet.link", { link: done.link.replace(/^https:\/\//, "") })}</p>}
        <p className="k-meta">{say("web.cabinet.cardLives", { until: momentIn(LANG, done.discount_until) })}</p>
        <p className="k-meta">{say("web.cabinet.noEdit")}</p>
      </Frame>
    );
  }

  const chips = <T extends string>(all: readonly T[], on: T | null, pick: (v: T) => void, key: string, id: string) =>
    all.map((v) => <CabChipScreen key={v} on={v === on} off={v !== on} testid={`${id}-${v}`} onPick={() => pick(v)} text={say(`app.cabinet.${key}.${v}`)} />);
  const extra = (
    <>
      {rows !== null && rows.length === 0 && <p className="k-sub" data-testid="offer-no-venue">{say("web.cabinet.noVenue")}</p>}
      {rows !== null && rows.length > 1 && (
        <div role="radiogroup" aria-label={label("web.cabinet.field.venue")} data-testid="offer-venue" className="k-chips">
          {rows.map((v) => <CabChipScreen key={v.id} on={v.id === venue} off={v.id !== venue} testid="offer-venue-chip" onPick={() => setVenue(v.id)} text={v.name} />)}
        </div>
      )}
      <DayField text={label("web.cabinet.field.discountTo")} value={day} min={dayAhead(0)} max={dayAhead(DISCOUNT_MAX_DAYS)} onChange={setDay} testid="offer-until" />
      {problem && <p className="k-meta" data-state={problem} data-testid="offer-lives">{problem === "past" ? say("app.cabinet.day_past") : label("web.cabinet.within90")}</p>}
      {drawing === "phone" && <button type="button" className="k-btn" aria-expanded={more} onClick={() => setMore(!more)} data-testid="offer-more">{say("app.cabinet.more")}</button>}
      {more && (
        <>
          <Field icon="offer" text={label("web.cabinet.field.promo")} value={promo} onChange={setPromo} maxLength={64} testid="offer-promo" autoComplete="off" />
          <Field icon="link" text={label("web.cabinet.field.url")} value={url} onChange={setUrl} testid="offer-url" autoComplete="off" under={<p className="k-sub">{say("web.cabinet.noShorteners")}</p>} />
        </>
      )}
    </>
  );
  const Drawn = drawing === "laptop" ? CabNewOfferScreenLaptop : drawing === "tablet" ? CabNewOfferScreenTablet : CabNewOfferScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-new-offer" data-width={drawing} data-bare="">
      <Drawn backLabel={say("app.reg.back")} onBack={onList} title={say("app.cabinet.new_offer")} venue={at?.name ?? ""}
        previewLabel={say("app.cabinet.preview_live")} cardVenue={at?.name ?? ""} cardFrom={at?.place ? say("app.cabinet.circle", { m: at.place.area_radius }) : ""}
        cardText={text.trim() ? `${discount} · ${text.trim()}` : discount} cardWhen={conditions} cardEnds={end ? say("app.cabinet.until", { time: clock(end.toISOString()) }) : ""}
        textLabel={label("web.cabinet.field.text")} text={text} onText={(e) => setText(e.target.value.slice(0, OFFER_TEXT_MAX))} left={`${text.length} / ${OFFER_TEXT_MAX}`}
        kindLabel={say("app.cabinet.kind_label")} kinds={chips(OFFER_KINDS, kind, setKind, "kind", "offer-kind")}
        forLabel={say("app.cabinet.for_label")} fors={chips(OFFER_FOR, who, (v) => setWho(v === who ? null : v), "for", "offer-for")}
        whenLabel={say("app.cabinet.when_label")} whens={chips(OFFER_WHEN, when, (v) => setWhen(v === when ? null : v), "when", "offer-when")}
        more={more} onMore={() => setMore(!more)} linkTitle={url.trim() || label("web.cabinet.field.url")} linkMeta={say("app.cabinet.link_optional")}
        extra={extra} error={<ErrorLine text={refused && say("web.cabinet.refused", { reason: refused })} />}
        note={say("app.cabinet.offer_note")} goText={say("app.cabinet.send_check")} goOff={!ready} busy={busy} onGo={() => void go()}
        venuesText={say("app.cabinet.venues")} onVenues={onVenues} offersText={say("app.cabinet.offers_title")} onOffers={onList}
        newText={say("app.cabinet.new_offer")} onNew={() => {}} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}
