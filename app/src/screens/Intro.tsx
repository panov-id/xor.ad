// «How it works» (T-090, docs/design/canvas/redesign/src/entry.html reg-intro): once, after a fresh registration, four cards and then the
// place as the fifth step under the same dots (me/Place.tsx in its wizard mode). A swipe steps too (intro-swipe.ts).
// Testids: intro, intro-step (data-step 1…4), intro-next, intro-close, intro-back, intro-place.
import { type ReactNode, useRef, useState } from "react";
import { swipeStep } from "./intro-swipe.ts";
import type { Place as PlaceT } from "@sdk/place.ts";
import { label, say } from "../i18n";
import { Badge, Bubble, Button, Card, Foot, Ico, Life, Line, List, nth, Row, Say, Stack, Tile, TileFoot } from "../rw";
import { Entry, EntryTop } from "./entry-parts";
import { Place } from "./me/Place";

export const INTRO_CARDS = [
  { icon: "phrase", key: "say" },
  { icon: "imin", key: "both" },
  { icon: "tables", key: "tables" },
  { icon: "shield", key: "safe" },
] as const;

type Key = (typeof INTRO_CARDS)[number]["key"];

/** What a card shows, for the eye alone: its words say it under the picture. Nothing here can be pressed. */
function Picture({ card }: { card: Key }): ReactNode {
  const swim = (likes?: number) => <Tile className="rw-rise"><Say size="m">{say("rw.entry.swim")}</Say><TileFoot likes={likes} liked={likes === 1}><Life left={0.7} /></TileFoot></Tile>;
  if (card === "say") return (
    <div className="rw-entry-fan">
      <div><Tile className="rw-rise"><Say size="m">{say("rw.entry.lemons")}</Say><TileFoot likes={3}><Life left={0.4} /></TileFoot></Tile></div>
      <div><Tile className="rw-rise" style={nth(1)}><Say size="m">{say("rw.entry.swim_short")}</Say><TileFoot likes={2}><Life left={0.7} /></TileFoot></Tile></div>
      <div><Tile className="rw-rise" style={nth(2)}><span className="rw-lbl rw-ink">{say("rw.entry.here")}</span><Say size="l">{say("rw.entry.tavli")}</Say><Life left={0.95} wide /></Tile></div>
    </div>
  );
  if (card === "both") return (
    <Stack className="rw-entry-show">
      {swim(1)}
      <span className="rw-rise rw-entry-match" style={nth(1)}><Badge icon="hand">{say("rw.entry.matched")}</Badge></span>
      <Bubble className="rw-rise" style={nth(2)}>{say("rw.entry.hi")}</Bubble>
      <Bubble mine className="rw-rise" style={nth(3)}>{say("rw.entry.yes")}</Bubble>
    </Stack>
  );
  if (card === "tables") return (
    <Stack className="rw-entry-show" gap={16}>
      <Card className="rw-rise">
        <Line><span className="rw-ink"><Ico name="g-chess" size={40} /></span><div className="rw-grow"><p className="rw-h2">{label("web.set.chess")}</p><p className="rw-sub">{say("rw.entry.chess_note")}</p></div><Badge>{say("rw.entry.sit")}</Badge></Line>
      </Card>
      <Card className="rw-rise" style={nth(1)}>
        <Line><span className="rw-ink"><Ico name="g-durak" size={40} /></span><div className="rw-grow"><p className="rw-h2">{label("web.game.durak")}</p><p className="rw-sub">{say("rw.entry.durak_note")}</p></div></Line>
        <p className="rw-sub">{say("rw.entry.taken")}</p>
      </Card>
    </Stack>
  );
  return (
    <Stack className="rw-entry-show" gap={16}>
      {swim()}
      <List className="rw-rise" style={nth(1)}>
        <Row icon="hide" title={label("feed.hide")} />
        <Row icon="alert" title={label("web.card.complain_send")} />
        <Row icon="block" title={label("block.item")} />
      </List>
    </Stack>
  );
}

export function Intro({ onPlaced, onQr }: { onPlaced: (p: PlaceT) => void; onQr: () => void }) {
  const [n, setN] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const card = INTRO_CARDS[n];
  // the place is the fifth step, drawn by Place.tsx; back steps to card 4
  if (n === INTRO_CARDS.length) return <Place wizard onChosen={onPlaced} onBack={() => setN(n - 1)} onQr={onQr} />;
  const swipe = {
    onPointerDown: (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: React.PointerEvent) => { const o = start.current; start.current = null; if (o) setN(swipeStep(e.clientX - o.x, e.clientY - o.y, n, INTRO_CARDS.length)); },
  };
  const title = say(`rw.entry.${card.key}_title`), of = INTRO_CARDS.length + 1;
  return (
    <Entry name="intro" title={title} step={card.key} halves={swipe} form={{ "data-testid": "intro-step", "data-step": String(n + 1) }}>
      <EntryTop onBack={n > 0 ? () => setN(Math.max(0, n - 1)) : undefined} backTestid="intro-back" now={n + 1} of={of} label={say("app.intro.steps", { n: n + 1, of })}>
        <button type="button" className="rw-link rw-sub rw-entry-skip" onClick={() => setN(INTRO_CARDS.length)} data-testid="intro-close">{say("app.intro.skip")}</button>
      </EntryTop>
      <Picture card={card.key} />
      <Stack gap={8} className="rw-entry-title"><h1 className="rw-h1">{title}</h1><p className="rw-sub rw-entry-tag rw-entry-lines">{say(`rw.entry.${card.key}_text`)}</p></Stack>
      <Foot rows><Button onClick={() => setN(n + 1)} data-testid="intro-next">{say("app.intro.next")}</Button></Foot>
    </Entry>
  );
}
