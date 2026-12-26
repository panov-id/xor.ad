// What the cabinet's screens share (T-090.11, docs/design/canvas/redesign/src/offers.html, rw-offers.css): the badge with the cabinet's
// name over the sign-in, the frame of an open cabinet — its own menu (a rail of 80 at 820, a column with words at 1440), the two pills of a
// phone, the panel at the side — the radio pills, and the day field that shows «24 Oct» over a real date input.
import { type ComponentProps, type ReactNode, useId } from "react";
import { brand } from "@brand";
import { dayMonth } from "../me/me-logic";
import { LANG, say } from "../../i18n";
import { cx, type Data, Fill, Ico, Mark, Top } from "../../rw";
import { Screen } from "../../shell/Screen";
import { useMinWidth } from "../../shell/useMinWidth";
import { MeHelp } from "../me/look";

/** The cabinet's public address: adv.<storefront>, never the host the page was opened on (on a stand that is an internal name). */
export const cabinetAddress = (path = ""): string => `adv.${brand.host}${path}`;

/** The badge with the cabinet's name: the head of the sign-in and of what follows it. */
export function CabName({ children }: { children?: ReactNode }) {
  return (
    <header className="rw-top" data-testid="cb-home">
      <span className="rw-offers-badge" aria-hidden="true"><Ico name="store" size={26} /></span>
      <div className="rw-grow"><p className="rw-h3">{say("app.cabinet.word", { name: brand.name })}</p><p className="rw-sub">{children ?? say("app.cabinet.word_sub")}</p></div>
    </header>
  );
}

/** Where the menu of an open cabinet leads. */
export type Ways = { onVenues: () => void; onOffers: () => void; onNew: () => void; onAccount: () => void };
export type At = "venues" | "offers" | "account";

const tabsOf = (ways: Ways) => [
  { at: "venues", icon: "store", text: say("app.cabinet.venues"), go: ways.onVenues },
  { at: "offers", icon: "offer", text: say("app.cabinet.offers_title"), go: ways.onOffers },
] as const;

/** From 820. «Account» is not on the sheet; it stands here because nothing else leads to it. */
function CabMenu({ at, ways, desk }: { at: At; ways: Ways; desk: boolean }) {
  const all = [...tabsOf(ways),{ at: "account", icon: "me", text: say("app.cabinet.account"), go: ways.onAccount }] as const;
  return (
    <nav className="rw-nav rw-menu" aria-label={say("rw.offers.cabinet")}>
      <button type="button" className="rw-menu-say" aria-label={desk ? undefined : say("app.cabinet.new_offer")} onClick={ways.onNew} data-testid="cab-rail-new"><Ico name="plus" size={desk ? 20 : 24} />{desk && say("app.cabinet.new_offer")}</button>
      {all.map((t) => (
        <button key={t.at} type="button" className="rw-menu-tab" aria-label={desk ? undefined : t.text} aria-current={t.at === at ? "page" : undefined} onClick={t.go} data-testid={`cab-rail-${t.at}`}><Ico name={t.icon} size={desk ? 24 : 26} />{desk && <span>{t.text}</span>}</button>
      ))}
      {desk && <p className="rw-menu-brand rw-offers-word"><Mark size={32} />{say("app.cabinet.word", { name: brand.name })}</p>}
    </nav>
  );
}

/** The «?» of the cabinet: what each part of it says of itself. */
const CabHelp = () => <MeHelp title={say("app.cabinet.word", { name: brand.name })} lines={[["paper", say("app.cabinet.letter_note")], ["send", say("app.cabinet.offer_note")], ["clock", say("app.cabinet.lives")]]} />;

/**
 * One screen of an open cabinet. `list`: one of its two lists — a phone shows the two pills there instead of the title; any other has «back»
 * (`onBack`) and a line under the title (`note`). `side`: the panel of 1440; at 820 it lies under the rest (`sideFirst`: over it), a phone has
 * none; `phone`: what a phone shows in its place, over the rest.
 */
export function CabScreen({ name, title, note, at, ways, list, onBack, side, sideLabel, sideFirst, sideClass, phone, fill, foot, children, ...data }: {
  name: string; title: string; note?: ReactNode; at: At; ways: Ways; list?: boolean; onBack?: () => void; side?: ReactNode; sideLabel?: string; sideFirst?: boolean; sideClass?: string; phone?: ReactNode;
  fill?: ComponentProps<typeof Fill>; foot?: ReactNode; children: ReactNode;
} & Data) {
  const wide = useMinWidth("--bp-tablet"), desk = useMinWidth("--bp-desktop"), tabs = tabsOf(ways);
  const under = side && wide && !desk ? <section key="side" className={cx("rw-offers-side", sideClass)} aria-label={sideLabel}>{side}</section> : null;
  return (
    <Screen name={name} title={title} className="rw-screen" {...data}>
      <div className="rw-frame">
        {wide && <CabMenu at={at} ways={ways} desk={desk} />}
        <div className="rw-pane">
          {list && !wide ? (
            <header className="rw-top">
              <h1 className="sr-only">{title}</h1>
              <div className="rw-offers-tabs" role="tablist" aria-label={say("rw.offers.cabinet")}>
                {tabs.map((t) => <button key={t.at} type="button" role="tab" aria-selected={t.at === at} onClick={t.go} data-testid={`cab-tab-${t.at}`}><Ico name={t.icon} size={20} />{t.text}</button>)}
              </div>
              <CabHelp />
            </header>
          ) : <Top title={title} big={list} note={note} onBack={onBack} backTestid="cab-back"><CabHelp /></Top>}
          <Fill {...fill}>{!wide && phone}{sideFirst && under}{children}{!sideFirst && under}</Fill>
          {foot}
        </div>
        {side && desk && <aside className={cx("rw-aside", sideClass)} aria-label={sideLabel}>{side}</aside>}
      </div>
    </Screen>
  );
}

/** Pills to choose one of; `onPick` of the chosen one again is the screen's matter (for whom and when may be taken off). */
export function Pills<T extends string | number>({ name, value, all, onPick, testid }: { name: string; value: T | null; all: { value: T; text: string; testid: string }[]; onPick: (v: T) => void; testid?: string }) {
  return (
    <div className="rw-offers-group">
      <p className="rw-lbl" aria-hidden="true">{name}</p>
      <div className="rw-offers-pills" role="radiogroup" aria-label={name} data-testid={testid}>
        {all.map((c) => <button key={c.value} type="button" role="radio" className="rw-offers-pill" aria-checked={c.value === value} onClick={() => onPick(c.value)} data-testid={c.testid}>{c.text}</button>)}
      </div>
    </div>
  );
}

/** A day as the sheet writes it («24 Oct»), picked with the device's own date control laid transparent over it. */
export function DayField({ text, value, min, max, bad, describedBy, onChange, testid }: { text: string; value: string; min: string; max: string; bad?: boolean; describedBy?: string; onChange: (day: string) => void; testid: string }) {
  const id = useId();
  const [y, m, d] = value.split("-").map(Number);
  const shown = y && m && d ? dayMonth(LANG, new Date(y, m - 1, d, 12)) : "";
  return (
    <div className="rw-offers-day" data-bad={bad ? "" : undefined}>
      <Ico name="clock" />
      <label htmlFor={id} className="rw-grow">{text}</label>
      <b className="rw-h3" aria-hidden="true">{shown}</b>
      <input id={id} type="date" value={value} min={min} max={max} aria-invalid={bad || undefined} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} data-testid={testid} />
    </div>
  );
}
