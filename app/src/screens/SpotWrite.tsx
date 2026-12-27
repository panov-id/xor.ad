// A phrase into a spot: the redesign's sheet over the spot's feed (T-094). It stays mounted while the spot's screen is open, so closing
// the sheet keeps what was typed and the reason of a refusal. The answers of the node are read in spot-logic.ts.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../i18n";
import { Area, Button, Sheet } from "../rw";
import { canSaySpot, spotLine, spotSaid } from "./spot-logic";
import type { SpotLine } from "./spot-parts";

export function SpotWrite({ client, id, open, onClose, onSent, onGone }:
  { client: Client; id: string; open: boolean; onClose: () => void; onSent: (line: SpotLine) => void; onGone: () => void }) {
  const [text, setText] = useState("");
  // The node's limit (GET /limits), as in Composer.tsx; until it answers, the contract's 128.
  const [limit, setLimit] = useState(128);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<{ why: string; words: boolean } | null>(null);
  const going = useRef(false), here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  useEffect(() => { if (open) client.limits().then((l) => setLimit(l.phrase_length)).catch(() => {}); }, [client, open]);
  const can = canSaySpot(text, limit) && !refused?.words;
  async function send() {
    if (going.current || !can) return;
    going.current = true; setBusy(true); setRefused(null);
    try {
      const r = await client.saySpot(id, text.trim());
      if (!here.current) return;
      const said = spotSaid(r.status, r.body);
      if (said.state === "gone") onGone();
      else if (said.state === "refused") setRefused({ why: say(said.key), words: said.words });
      else { setText(""); onSent(said.line); onClose(); }
    } catch (e) {
      if (here.current) setRefused({ why: failedLine(e), words: false });
    } finally {
      going.current = false;
      if (here.current) setBusy(false);
    }
  }
  if (!open) return null;
  return (
    <Sheet title={say("rw.spots.write")} onClose={onClose} testid="spot-write-sheet">
      <Area label={say("rw.spots.your_phrase")} value={text} onChange={(v) => { setText(spotLine(v)); setRefused(null); }} readOnly={busy} rows={3}
        count={<span data-testid="spot-counter">{`${[...text].length} / ${limit}`}</span>} data-testid="spot-text" />
      {refused && <p className="rw-bad" role="alert" data-testid="spot-refused">{refused.why}</p>}
      <Button icon="send" wait={busy} disabled={!can} onClick={() => void send()} data-testid="spot-send">{say("rw.spots.say")}</Button>
    </Sheet>
  );
}
