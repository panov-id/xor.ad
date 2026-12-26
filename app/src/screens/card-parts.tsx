// What a phrase's own screens are made of in the redesign (docs/design/canvas/redesign/src/feed.html: feed-card, feed-liked, my-phrase): the head, the
// phrase on its large card, the marks, the round hand. The props are those the archive's pieces had, so feed-card.tsx keeps its conditions.
import type { ReactNode } from "react";
import { Button, Card, Chip, Fill, Ico, Life, Line, Orb, Round, RwScreen, Say, Top } from "../rw";

/** «100%» of feed-logic (tileFade, ownFade) as the 0…1 of <Life> */
export const part = (fade: string): number => parseFloat(fade) / 100;

/**
 * What a press on a phrase opens: a screen of its own on a phone and a tablet; `pane` (1440): the inside of the feed's side panel, the menu
 * and the feed stay (Feed.tsx hands it to its RwScreen as `aside`).
 */
export function Opened({ name, title, pane, children, ...data }: { name: string; title: string; pane?: boolean; children: ReactNode } & { [data: `data-${string}`]: string | undefined }) {
  if (pane) return <div className="rw-feed-side" data-screen={name} {...data}>{children}</div>;
  return <RwScreen name={name} title={title} tab="feed" sub {...data}>{children}</RwScreen>;
}
/** The middle of such a screen: the phrase takes the height that is left. */
export const Middle = ({ children }: { children: ReactNode }) => <Fill mid col className="rw-feed-mid">{children}</Fill>;

/** Someone's words on the large card. `tag` over them, `children` at the card's foot (what is left of its life). */
export function BigPhrase({ text, lang, tag, testid = "text", children }: { text: string; lang?: string; tag?: ReactNode; testid?: string; children?: ReactNode }) {
  return <Card className="rw-feed-big rw-rise">{tag}<Say lang={lang} data-testid={testid}>{text}</Say>{children}</Card>;
}

export function CardHead(p: { backLabel: string; onBack: () => void; moreLabel: string; onMore: () => void; helpLabel: string; onHelp: () => void }) {
  return (
    <Top onBack={p.onBack} backLabel={p.backLabel} col>
      <Round kind="help" label={p.helpLabel} onClick={p.onHelp} data-testid="card-help" />
      <Round icon="more" label={p.moreLabel} onClick={p.onMore} data-testid="more-menu" />
    </Top>
  );
}

export function CardPhrase(p: { text: string; lang?: string; fade: string; fadeText: string }) {
  return <BigPhrase text={p.text} lang={p.lang}><Life left={part(p.fade)} data-testid="fade">{p.fadeText}</Life></BigPhrase>;
}

/** How far it is from my place: here alone, the feed's tiles do not say it. */
const Far = ({ dist }: { dist: string }) => (dist ? <Chip icon="place" data-testid="dist">{dist}</Chip> : null);

export function CardChips(p: { likes: number; likesLabel: string; lit: boolean; icon: string; mode: string; language?: string }) {
  return (
    <Line gap={8} wrap>
      <Chip key={p.lit ? "lit" : "plain"} icon="hand" on={p.lit} className={p.lit ? "rw-pop" : undefined} data-testid="card-likes"><span className="sr-only">{p.likesLabel}</span><span aria-hidden="true">{p.likes}</span></Chip>
      <Chip icon={p.icon} data-testid="mode">{p.mode}</Chip>
      {p.language && <Chip>{p.language}</Chip>}
    </Line>
  );
}

export function CardNote(p: { testid: string; state?: string; text: string }) {
  return <p className="rw-sub rw-feed-line rw-rise" role="status" data-testid={p.testid} data-state={p.state}>{p.text}</p>;
}

/** The hand and its word: the word is the button's name, so it is not read twice. */
function Hand({ lit, label, off, onPress, testid }: { lit: boolean; label: string; off: boolean; onPress: () => void; testid: string }) {
  const pic = <Ico name="hand" size={40} line={2.4} />;
  return (
    <div className="rw-feed-cta">
      <button type="button" className={lit ? "rw-orb rw-feed-hand" : "rw-hero rw-feed-hand"} aria-label={label} aria-pressed={lit} aria-disabled={off || undefined} data-lit={lit ? "" : undefined}
        onClick={off ? undefined : onPress} data-testid={testid}>{lit ? pic : <span className="rw-wave">{pic}</span>}</button>
      <span className="rw-lbl" aria-hidden="true">{label}</span>
    </div>
  );
}
export const CardHand = (p: { label: string; off: boolean; onLike: () => void }) => <Hand lit={false} label={p.label} off={p.off} onPress={p.onLike} testid="like" />;
export const CardHandLit = (p: { label: string; off: boolean; onUnlike: () => void }) => <Hand lit label={p.label} off={p.off} onPress={p.onUnlike} testid="unlike" />;

export function CardBothLine(p: { line: string; name: string }) {
  return <div className="rw-feed-both" role="status" data-testid="matched"><Orb icon="hand" hero wave /><p className="rw-h3">{p.line}{p.name}</p></div>;
}
export const CardBothTalk = (p: { talkText: string; onTalk?: () => void }) => <Button icon="talks" onClick={p.onTalk} data-testid="talk">{p.talkText}</Button>;

/** An offer's words: whose it is over them, the conditions and what is left under. */
export function OfferPanel(p: { venue: string; text: string; lang?: string; conditions: string; fade: string; fadeText: string }) {
  return (
    <BigPhrase text={p.text} lang={p.lang} tag={p.venue && <p className="rw-line rw-h3" data-gap="8"><span className="rw-ink"><Ico name="offer" /></span><span data-testid="offer-venue">{p.venue}</span></p>}>
      {p.conditions && <p className="rw-sub" data-testid="conditions">{p.conditions}</p>}
      <Life left={part(p.fade)} data-testid="fade">{p.fadeText}</Life>
    </BigPhrase>
  );
}
export function OfferChips(p: { fromVenue: string; discount: string; dist: string }) {
  return <Line gap={8} wrap><Chip on icon="offer" data-testid="offer">{p.discount}</Chip><Chip data-testid="mode">{p.fromVenue}</Chip><Far dist={p.dist} /></Line>;
}
export function OfferFoot(p: { linkLabel: string; onLink?: () => void; children: ReactNode }) {
  return <>{p.children}{p.onLink && <Button kind="soft" icon="link" onClick={p.onLink} data-testid="offer-link">{p.linkLabel}</Button>}</>;
}
