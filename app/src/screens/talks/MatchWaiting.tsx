// I said yes, the other has not yet (redesign, talks.html match-waiting): their name and what is left of the phrase in the head, what
// happens next, the lines I write meanwhile — kept on this device by the seat's chat keys
// (keys.queue, unsealed: there is no key yet) and sent once the talk opens — the quick words, the line to write.
// Every 5 s the inbox is asked whether they said "not now" to my yes (talks-logic.ts goneIn, as web useMatch);
// then the queue is dropped and the wait says the offer is gone. Testids (the web's): waiting, queued, queued-line,
// enqueue, to-inbox, tombstone; plus waiting-back, waiting-far, waiting-fade, waiting-more, waiting-chip-<chip>.
import { useEffect, useState } from "react";
import type { ChatKeys } from "@platform/chat/keys.ts";
import type { Client } from "@sdk/client.ts";
import { label, LANG, say } from "../../i18n";
import { Button, Fill, Foot, nth, Orb, Round, Stack, Top } from "../../rw";
import { phraseLeft, TalkFrame, TalksHelp } from "./Match";
import { QuickStrip, SayLine, TalkTop } from "./talk-parts";
import { chipKey, goneIn, matchWho, timedLines, WAIT_CHIPS, withChip, type MatchRow, type Row, type WaitChip } from "./talks-logic";
import { storedPlace } from "../../place";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { useLayers } from "../../shell/layers";
import { MoreSheet } from "../feed-card";

const LOOK_MS = 5000;
const clock = (ms: number) => new Date(ms).toLocaleTimeString(LANG, { hour: "2-digit", minute: "2-digit" });
const CHIP_ICON: Record<WaitChip, string> = { wave: "wave", good: "good", thanks: "thanks", coffee: "coffee", play: "dice" };

/** When each waiting line was written, by the match: the keys' queue keeps the words only; both live as long as the page. */
const SAID_AT = new Map<string, number[]>();

export function MatchWaiting({ client, keys, row, startGone, onBack, onTalks, frame = "screen" }: {
  client: Client; keys: ChatKeys; row: MatchRow; startGone: boolean; onBack: () => void; onTalks: () => void; frame?: "screen" | "pane";
}) {
  const [gone, setGone] = useState(startGone);
  const { open } = useLayers();
  const [lines, setLines] = useState<Array<{ text: string; at?: number }>>(() => timedLines(keys.queued(row.id), SAID_AT.get(row.id)));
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
    const at = Date.now();
    SAID_AT.set(row.id, [...(SAID_AT.get(row.id) ?? []), at]);
    setLines((was) => [...was, { text, at }]);
    setLine("");
  };

  // «…»: the feed card's sheet over their phrase (hide, report, block); hidden or blocked, the offer leaves for the talks
  const phraseId = row.phrase.id;
  const onMore = phraseId === undefined ? undefined : () => open("card-more", <MoreSheet client={client}
    card={{ id: phraseId, text: row.phrase.text, mode: row.phrase.mode, lang: LANG, like_count: 0, lat: row.phrase.lat, lon: row.phrase.lon }} onGone={() => onTalks()} />);
  const title = say("app.wait.title");
  const near = matchWho(row, storedPlace(), say);
  const left = phraseLeft(row.phrase.expires_at);
  return (
    <TalkFrame frame={frame} name="match-waiting" title={title} data={{ "data-id": row.id, "data-gone": gone ? "yes" : "no" }}>
      {gone ? (
        <>
          <Top onBack={onBack} backTestid="waiting-back" />
          <Fill mid className="rw-talks-mid" data-testid="tombstone">
            <Orb icon="fade" big />
            <Stack center><h1 className="rw-h1">{say("web.match.gone")}</h1><p className="rw-lead">{say("app.wait.gone_line")}</p></Stack>
            <AdBoxScreen ad={adFor("talk-missed")} />
          </Fill>
          <Foot col><Button icon="talks" onClick={onTalks} data-testid="to-inbox">{say("app.wait.to_talks")}</Button></Foot>
        </>
      ) : (
        <>
          <TalkTop onBack={onBack} backLabel={label("common.back")} backTestid="waiting-back" who={near.who} far={near.far && <span className="rw-talks-far" data-testid="waiting-far">{` · ${near.far}`}</span>}
            left={left?.share} words={left?.words} lifeTestid="waiting-fade">
            <TalksHelp />
            {onMore && <Round icon="more" label={`${say("app.chat.more")}: ${row.name}`} onClick={onMore} data-testid="waiting-more" />}
          </TalkTop>
          <Fill>
            <div className="rw-talks-wait" data-testid="waiting">
              <Orb icon="hourglass" big />
              <Stack center><h2 className="rw-h1">{title}</h2><p className="rw-lead">{say("app.wait.note", { name: row.name })}</p></Stack>
              <AdBoxScreen ad={adFor("waiting-reply")} />
            </div>
            <ol className="rw-talks-queue" aria-label={say("web.match.waiting")} data-testid="queued">
              {lines.map((l, i) => (
                <li key={i} className="rw-talks-ln rw-rise" data-side="mine" style={nth(l.at === undefined ? i : 0)}>
                  <p className="rw-bub" data-mine="">{l.text}</p>
                  {l.at !== undefined && <time className="rw-talks-time">{clock(l.at)}</time>}
                </li>
              ))}
            </ol>
          </Fill>
          <div className="rw-stack" data-gap="8">
            <QuickStrip items={WAIT_CHIPS.map((c) => { const words = say(chipKey(c)); return { id: c, icon: CHIP_ICON[c], label: words, onPick: () => setLine((was) => withChip(was, words)), testid: `waiting-chip-${c}` }; })} />
            <SayLine value={line} onText={setLine} onSend={send} placeholder={say("app.wait.message")} label={say("web.match.line_label")} sendLabel={say("web.match.enqueue")} off={!line.trim()} testid="queued-line" sendTestid="enqueue" />
          </div>
        </>
      )}
    </TalkFrame>
  );
}
