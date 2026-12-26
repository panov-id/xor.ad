// newdesign4 78 `spot-pin`: the organiser writes the pinned message, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html).
// The node keeps one text (PATCH /spots/:id/pinned, relay/node/src/routes/spots.ts cleanPinned): the first line
// 140 graphemes at most, each useful line 128, 20 lines in all; members see it as the feed's pinned card (75: first line, then lines).
// A chip starts a new line with its word; an empty message unpins (null). The node's refusal or a 429 is said in the note's place.
import { useEffect, useRef, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { label, say } from "../i18n";
import { Area, Button, Chip, Fill, Foot, Ico, List, nth, RwScreen, Top } from "../rw";
import { ADS_ON } from "../shell/ads";
import { offerKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { pinnedIcon, SpotHelp, SpotOwn } from "./spot-parts";

export const HEAD_MAX = 140;
export const LINE_MAX = 128;
export const LINES_MAX = 19; // 20 lines on the node, the first one is the head

const graphemes = (s: string): number => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].length;

/** The one text the node keeps: the head, then every useful line that is not blank; nothing at all unpins. */
export function pinnedText(head: string, lines: string[], chips: string[] = []): string | null {
  // a chip's own word with nothing after it («Times:») says nothing to members, so it is left out like a blank line
  const bare = new Set(chips.map((w) => `${w}:`));
  const kept = [head.replace(/\s*\n\s*/g, " ").trim(), ...lines.map((l) => l.trim()).filter((l) => l.length > 0 && !bare.has(l))];
  return kept.join("\n").trim().length === 0 ? null : kept.join("\n");
}

export const BYTES_MAX = 4096;

export function SpotPin({ client, id, onBack, onGone, onPinned }:
  { client: Client; id: string; onBack: () => void; onGone: () => void; onPinned: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [head, setHead] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [said, setSaid] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const [busy, setBusy] = useState(false);
  const going = useRef(false);
  useEffect(() => {
    let live = true;
    client.spot(id).then((r) => {
      if (!live) return;
      if (r.status === 404) return onGone();
      if (r.status !== 200 || !r.body.mine) return setSaid(say("app.spot_pin.refused"));
      const [first = "", ...rest] = (r.body.pinned ?? "").split("\n");
      setSpot(r.body);
      // the fields are open before the node answers: what is typed by then stays, the kept lines go above it
      setHead((was) => was || first); setLines((was) => [...rest, ...was].slice(0, LINES_MAX));
    }, (e) => { if (live) setSaid(say("app.spot_pin.refused")); console.error(e); });
    return () => { live = false; };
  }, [client, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = (word: string) => setLines((was) => was.length >= LINES_MAX ? was : [...was, `${word}: `]);
  const pin = async () => {
    if (going.current) return;
    const chips = ["times", "lost", "rules", "address"].map((k) => say(`app.spot_pin.${k}`));
    const text = pinnedText(head, lines, chips);
    // the node trims the whole text, so an empty first line would make the first useful line the head
    if (text !== null && head.trim().length === 0) return setSaid(say("app.spot_pin.head_first"));
    if (graphemes(head.trim()) > HEAD_MAX || lines.some((l) => graphemes(l.trim()) > LINE_MAX)
      || (text !== null && new TextEncoder().encode(text).length > BYTES_MAX)) return setSaid(say("app.spot_pin.too_long"));
    going.current = true; setBusy(true); setSaid(null); setOffer(false);
    try {
      const r = await client.pinSpot(id, text);
      if (r.status === 404) return onGone();
      if (r.status === 200) return onPinned();
      if (r.status === 429) setSaid(say("app.spot_mine.too_often", { n: Math.max(1, Math.ceil((r.retryAfter ?? 60) / 60)) }));
      else {
        // the moderation model's refusal carries its reason; any other refusal is said plainly
        const key = offerKey(r, ADS_ON);   // a link or a phone: the words by the ads flag, and the offer button
        setOffer(key !== null);
        const why = (r.body as { reason?: unknown } | null)?.reason;
        setSaid(key ? say(key) : typeof why === "string" && why.length > 0 ? why : say("app.spot_pin.refused"));
      }
    } catch (e) { setSaid(say("app.spot_pin.refused")); console.error(e); } finally { going.current = false; setBusy(false); }
  };
  return (
    <RwScreen name="spot-pin" title={say("app.spot_pin.title")} tab="feed" sub
      aside={<SpotOwn client={client} id={id} spot={spot} at="spot-pin" />} asideLabel={say("app.spot_mine.title")}>
      <Top title={say("app.spot_pin.title")} onBack={onBack} backIcon="close" backLabel={say("common.back")} backTestid="spot-pin-back" col><SpotHelp /></Top>
      <Fill mid col className="rw-spots-pin">
        <Area label={say("app.spot_pin.head")} quiet value={head} onChange={(v) => setHead(v.replace(/\n/g, " "))} maxLength={HEAD_MAX} rows={2}
          count={<span data-testid="spot-pin-count">{`${graphemes(head)} / ${HEAD_MAX}`}</span>} data-testid="spot-pin-head" />
        <p className="rw-lbl">{label("app.spot_pin.useful")}</p>
        {lines.length > 0 && (
          <List className="rw-rise" style={nth(1)}>
            {lines.map((l, i) => (
              <div key={i} className="rw-row rw-spots-line">
                <Ico name={pinnedIcon(l)} size={24} />
                <textarea rows={1} value={l} aria-label={say("app.spot_pin.line")} maxLength={LINE_MAX} onChange={(e) => { const v = e.target.value.replace(/\n/g, " "); setLines((was) => was.map((x, j) => j === i ? v : x)); }} data-testid="spot-pin-row" />
                <button type="button" className="rw-spots-drop" aria-label={say("app.spot_pin.drop")} onClick={() => setLines((was) => was.filter((_, j) => j !== i))} data-testid="spot-pin-drop"><Ico name="close" size={20} /></button>
              </div>
            ))}
          </List>
        )}
        <div className="rw-spots-plus">
          {["times", "lost", "rules", "address"].map((k) => <Chip key={k} icon="plus" onClick={() => add(say(`app.spot_pin.${k}`))} data-testid="spot-pin-chip">{say(`app.spot_pin.${k}`)}</Chip>)}
        </div>
        <p className="rw-sub rw-spots-mid" role="status" data-testid="spot-pin-note">{said ?? say("app.spot_pin.note")}</p>
        {offer && said && <OfferRefusal ads={ADS_ON} />}
      </Fill>
      <Foot col className="rw-spots-one"><Button icon="pin" wait={busy} onClick={pin} data-testid="spot-pin-save">{say("app.spot_pin.pin")}</Button></Foot>
    </RwScreen>
  );
}
