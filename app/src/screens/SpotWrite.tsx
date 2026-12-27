// A phrase into a spot: the redesign's sheet over the spot's feed (T-094). The words, the send under way and the reason of a refusal live in the
// seat's SpotDrafts (spot-logic.ts, T-095), not here: a sheet closed or a screen left while the node is reading loses nothing, and the answer is
// met by whoever is on the spot's screen then. With the sheet closed the reason stands on the screen itself.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, say } from "../i18n";
import { Area, Button, Chip, Round, Sheet, Toast } from "../rw";
import { canSaySpot, inTime, type SpotDrafts, type SpotEnd, spotLine, spotSaid } from "./spot-logic";
import type { SpotLine } from "./spot-parts";

export function SpotWrite({ client, id, drafts, open, onClose, onSent, onGone }:
  { client: Client; id: string; drafts: SpotDrafts; open: boolean; onClose: () => void; onSent: (line: SpotLine) => void; onGone: () => void }) {
  const { text, busy, refused } = useSyncExternalStore(drafts.watch, useCallback(() => drafts.of(id), [drafts, id]));
  // The node's limit (GET /limits), as in Composer.tsx; until it answers, the contract's 128.
  const [limit, setLimit] = useState(128);
  useEffect(() => { if (open) client.limits().then((l) => setLimit(l.phrase_length)).catch(() => {}); }, [client, open]);
  useEffect(() => drafts.onEnd(id, (end) => { if (end.state === "gone") return onGone(); onSent(end.line); onClose(); }));
  const can = canSaySpot(text, limit) && !refused?.words;
  const post = async (words: string): Promise<SpotEnd> => {
    try {
      const r = await inTime(client.saySpot(id, words));
      const said = spotSaid(r.status, r.body);
      return said.state === "refused" ? { state: "refused", why: say(said.key), words: said.words } : said.state === "gone" ? { state: "gone", why: say("rw.spots.send_failed") } : said;
    } catch (e) { return { state: "refused", why: failedLine(e), words: false }; }
  };
  if (!open) return refused && <p className="rw-bad rw-col" role="alert" data-testid="spot-unsent">{refused.why}</p>;
  return (
    <Sheet title={say("rw.spots.write")} onClose={onClose} testid="spot-write-sheet">
      <Area label={say("rw.spots.your_phrase")} value={text} onChange={(v) => drafts.type(id, spotLine(v))} readOnly={busy} rows={3}
        count={<span data-testid="spot-counter">{`${[...text].length} / ${limit}`}</span>} data-testid="spot-text" />
      {refused && <p className="rw-bad" role="alert" data-testid="spot-refused">{refused.why}</p>}
      <Button icon="send" wait={busy} disabled={!can} onClick={() => { if (can) void drafts.send(id, post); }} data-testid="spot-send">{say("rw.spots.say")}</Button>
    </Sheet>
  );
}

/** A phrase that did not go, met on the app's sections (App.tsx) outside its spot: the reason and the way back to the words. */
export function SpotUnsent({ drafts, onOpen }: { drafts: SpotDrafts; onOpen: (id: string) => void }) {
  const last = useSyncExternalStore(drafts.watch, drafts.unsent);
  if (!last) return null;
  return (
    <Toast testid="spot-unsent-away">
      <span className="rw-grow rw-spots-away">{last.why}</span>
      <Chip onClick={() => onOpen(last.id)} data-testid="spot-unsent-open">{say("rw.spots.to_spot")}</Chip>
      <Round icon="close" label={label("common.close")} onClick={() => drafts.putAway()} data-testid="spot-unsent-close" />
    </Toast>
  );
}
