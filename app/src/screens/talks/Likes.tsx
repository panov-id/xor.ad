// my-marks, archive screens 49, 50: what I said "I'm in" to, still alive, newest first, with how far each phrase is from my place. One GET /likes page (client.likes), more by its cursor, as the
// web's Likes; the hand, lit, takes the like back (client.unlike) unless a match came of it (the node answers
// `spent`) or it is a private author's offer (talks-logic.ts canTakeBack). Testids (the web's): liked, liked-card,
// unlike, spent, quiet, more, error; plus likes-back, likes-go, likes-count.
// The node gives no phrase's start (routes/likes.ts, the owner's decision of 24.09.2026): the fade line says only `soon`.
import { useContext, useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { storedPlace } from "../../place";
import { AdSlot } from "../../nd4/screens/ad.gen";
import { FEED_TILE_FS } from "../../nd4/screens/feed-tile.gen";
import { MyMarksEmpty } from "../../nd4/screens/my-marks-empty.gen";
import { MyMarksHead, MyMarksTile } from "../../nd4/screens/my-marks.gen";
import { adFor } from "../../shell/ads";
import { useSkeleton } from "../../shell/loading";
import { TabBar, TabsContext } from "../../shell/TabBar";
import { useColumns } from "../feed-card";
import { langOf, offerLabel, textSize } from "../feed-logic";
import { useLikesHelp } from "./likes-help";
import { canTakeBack, farWord, type LikedRow } from "./talks-logic";

export function Likes({ client, onBack }: { client: Client; onBack: () => void }) {
  // the archive's my-marks (nd4/screens/my-marks.gen.tsx, screen 49): its head over the list, the bottom bar
  const [count, setCount] = useState("");
  const help = useLikesHelp();
  return (
    <main className="k-screen" data-screen="likes">
      <div className="k-col">
        <header><MyMarksHead backLabel={say("app.feed.phrases")} onBack={onBack} title={say("app.likes.title")} count={count} helpLabel={say("app.help.label")} onHelp={help} /></header>
        <section className="k-body"><LikesBody client={client} onGo={onBack} onCount={setCount} /></section>
        <TabBar active="feed" onSelect={useContext(TabsContext)} />
      </div>
    </main>
  );
}

/** The likes list itself: the phone's likes screen holds it, and the desktop feed shows it under its own head (my-marks at 1440/1920). */
export function LikesBody({ client, onGo, onCount }: { client: Client; onGo: () => void; onCount?: (line: string) => void }) {
  const [items, setItems] = useState<LikedRow[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [spent, setSpent] = useState<Record<string, true>>({});
  const [error, setError] = useState<string | null>(null);
  const place = storedPlace();
  const listRef = useRef<HTMLDivElement>(null);
  // an answer that lands while the grey cards stand waits behind them (not under 600 ms once shown)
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
  const columns = useColumns(listRef);

  const takeBack = (r: LikedRow) => {
    setError(null);
    client.unlike(r.id).then((answer) => {
      if (answer.status === 200 && (answer.body as { state?: string } | null)?.state === "spent") setSpent((was) => ({ ...was, [r.id]: true }));
      else if (answer.status === 200) setItems((was) => (was ?? []).filter((i) => i.id !== r.id));
      else setError(say("web.likes.unlike_failed"));
    }).catch(() => setError(say("web.likes.unlike_failed")));
  };
  const far = (r: LikedRow) => farWord(place, r.lat, r.lon, say) || null;   // none without a chosen place (owner 06.11)

  return (
        <>
          {error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
          {skeleton && <div className="k-grid2" data-testid="likes-skeleton" aria-hidden="true"><ul><li className="k-tile k-ghost" /></ul><ul><li className="k-tile k-ghost" /></ul></div>}
          {shown?.length === 0 && (
            <MyMarksEmpty title={say("app.likes.empty_title")} before={say("app.likes.empty_before")} after={say("app.likes.empty_after")} goText={say("app.likes.empty_go")} onGo={onGo} ad={adFor("nothing-liked")} />
          )}
          <div className="k-grid2" ref={listRef} data-testid="liked">
            {Array.from({ length: columns }, (_, col) => (
              <ul key={col}>
                {(shown ?? []).map((r, i) => i % columns === col && (
                  <li key={r.id}>
                    <MyMarksTile id={r.id} d={Math.min(i, 3)} lang={langOf(r.lang)} text={r.text} fs={FEED_TILE_FS[textSize(r.text)]}
                      dist={[far(r), r.offer && offerLabel(r.offer.discount_value)].filter(Boolean).join(" · ")}
                      fade={r.soon ? "15%" : "100%"} fadeLabel={say(r.soon ? "app.feed.fades_soon" : "app.feed.fades")}
                      off={!canTakeBack(r, !!spent[r.id])} unlikeLabel={say("web.likes.unlike")} onUnlike={() => takeBack(r)}
                      note={spent[r.id] ? say("web.likes.spent") : undefined} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
          {shown && shown.length > 0 && <AdSlot ad={adFor("under-liked")} />}
          {next && <button type="button" className="k-btn" onClick={() => load(next)} data-testid="more">{say("liked.more")}</button>}
        </>
  );
}
