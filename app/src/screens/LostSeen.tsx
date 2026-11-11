// newdesign4 67 `lost-seen`: «Seen him?» from 66. A neighbour says where in words and when by one of the node's four steps
// (relay/node/src/routes/lost.ts readMark: where 1..140 graphemes, when now/15m/1h/earlier); no coordinates are sent, so the map
// shows the person's own place words (BACKEND_GAPS 66). The node's refusal (400, 429 «too many marks this hour») is said under the form.
import { useState } from "react";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { LostSeenScreen } from "../nd4/screens/lost-seen.gen";
import { LostSeenScreenLaptop } from "../nd4/screens/lost-seen-laptop.gen";
import { LostSeenScreenTablet } from "../nd4/screens/lost-seen-tablet.gen";
import { Rail, RailTablet } from "../shell/TabBar";
import { SEEN_WHEN, type SeenWhen, seenMarkOf, seenOutcome } from "./lost-logic";

export const WHERE_MAX = 140;

/** submit: the signed mark of a seat (client.seen) on 66, the anonymous one (lost-logic markAnonymously) on 69. */
export function LostSeen({ submit, onBack, onDone }: { submit: (mark: { where: string; when: SeenWhen }) => Promise<{ status: number; body: unknown }>; onBack: () => void; onDone: () => void }) {
  const wide = useDrawing();
  const [when, setWhen] = useState<SeenWhen>("15m");
  const [where, setWhere] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const mark = seenMarkOf(where, when);
  const Gen = wide === "laptop" ? LostSeenScreenLaptop : wide === "tablet" ? LostSeenScreenTablet : LostSeenScreen;
  // the generated screen names the steps now, m15, h1, earlier (a JSX member needs a name); the node's are now, 15m, 1h, earlier
  const KEY = { now: "now", "15m": "m15", "1h": "h1", earlier: "earlier" } as const;
  const rec = <T,>(f: (w: SeenWhen) => T) => Object.fromEntries(SEEN_WHEN.map((w) => [KEY[w], f(w)])) as Record<(typeof KEY)[SeenWhen], T>;
  const send = () => {
    if (busy || !mark) return;
    setBusy(true);
    void submit(mark).then((a) => {
      const o = seenOutcome(a.status, a.body);
      if (o.ok) { onDone(); return; }
      setBusy(false); setLine(o.reason ? say(o.key, { reason: o.reason }) : say(o.key));
    }).catch(() => { setBusy(false); setLine(say("app.lost.seen_failed")); });
  };
  return (
    <main className="k-screen nd-screen" data-screen="lost-seen" data-width={wide}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.lost.seen_title")} hintText={line ?? say("app.lost.seen_where_ask")}
        map={<p data-testid="seen-no-map" style={{ margin: 0, padding: "var(--lost-mark-pad)", fontSize: "var(--lost-mark-fs)" }}>{say("app.lost.seen_no_map")}</p>} zoomIn={say("app.lost.zoom_in")} zoomOut={say("app.lost.zoom_out")} onZoomIn={() => {}} onZoomOut={() => {}}
        whenLabel={rec((w) => say(`app.lost.when_${w}`))} whenOn={rec((w) => w === when)} whenOff={rec((w) => w !== when)} onWhen={rec((w) => () => setWhen(w))}
        where={where} whereHint={say("app.lost.seen_where_hint")} onWhere={(e) => { setWhere(e.target.value); setLine(null); }} max={WHERE_MAX}
        note={say("app.lost.seen_note")} sendText={say("app.lost.seen_send")} busy={busy} canSend={mark !== null} onSend={send} />
    </main>
  );
}
