// newdesign4 78 `spot-pin`: the organiser writes the pinned message (spot-pin*.gen.tsx at 390/820/1440, its useful lines
// spot-pin-row.gen.tsx). The node keeps one text (PATCH /spots/:id/pinned, relay/node/src/routes/spots.ts cleanPinned): the first line
// 140 graphemes at most, each useful line 128, 20 lines in all; members see it as the feed's pinned card (75: first line, then lines).
// A chip starts a new line with its word; an empty message unpins (null). The node's refusal or a 429 is said in the note's place.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { ADS_ON } from "../shell/ads";
import { RailTablet } from "../shell/TabBar";
import { offerKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { SpotPinScreen } from "../nd4/screens/spot-pin.gen";
import { SpotPinScreenTablet } from "../nd4/screens/spot-pin-tablet.gen";
import { SpotPinScreenLaptop } from "../nd4/screens/spot-pin-laptop.gen";
import { SpotPinRow } from "../nd4/screens/spot-pin-row.gen";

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
  const [head, setHead] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [said, setSaid] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const [busy, setBusy] = useState(false);
  const going = useRef(false);
  const wide = useDrawing();
  useEffect(() => {
    let live = true;
    client.spot(id).then((r) => {
      if (!live) return;
      if (r.status === 404) return onGone();
      if (r.status !== 200 || !r.body.mine) return setSaid(say("app.spot_pin.refused"));
      const [first = "", ...rest] = (r.body.pinned ?? "").split("\n");
      setHead(first); setLines(rest);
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
  const Gen = wide === "laptop" ? SpotPinScreenLaptop : wide === "tablet" ? SpotPinScreenTablet : SpotPinScreen;
  return (
    <main className="k-screen nd-screen" data-screen="spot-pin" data-width={wide}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.spot_pin.title")}
        head={head} onHead={(e) => setHead(e.target.value.replace(/\n/g, " "))} headLabel={say("app.spot_pin.head")} headMax={HEAD_MAX}
        count={`${graphemes(head)} / ${HEAD_MAX}`} usefulText={say("app.spot_pin.useful")}
        lines={lines.map((l, i) => (
          <SpotPinRow key={i} text={l} label={say("app.spot_pin.line")} max={LINE_MAX} dropLabel={say("app.spot_pin.drop")}
            onText={(e) => setLines((was) => was.map((x, j) => j === i ? e.target.value : x))}
            onDrop={() => setLines((was) => was.filter((_, j) => j !== i))} />
        ))}
        chipTimes={say("app.spot_pin.times")} chipLost={say("app.spot_pin.lost")} chipRules={say("app.spot_pin.rules")} chipAddress={say("app.spot_pin.address")}
        onTimes={() => add(say("app.spot_pin.times"))} onLost={() => add(say("app.spot_pin.lost"))}
        onRules={() => add(say("app.spot_pin.rules"))} onAddress={() => add(say("app.spot_pin.address"))}
        note={said ?? say("app.spot_pin.note")} pinText={say("app.spot_pin.pin")} onPin={pin} busy={busy} />
      {offer && said && <OfferRefusal ads={ADS_ON} />}
    </main>
  );
}
