// The states of the feed in the redesign: on its way, nothing here, no connection, the search, the kinds, the two toasts. Feed.tsx gives the words and
// the presses; sample: docs/design/canvas/redesign/src/feed.html (feed-error), the rest from the same parts (rw/README_RU.md).
import type { ReactNode } from "react";
import { say } from "../i18n";
import { AdSlot } from "../nd4/screens/ad.gen";
import type { AdSpec } from "../shell/ads-logic";
import { useLayers } from "../shell/layers";
import { Bones, Button, Chip, Chips, Empty, Failed, Field, Ico, Loading, Over, SheetIn, Toast } from "../rw";
import { type Topic, TOPICS } from "./feed-logic";

/** The first page on its way: the words and the bare places; a next page (`more`): the bare places alone, under the phrases. */
export const Ghosts = ({ more }: { more: boolean }) => (more ? <div data-testid="loading"><Bones kind="tiles" count={6} /></div> : <Loading>{say("rw.feed.loading")}</Loading>);

export function FeedQuiet(p: { title: string; body: string; sayLabel: string; onSay?: () => void; widerLabel?: string; onWider?: () => void; ad?: AdSpec }) {
  return (
    <Over>
      <Empty icon="phrase" title={p.title} text={p.body} testid="quiet">
        {p.onSay && <Button icon="write" onClick={p.onSay} data-testid="quiet-say">{p.sayLabel}</Button>}
        {p.onWider && <Button kind="soft" icon="nearby" onClick={p.onWider} data-testid="wider">{p.widerLabel}</Button>}
        <AdSlot ad={p.ad} />
      </Empty>
    </Over>
  );
}

export function FeedOffline(p: { title: string; body: string; note: string; retryLabel: string; onRetry: () => void }) {
  return <Over><Failed title={p.title} text={p.body} again={p.retryLabel} onAgain={p.onRetry} testid="error" againTestid="retry"><p className="rw-lbl" data-testid="retry-note">{p.note}</p></Failed></Over>;
}

export function FeedSearchRow(p: { q: string; onQ: (q: string) => void; label: string; closeText: string; onClose: () => void; counted: boolean; count: string }) {
  return (
    <>
      <div className="rw-top rw-feed-search">
        <div className="rw-grow"><Field label={p.label} quiet icon="search" placeholder={p.label} value={p.q} onChange={p.onQ} enterKeyHint="search" autoFocus data-testid="search" /></div>
        <Button kind="soft" fit onClick={p.onClose} data-testid="search-close">{p.closeText}</Button>
      </div>
      {p.counted && <p className="rw-sub" role="status" data-testid="search-count">{p.count}</p>}
    </>
  );
}
export const FeedSearchFoot = (p: { ad: ReactNode; note: string }) => <>{p.ad}<p className="rw-sub rw-feed-line" data-testid="search-note">{p.note}</p></>;

/** The kinds of phrases (the node's topics), over the list after a move up on a phone; the pressed one is what the feed asks for. */
export function FeedKinds({ topic, onPick }: { topic: Topic | null; onPick: (k: Topic | null) => void }) {
  return (
    <div className="rw-feed-kinds" data-testid="feed-kinds">
      <Chips label={say("app.feed.kinds")}>
        {([null, ...TOPICS] as const).map((k) => <Chip key={k ?? "all"} on={topic === k} onClick={() => onPick(k)} data-testid={`kind-${k ?? "all"}`}>{say(`app.feed.kind.${k ?? "all"}`)}</Chip>)}
      </Chips>
    </div>
  );
}

const Gone = ({ why, children }: { why: "hidden" | "blocked"; children: ReactNode }) => <Toast><span className="rw-feed-gone" data-testid="gone" data-why={why}>{children}</span></Toast>;
export const FeedBlocked = (p: { text: string }) => <Gone why="blocked">{p.text}</Gone>;
/** `ms`: how long the way back stands; the line under the words runs out with it. */
export const FeedHidden = (p: { text: string; undoText: string; onUndo: () => void; ms: string }) => (
  <Gone why="hidden">
    <span className="rw-grow">{p.text}</span>
    <button type="button" className="rw-link rw-feed-undo" onClick={p.onUndo} data-testid="hidden-undo">{p.undoText}</button>
    <span className="rw-feed-time" aria-hidden="true" style={{ animationDuration: p.ms }} />
  </Gone>
);

/** «?» of the screens that have no tour: «How it works» and its lines in a sheet. */
export function useHowItWorks(): (id: string, lines: string[]) => void {
  const { open, close } = useLayers();
  return (id, lines) => open(id, (
    <SheetIn title={say("app.help.label")} onClose={close}>
      <div className="rw-stack" data-testid={id}>{lines.map((l) => <p key={l}>{l}</p>)}</div>
      <Button onClick={close} data-testid={`${id}-ok`}>{say("app.tour.close")}</Button>
    </SheetIn>
  ));
}

/** «Tap (the hand) on a phrase…»: the words around the drawn hand; a line break in them stays (.rw-feed-lines). */
export const HandLine = ({ before, after }: { before: string; after: string }) => <>{before}<span className="rw-feed-inline"><Ico name="hand" size={20} /></span>{after}</>;
