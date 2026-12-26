// Both liked (redesign, talks.html match, match-they-agreed): the waving hand, «You are both in», who and how far, their phrase with what is
// left of it, "Let's talk" and "Not now" — the web's useMatch moves: keys.consent (POST consent with this device's
// chat key), client.decline and its undo. Once I said yes (here, or the node remembers it) the screen is the wait (MatchWaiting.tsx).
// What to show is talks-logic.ts matchView. Testids (the web's): talk, not-now, match-hint, error; plus match-back, match-help, match-text, match-fade.
// The keys are the seat's (App.tsx chatKeys, depth/web-platform/chat/keys.ts chatKeysFor).
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChatKeys } from "@platform/chat/keys.ts";
import type { Client } from "@sdk/client.ts";
import { failedLine, say } from "../../i18n";
import { Button, Card, Fill, Foot, Ico, Life, Orb, Round, RwScreen, Say, Stack, Top } from "../../rw";
import { Tour } from "../../shell/Tour";
import { markTourSeen } from "../../shell/tour-logic";
import { matchExit } from "./match-exit";
import { MatchWaiting } from "./MatchWaiting";
import { TALKS_TOUR, talksTourSteps } from "./Inbox";
import { ownLeft, PHRASE_SPAN_MIN } from "../feed-logic";
import { matchView, matchWho, type MatchRow } from "./talks-logic";
import { storedPlace } from "../../place";

const EXIT_FALLBACK_MS = 1500;

/** `frame`: a screen of its own (the phone, the tablet with its rail), or the pane beside the talks (1440), as Chat's. */
export function TalkFrame({ frame, name, title, data, children }: { frame: "screen" | "pane"; name: string; title: string; data: { [k: `data-${string}`]: string | undefined }; children: ReactNode }) {
  const inner = <div className="rw-talks-deep">{children}</div>;
  return frame === "screen"
    ? <RwScreen name={name} title={title} tab="chats" sub aside={null} {...data}>{inner}</RwScreen>
    : <section className="rw-talks-pane" aria-label={title} data-pane={name} {...data}>{inner}</section>;
}

/** «?» in the head of an offer: the tour of the talks. */
export function TalksHelp() {
  const [tour, setTour] = useState(false);
  return (
    <>
      <Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="match-help" />
      {tour && <Tour steps={talksTourSteps()} onClose={() => { markTourSeen(TALKS_TOUR); setTour(false); }} />}
    </>
  );
}

/** What is left of a phrase: the bar's share and its words; null with no end known or past it. */
export function phraseLeft(expiresAt: number | undefined): { share: number; words: string } | null {
  const left = expiresAt === undefined ? null : ownLeft(expiresAt, Date.now());
  return left && { share: left.left / PHRASE_SPAN_MIN, words: left.h ? say("app.my.left_hm", { h: left.h, m: left.m }) : say("app.my.left_m", { m: left.m }) };
}

export function Match({ client, keys, row, onAgreed, onWaiting, onBack, onTalks, frame = "screen" }: {
  client: Client; keys: ChatKeys; row: MatchRow;
  onAgreed: (chatId: string) => void; onWaiting: (row: MatchRow) => void; onBack: () => void; onTalks: () => void; frame?: "screen" | "pane";
}) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // MOTION.md 04: the card goes out (.96, fades) before the screen turns into the wait or the chat; `after` runs when the exit has played.
  const [leaving, setLeaving] = useState(false);
  const exit = useRef(matchExit(EXIT_FALLBACK_MS)).current;
  useEffect(() => exit.dispose, [exit]);
  const leave = (go: () => void) => { setLeaving(true); exit.leave(go); };
  const left_ = exit.left;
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
  const near = matchWho(row, storedPlace(), say);
  const left = phraseLeft(row.phrase.expires_at);
  return (
    <TalkFrame frame={frame} name="match" title={title} data={{ "data-id": row.id, "data-view": view }}>
      <Top onBack={onBack} backTestid="match-back"><TalksHelp /></Top>
      {/* the wrapper is what goes out before the move (MOTION.md 04) */}
      <div className="rw-talks-offer" data-leaving={leaving ? "" : undefined} onAnimationEnd={(e) => { if (e.target === e.currentTarget && leaving) left_(); }}>
        <Fill mid className="rw-talks-mid">
          <Orb icon="hand" hero big wave />
          <Stack gap={8} center>
            <h1 className="rw-h1">{say("app.match.pill")}</h1>
            <p className="rw-h3">{near.far ? `${near.who} · ${near.far}` : near.who}</p>
          </Stack>
          <Card className="rw-talks-quote rw-rise">
            <p className="rw-lbl">{say("app.match.they_said", { name: row.name })}</p>
            <Say data-testid="match-text">{row.phrase.text}</Say>
            {left && <Life left={left.share} data-testid="match-fade">{left.words}</Life>}
          </Card>
          {view === "they-agreed"
            ? <p className="rw-chip rw-pop" data-on="" data-testid="match-hint"><Ico name="check" size={20} />{say("web.match.agreed")}</p>
            : <p className="rw-sub rw-center" data-testid="match-hint">{say("app.match.hint")}</p>}
          {error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>}
        </Fill>
        <Foot col>
          <Button kind="soft" fit aria-pressed={declined} off={busy || leaving} onClick={notNow} data-testid="not-now">{say(declined ? "inbox.undo" : "app.match.not_now")}</Button>
          <Button icon="talks" off={busy || declined || leaving} onClick={talk} data-testid="talk">{say("app.match.talk")}</Button>
        </Foot>
      </div>
    </TalkFrame>
  );
}
