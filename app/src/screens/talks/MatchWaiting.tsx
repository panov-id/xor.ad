// w3_match-waiting (sosed Dusk, mobile): I said yes, the other has not yet. Their face and name, an empty ring (no talk
// yet, no hour running), what happens next, the lines I write meanwhile — kept on this device by the seat's chat keys
// (keys.queue, unsealed: there is no key yet) and sent once the talk opens — the line to write, and "To talks".
// Every 5 s the inbox is asked whether they said "not now" to my yes (talks-logic.ts goneIn, as web useMatch);
// then the queue is dropped and the wait says the offer is gone. Testids (the web's): waiting, queued, queued-line,
// enqueue, to-inbox, tombstone; plus waiting-back.
import { useEffect, useState, type CSSProperties } from "react";
import type { ChatKeys } from "@platform/chat/keys.ts";
import type { Client } from "@sdk/client.ts";
import { label, LANG, say } from "../../i18n";
import { OfferGoneScreen } from "../../nd4/screens/offer-gone.gen";
import { OfferGoneScreenTablet } from "../../nd4/screens/offer-gone-tablet.gen";
import { MatchWaitingScreen } from "../../nd4/screens/match-waiting.gen";
import { MatchWaitingScreenTablet } from "../../nd4/screens/match-waiting-tablet.gen";
import { useDrawing } from "../../nd4/drawing";
import { ownFade, ownLeft } from "../feed-logic";
import { TalkFrame } from "./Match";
import { chipKey, goneIn, matchWho, WAIT_CHIPS, withChip, type MatchRow, type Row, type WaitChip } from "./talks-logic";
import { storedPlace } from "../../place";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { useLayers } from "../../shell/layers";
import { MoreSheet } from "../feed-card";

const LOOK_MS = 5000;
const clock = (ms: number) => new Date(ms).toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" });

export function MatchWaiting({ client, keys, row, startGone, onBack, onTalks, frame = "screen" }: {
  client: Client; keys: ChatKeys; row: MatchRow; startGone: boolean; onBack: () => void; onTalks: () => void; frame?: "screen" | "pane";
}) {
  const [gone, setGone] = useState(startGone);
  const drawing = useDrawing();
  const { open } = useLayers();
  const [lines, setLines] = useState<Array<{ text: string; at?: number }>>(() => keys.queued(row.id).map((text) => ({ text })));
  const [line, setLine] = useState("");
  useEffect(() => {
    let live = true;
    const look = () => client.inbox().then((rows) => {
      if (!live) return;
      setGone((was) => {
        const now = goneIn(rows as unknown as Row[], row.id, was);
        if (now && !was) { keys.dropQueued(row.id); setLines([]); }
        return now;
      });
    }, () => { /* the next look tries again; a wait is not an error to show */ });
    void look();
    const timer = setInterval(look, LOOK_MS);
    return () => { live = false; clearInterval(timer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => {
    const text = line.trim();
    if (!text || gone) return;
    keys.queue(row.id, text);
    setLines((was) => [...was, { text, at: Date.now() }]);
    setLine("");
  };

  const chipLabel = Object.fromEntries(WAIT_CHIPS.map((c) => [c, say(chipKey(c))])) as Record<WaitChip, string>;
  const onChip = Object.fromEntries(WAIT_CHIPS.map((c) => [c, () => setLine((was) => withChip(was, chipLabel[c]))])) as Record<WaitChip, () => void>;
  // «…»: the feed card's sheet over their phrase (hide, report, block); hidden or blocked, the offer leaves for the talks
  const phraseId = row.phrase.id;
  const onMore = phraseId === undefined ? undefined : () => open("card-more", <MoreSheet client={client}
    card={{ id: phraseId, text: row.phrase.text, mode: row.phrase.mode, lang: LANG, like_count: 0, lat: row.phrase.lat, lon: row.phrase.lon }} onGone={() => onTalks()} />);
  const title = say("app.wait.title");
  const Waiting = frame === "screen" && drawing === "tablet" ? MatchWaitingScreenTablet : MatchWaitingScreen;
  const Gone = frame === "screen" && drawing === "tablet" ? OfferGoneScreenTablet : OfferGoneScreen;
  const near = matchWho(row, storedPlace(), say);
  const left = row.phrase.expires_at === undefined ? null : ownLeft(row.phrase.expires_at, Date.now());
  // kypros-phone.html screens 111 and 112, generated: the app gives the words, the queue and the moves
  return (
    <TalkFrame frame={frame} name="match-waiting" title={title} data={{ "data-id": row.id, "data-gone": gone ? "yes" : "no" }}>
      {gone
        ? <><Gone backLabel={label("common.back")} backId="waiting-back" onBack={onBack} title={say("web.match.gone")} line={say("app.wait.gone_line")} goText={say("app.wait.to_talks")} onGo={onTalks} /><AdBoxScreen ad={adFor("talk-missed")} /></>
        : <><Waiting backLabel={label("common.back")} backId="waiting-back" onBack={onBack} who={near.who} far={near.far}
            fadeShown={left !== null} fade={left ? ownFade(left.left) : "0%"} fadeText={left ? (left.h ? say("app.my.left_hm", { h: left.h, m: left.m }) : say("app.my.left_m", { m: left.m })) : ""}
            title={title} note={say("app.wait.note", { name: row.name })} chipLabel={chipLabel} onChip={onChip} moreLabel={`${say("app.chat.more")}: ${row.name}`} onMore={onMore}
            queue={<ol className="k-tk-queue" aria-label={say("web.match.waiting")} data-testid="queued">
              {lines.map((l, i) => (
                <li key={i} className="k-tk-bubble-row" style={{ "--i": l.at === undefined ? i : 0 } as CSSProperties}>
                  <p className="k-tk-bubble">{l.text}</p>
                  {l.at !== undefined && <time className="k-meta">{clock(l.at)}</time>}
                </li>
              ))}
            </ol>}
            input={<input style={{ width: "100%", height: "100%", border: 0, background: "transparent", font: "inherit", color: "inherit", padding: 0 }} value={line} onChange={(e) => setLine(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); send(); } }} placeholder={say("app.wait.message")} aria-label={say("web.match.line_label")} data-testid="queued-line" />}
            sendLabel={say("web.match.enqueue")} sendOff={!line.trim()} onSend={send} /><AdBoxScreen ad={adFor("waiting-reply")} /></>}
    </TalkFrame>
  );
}
