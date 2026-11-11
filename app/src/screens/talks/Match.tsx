// w3_match (sosed Dusk, mobile): two faces and the hand between them, "you and Nino are both in", the two phrases
// that met, "Let's talk" and "Not now" — the web's useMatch moves: keys.consent (POST consent with this device's
// chat key), client.decline and its undo. Once I said yes (here, or the node remembers it) the screen is the wait (w3_match-waiting, MatchWaiting.tsx).
// What to show is talks-logic.ts matchView. Testids (the web's): talk, not-now, match-hint, error.
// The keys are the seat's (App.tsx chatKeys, depth/web-platform/chat/keys.ts chatKeysFor); my initial from my profile.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChatKeys } from "@platform/chat/keys.ts";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, say } from "../../i18n";
import { MatchOfferScreen } from "../../nd4/screens/match-offer.gen";
import { MatchOfferScreenTablet } from "../../nd4/screens/match-offer-tablet.gen";
import { useDrawing } from "../../nd4/drawing";
import { Screen } from "../../shell/Screen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { matchExit } from "./match-exit";
import { MatchWaiting } from "./MatchWaiting";
import { ownFade, ownLeft } from "../feed-logic";
import { matchView, matchWho, type MatchRow } from "./talks-logic";
import { storedPlace } from "../../place";


const EXIT_FALLBACK_MS = 1500;

// No back button on the sheet: the system Back leaves it, onto the inbox it was opened over.
/** `frame`: a screen of its own (the phone; at 834 kypros-tablet.html 110/111 with the tablet rail), or the right pane beside the talks
 * (kypros-laptop.html draws only the list there, so the pane holds the phone's drawing), as Chat's. */
export function TalkFrame({ frame, name, title, data, children }: { frame: "screen" | "pane"; name: string; title: string; data: { [k: `data-${string}`]: string | undefined }; children: ReactNode }) {
  const tablet = useDrawing() === "tablet";
  return frame === "screen"
    ? tablet
      // the archive's tablet frame (nd4-kit.css main.nd-screen[data-width="tablet"]): the rail at 16, the drawing from 112 to 16 off each edge
      ? <Screen name={name} title={title} className="k-screen nd-screen" data-width="tablet" {...data}><RailTablet active="chats" />
          <div style={{ position: "absolute", left: 112, top: 16, right: 16, bottom: 16, display: "flex", flexDirection: "column" }}>{children}</div></Screen>
      : <Screen name={name} title={title} className="k-screen" {...data}><div className="k-col">{children}<Rail active="chats" /></div></Screen>
    : <section className="k-ch-pane" aria-label={title} data-pane={name} {...data}><div className="k-col">{children}</div></section>;
}

export function Match({ client, keys, row, onAgreed, onWaiting, onBack, onTalks, frame = "screen" }: {
  client: Client; keys: ChatKeys; row: MatchRow;
  onAgreed: (chatId: string) => void; onWaiting: (row: MatchRow) => void; onBack: () => void; onTalks: () => void; frame?: "screen" | "pane";
}) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState("");
  // MOTION.md 04: the card goes out (.96, fades) before the screen turns into the wait or the chat; `after` runs when the exit has played.
  const [leaving, setLeaving] = useState(false);
  const drawing = useDrawing();
  const exit = useRef(matchExit(EXIT_FALLBACK_MS)).current;
  useEffect(() => exit.dispose, [exit]);
  const leave = (go: () => void) => { setLeaving(true); exit.leave(go); };
  const left_ = exit.left;
  useEffect(() => { client.profile().then((p) => setMe(String((p as { name?: string }).name ?? ""))).catch(() => setMe("")); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const view = matchView(row, { agreed, declined });

  const talk = () => {
    setBusy(true); setError(null);
    keys.consent(row.id).then((answer) => {
      if (answer.status !== 200) throw new Error(`consent: ${answer.status}`);
      const chat = answer.body.state === "agreed" ? answer.body.chat_id : undefined;
      leave(() => { if (chat) onAgreed(chat); else { setAgreed(true); onWaiting({ ...row, my_consent: "waiting" }); } });
    }).catch((e: Error) => setError(failedLine(e))).finally(() => setBusy(false));
  };
  const notNow = () => {
    setBusy(true); setError(null);
    (declined ? client.undoDecline(row.id) : client.decline(row.id)).then((answer) => {
      if (answer.status !== 204) throw new Error(`decline: ${answer.status}`);
      if (!declined) keys.dropQueued(row.id);
      setDeclined(!declined);
    }).catch((e: Error) => setError(failedLine(e))).finally(() => setBusy(false));
  };

  if (view === "waiting" || view === "gone") return <MatchWaiting client={client} keys={keys} row={row} startGone={view === "gone"} onBack={onBack} onTalks={onTalks} frame={frame} />;
  const title = say("app.match.both", { name: row.name });
  const left = row.phrase.expires_at === undefined ? null : ownLeft(row.phrase.expires_at, Date.now());
  const near = matchWho(row, storedPlace(), say);
  const whoLine = near.far ? `${near.who} · ${near.far}` : near.who;
  const Offer = frame === "screen" && drawing === "tablet" ? MatchOfferScreenTablet : MatchOfferScreen;
  // kypros-phone.html screen 110, generated: the app gives the words and the moves. The wrapper keeps the card's way out (MOTION.md 04).
  return (
    <TalkFrame frame={frame} name="match" title={title} data={{ "data-id": row.id, "data-view": view }}>
        <div className="k-tk-offer" style={{ flex: 1, minHeight: 0, padding: 0 }} data-leaving={leaving ? "" : undefined} onAnimationEnd={(e) => { if (e.target === e.currentTarget && leaving) left_(); }}>
          <Offer backLabel={label("common.back")} onBack={onBack} title={say("app.match.pill")} who={whoLine}
            quoteLabel={say("app.match.they_said", { name: row.name })} text={row.phrase.text}
            fadeShown={left !== null} fade={left ? ownFade(left.left) : "0%"} fadeText={left ? (left.h ? say("app.my.left_hm", { h: left.h, m: left.m }) : say("app.my.left_m", { m: left.m })) : ""}
            hint={say(view === "they-agreed" ? "web.match.agreed" : "app.match.hint")}
            error={error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
            laterLabel={say(declined ? "inbox.undo" : "app.match.not_now")} laterPressed={declined} laterOff={busy || leaving} onLater={() => { if (!busy && !leaving) notNow(); }}
            talkText={say("app.match.talk")} talkOff={busy || declined || leaving} onTalk={() => { if (!busy && !declined && !leaving) talk(); }} />
        </div>
    </TalkFrame>
  );
}
