// What I said "I'm in" to, still alive, newest first (docs/design/canvas/redesign/src/feed.html: likes, likes-filled). One GET /likes page (client.likes), more by its cursor, as the
// web's Likes; the hand, lit, takes the like back (client.unlike) unless a match came of it (the node answers
// `spent`) or it is a private author's offer (talks-logic.ts canTakeBack). Testids (the web's): liked, liked-card,
// unlike, spent, quiet, more, error; plus likes-back, likes-go, likes-count.
// The node gives no phrase's start (routes/likes.ts, the owner's decision of 24.09.2026): the fade line says only `soon`.
import { type CSSProperties, useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { AdSlot } from "../../nd4/screens/ad.gen";
import { adFor } from "../../shell/ads";
import type { AdSpec } from "../../shell/ads-logic";
import { useSkeleton } from "../../shell/loading";
import { Badge, Bones, Button, Fill, Ico, Life, Orb, Round, RwScreen, Say, saySize, TileFoot, Tiles, Top } from "../../rw";
import { HandLine } from "../feed-parts";
import { langOf, offerLabel } from "../feed-logic";
import { useLikesHelp } from "./likes-help";
import { canTakeBack, type LikedRow } from "./talks-logic";

export function Likes({ client, onBack }: { client: Client; onBack: () => void }) {
  const [count, setCount] = useState("");
  const help = useLikesHelp();
  return (
    <RwScreen name="likes" title={say("app.likes.title")} tab="feed">
      <Top title={say("app.likes.title")} onBack={onBack} backLabel={say("app.feed.phrases")} backTestid="likes-back">
        <span className="rw-lbl" data-testid="likes-count">{count}</span>
        <Round kind="help" label={say("app.help.label")} onClick={help} data-testid="likes-help" />
      </Top>
      <Fill><LikesBody client={client} onGo={onBack} onCount={setCount} /></Fill>
    </RwScreen>
  );
}

/** What drifts behind the words of the empty screen: the icon, its place in %, its lean, `a`: in the accent (the sheet's own numbers). */
const DRIFT: [icon: string, x: number, y: number, lean: number, a?: 1][] = [
  ["phrase", 14, 10, -12, 1], ["coffee", 38, 13, 6], ["hand", 64, 9, 9, 1], ["bike", 87, 14, -4], ["cat", 12, 25, -10], ["sun", 88, 27, 3, 1],
  ["ball", 12, 76, -8], ["g-chess", 87, 77, 5], ["talks", 20, 90, -6, 1], ["g-durak", 42, 86, 4], ["place", 64, 91, 11, 1], ["g-tavli", 87, 90, 7],
];
function MyMarksEmpty(p: { title: string; before: string; after: string; goText: string; onGo: () => void; ad?: AdSpec }) {
  return (
    <section className="rw-card rw-feed-void" data-testid="quiet">
      {DRIFT.map(([icon, x, y, lean, a], i) => (
        <span key={icon} className="rw-float" data-accent={a && ""} aria-hidden="true" style={{ "--x": `${x}%`, "--y": `${y}%`, "--tx": `${x}%`, "--ty": `${y}%`, "--r": `${lean}deg`, "--d": i * 1.7 } as CSSProperties}><Ico name={icon} size={30} line={2.2} /></span>
      ))}
      <Orb icon="hand" wave />
      <h2 className="rw-h1">{p.title}</h2>
      <p className="rw-lead rw-feed-lines"><HandLine before={p.before} after={p.after} /></p>
      <AdSlot ad={p.ad} />
      <Button icon="feed" onClick={p.onGo} data-testid="likes-go">{p.goText}</Button>
    </section>
  );
}

function MyMarksTile(p: { id: string; lang?: string; text: string; offer?: string; left: number; fadeLabel: string; off: boolean; unlikeLabel: string; onUnlike: () => void; note?: string }) {
  return (
    <div className="rw-tile" data-testid="liked-card" data-id={p.id}>
      {p.offer && <Badge icon="offer">{p.offer}</Badge>}
      <Say size={saySize(p.text)} lang={p.lang}>{p.text}</Say>
      <TileFoot>
        <Life wide left={p.left} data-testid="fade"><span className="sr-only">{p.fadeLabel}</span></Life>
        <button type="button" className="rw-feed-lit" aria-label={p.unlikeLabel} disabled={p.off} onClick={p.onUnlike} data-testid="unlike"><Ico name="hand" size={18} /></button>
      </TileFoot>
      {p.note && <p className="rw-lbl" role="status" data-testid="spent">{p.note}</p>}
    </div>
  );
}

/** The likes list itself: the likes screen holds it, and at 1440 the feed shows it under its own head. */
export function LikesBody({ client, onGo, onCount }: { client: Client; onGo: () => void; onCount?: (line: string) => void }) {
  const [items, setItems] = useState<LikedRow[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [spent, setSpent] = useState<Record<string, true>>({});
  const [error, setError] = useState<string | null>(null);
  // an answer that lands while the bare places stand waits behind them (not under 600 ms once shown)
  const skeleton = useSkeleton(items === null && !error);
  const shown = skeleton ? null : items;
  const load = (after?: string) => {
    client.likes(after).then((page) => {
      const got = page.items as unknown as LikedRow[];
      setItems((was) => (after && was ? [...was, ...got] : got));
      setNext(page.next);
    }).catch((e: Error) => setError(failedLine(e)));
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // «4 still here»: said only of a whole list; with another page behind, the number is not yet known
  useEffect(() => { onCount?.(items?.length && !next ? say("app.likes.still_here", { n: items.length }) : ""); }, [items, next]); // eslint-disable-line react-hooks/exhaustive-deps

  const takeBack = (r: LikedRow) => {
    setError(null);
    client.unlike(r.id).then((answer) => {
      if (answer.status === 200 && (answer.body as { state?: string } | null)?.state === "spent") setSpent((was) => ({ ...was, [r.id]: true }));
      else if (answer.status === 200) setItems((was) => (was ?? []).filter((i) => i.id !== r.id));
      else setError(say("web.likes.unlike_failed"));
    }).catch(() => setError(say("web.likes.unlike_failed")));
  };

  return (
    <>
      {error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>}
      {skeleton && <div data-testid="likes-skeleton"><Bones kind="tiles" /></div>}
      {shown?.length === 0 && (
        <MyMarksEmpty title={say("app.likes.empty_title")} before={say("app.likes.empty_before")} after={say("app.likes.empty_after")} goText={say("app.likes.empty_go")} onGo={onGo} ad={adFor("nothing-liked")} />
      )}
      {shown && shown.length > 0 && (
        <Tiles data-testid="liked" data-in="">
          {shown.map((r) => (
            <MyMarksTile key={r.id} id={r.id} lang={langOf(r.lang)} text={r.text} offer={r.offer ? offerLabel(r.offer.discount_value) : undefined}
              left={r.soon ? 0.15 : 1} fadeLabel={say(r.soon ? "app.feed.fades_soon" : "app.feed.fades")}
              off={!canTakeBack(r, !!spent[r.id])} unlikeLabel={say("web.likes.unlike")} onUnlike={() => takeBack(r)}
              note={spent[r.id] || r.state === "matched" ? say("web.likes.spent") : undefined} />
          ))}
        </Tiles>
      )}
      {shown && shown.length > 0 && <AdSlot ad={adFor("under-liked")} />}
      {next && <Button kind="soft" fit className="rw-feed-line" onClick={() => load(next)} data-testid="more">{say("liked.more")}</Button>}
    </>
  );
}
