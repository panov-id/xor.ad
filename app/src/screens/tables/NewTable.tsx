import { here as pathHere } from "../../base.ts";
// A new table (docs/design/canvas/redesign/src/tables.html new-table 1..3; POST /tables): 1) a game by its tile — a tap picks it, «Next» goes on;
// 2) how you play — the variant, the seats and a name nobody has to give; 3) the table as neighbours will see it, how far it is seen and how long
// it stands, and «Open the table» makes it. The web's NewTable (web screens/NewTable.tsx) through the same call (Tables.create), at the
// person's own spot and the circle the list looks in; the games, the body and the words are depth/core/new_table.ts.
// Back on every step: the step before, from step 1 out to where the person came from. Testids are the web's:
// new-table-back, new-table-step, new-table-games, new-table-game-<id>, new-table-set(-<set>), new-table-seats(-less, -more), new-table-count,
// new-table-name, new-table-next, new-table-preview, new-table-far(-<m>), new-table-for(-<min>), new-table-go, error.
//
// Not offered: Backgammon's «Short» (the node plays one backgammon) and «2 + watchers» (watchers need no
// seat: the node lets anyone watch) — a variant or seats the node cannot play (GOALS §6 question 9).
import { type ReactNode, useEffect, useRef, useState } from "react";

// the wizard's step is in the address (owner 07.11.2026): /tables/new, /tables/new/2, /tables/new/3; Back is a step back
export const WIZARD_BASE = "/tables/new";
export const stepOfPath = (path: string): number => Number(path.replace(/\/+$/, "").slice(WIZARD_BASE.length + 1)) || 1;
const stepPath = (n: number) => (n > 1 ? `${WIZARD_BASE}/${n}` : WIZARD_BASE);
import type { Client, Radius } from "@sdk/client.ts";
import { gameById, refusalCode, seatsWord, type TableCard, TABLE_NAME_MAX, tableBody } from "@sdk/new_table.ts";
import { Tables } from "@sdk/tables.ts";
import { graphemes } from "@sdk/limits.ts";
import { failedLine, label, LANG, say, sayCount } from "../../i18n";
import { capital } from "../../i18n-core";
import { storedPlace } from "../../place";
import { ADS_ON } from "../../shell/ads";
import { useMinWidth } from "../../shell/useMinWidth";
import { Button, Field, Fill, Foot, Line, Round, RwScreen, Seg, Stack, Steps, Top } from "../../rw";
import { offerKey } from "../offer-line";
import { OfferRefusal } from "../offer-refusal";
import { ErrorLine, refusedStatus } from "../me/parts";
import { BoardArt, Dots, GameTiles } from "./parts";
import { RulesAside, RulesSheet } from "./rules";
import { gameName, lineOf, TableTile, variantWord } from "./table-row";
import { back, canNext, landOn, nameRefused, next, pick, startWizard, subParts, TABLES_RADIUS, type Wizard } from "./tables-logic";
import { fullUntil, TABLES_FULL_KEY } from "./table-logic";
import { radiusText } from "../feed-radius";

// «How far»: the four circles a table may be seen in (openapi area_radius; 100 m is a phrase's only)
const FAR = [300, 1000, 3000, 10000] as const;
// «Open for» (owner 12.11.2026 «Срок на узле», db/097): four terms, 2 h to begin with
const FOR = [30, 60, 120, 240] as const;
const forText = (m: number) => (m < 60 ? say("app.nt.for_min", { n: m }) : say("app.nt.for_h", { n: m / 60 }));
/** How many tables the side panel of 1440 lists. */
const NEAR = 7;

/** The panel of 1440 beside the first and the last step: the tables open nearby, before one makes another. */
function NearAside({ client, onTable }: { client: Client; onTable?: (id: string) => void }) {
  const [items, setItems] = useState<TableCard[]>([]);
  useEffect(() => {
    const at = storedPlace();
    let live = true;
    client.tables({ lat: at.lat, lon: at.lon, radius: TABLES_RADIUS }).then((page) => { if (live) setItems((page.items as TableCard[]).slice(0, NEAR)); }, () => { /* the panel only lists: with no answer it keeps its line */ });
    return () => { live = false; };
  }, [client]);
  return (
    <>
      <h2 className="rw-h2">{say("app.tables.nearby")}</h2>
      <ul className="rw-tables-near" data-testid="new-table-near">
        {items.map((card, i) => <TableTile key={card.id} id={card.id} card={card} title={lineOf(card).title} d={i} onOpen={onTable && (() => onTable(card.id))} />)}
      </ul>
      <p className={items.length ? "rw-sub rw-tables-low" : "rw-sub"}>{say("app.tables.empty_line2")}</p>
    </>
  );
}

// `picked`: a game chosen already (the list's «Start a game»), the wizard opens on its first step with it chosen.
// `onTable`: opens a table of the side panel; without it the panel only lists them.
export function NewTable({ client, onMade, onBack, picked, onTable }: { client: Client; onMade: (id: string) => void; onBack: () => void; picked?: string; onTable?: (id: string) => void }) {
  const place = useRef(storedPlace()).current;
  const [w, setW] = useState<Wizard>(() => (picked ? pick(startWizard(), picked) : startWizard()));
  const [busy, setBusy] = useState(false);
  const [far, setFar] = useState<Radius>(TABLES_RADIUS);
  const [openFor, setOpenFor] = useState<(typeof FOR)[number]>(120);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const game = gameById(w.draft.game);
  const title = label("web.newTable.title");
  const words = label("web.register.step", { n: w.step, m: 3 });
  // a step forward pushes its address; a step back (Back, or the screen's own «back») lands by popstate
  useEffect(() => {
    const here = pathHere().replace(/\/+$/, "");
    if (!here.startsWith(WIZARD_BASE) || here === stepPath(w.step)) return;
    if (w.step > stepOfPath(here)) history.pushState({ ...(history.state as object), from: here }, "", stepPath(w.step));
    else history.replaceState(history.state, "", stepPath(w.step));
  }, [w.step]);
  useEffect(() => {
    const onPop = () => {
      const n = stepOfPath(pathHere());
      setW((cur) => {
        // Forward past the step on screen: the draft goes no further by itself, the address comes back to the step shown
        const to = landOn(cur, n);
        if (to.mend) history.replaceState(history.state, "", stepPath(cur.step));
        return to.w;
      });
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const goBack = () => {
    if (w.step > 1 && (history.state as { from?: string } | null)?.from === stepPath(w.step - 1)) { setError(null); return history.back(); }
    const before = back(w);
    if (before) { setError(null); setW(before); } else onBack();
  };

  async function make() {
    const body = tableBody(w.draft, place, far, openFor);
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    setOffer(false);
    try {
      const made = await new Tables(client).create(body);
      if (made.status === 201) return onMade(made.body.id);
      // tables-full: the list says it on top until the hour is out
      if (made.status === 429) try { localStorage.setItem(TABLES_FULL_KEY, String(fullUntil(Date.now()))); } catch { /* the note is a courtesy */ }
      const key = offerKey(made, ADS_ON);   // a link or a phone in the name: the words by the ads flag, and the offer button
      if (key) { setW(nameRefused(w)); setOffer(true); setError(say(key)); return; }
      if (refusalCode(made) === "name_refused") { setW(nameRefused(w)); setError(say("app.nt.refused_name")); } else setError(refusedStatus(made.status));
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  const go = w.step === 3 ? () => void make() : () => { if (canNext(w)) setW(next(w)); };
  const named = w.draft.name.trim();
  // seats: the stepper (new-table-2) over the node's counts; the counts themselves stay as buttons for a reader and a script
  const at = game ? Math.max(0, game.seats.indexOf(w.draft.seats ?? game.seats[0])) : 0;
  const setSeats = (n: number) => setW({ ...w, draft: { ...w.draft, seats: n } });
  const desk = useMinWidth("--bp-desktop");
  const [rules, setRules] = useState(false);
  const near = desk ? <NearAside client={client} onTable={onTable} /> : null;
  const refused = <><ErrorLine text={error} />{offer && error && <OfferRefusal ads={ADS_ON} />}</>;
  const page = (aside: ReactNode, body: ReactNode, foot: ReactNode) => (
    <RwScreen name="new-table" title={title} tab="tables" sub aside={aside} asideLabel={say(w.step === 2 ? "app.start.rules" : "app.tables.nearby")} data-step={String(w.step)}>
      <Top title={title} onBack={goBack} backIcon={w.step === 1 ? "close" : "back"} backLabel={label("common.back")} backTestid="new-table-back">
        <span data-testid="new-table-step"><Steps now={w.step} of={3} label={words} /></span>
      </Top>
      {body}
      <Foot>{foot}</Foot>
      {rules && game && <RulesSheet game={game.id} onClose={() => setRules(false)} />}
    </RwScreen>
  );
  if (w.step === 1) {
    return page(near, <>
      <Line>
        <h2 className="rw-h3 rw-grow">{say("app.nt.pick")}</h2>
        <p className="rw-sub" data-testid="new-table-caption">{game ? `${label(gameName(game))} · ${say("web.newTable.players", { n: seatsWord(game.seats) })}` : ""}</p>
      </Line>
      <GameTiles name={say("app.nt.pick")} box="new-table-games" on={w.draft.game} onPick={(id) => setW(pick(w, id))} testid={(id) => `new-table-game-${id}`} />
    </>, <Button off={!canNext(w)} onClick={go} data-testid="new-table-next">{capital(label("web.newTable.next"), LANG)}</Button>);
  }
  // step 2: the variant, the seats by the stepper, the name in its field
  if (w.step === 2 && game) {
    const seats = w.draft.seats ?? game.seats[0];
    return page(desk ? <RulesAside game={game.id} onAll={() => setRules(true)} /> : null,
      <Fill mid col className="rw-tables-how">
        <BoardArt game={game.id} className="rw-tables-mini rw-rise" />
        <h2 className="rw-h1 rw-center">{label(gameName(game))}</h2>
        <Stack gap={8}>
          <h3 className="rw-lbl">{capital(label("web.newTable.variant"), LANG)}</h3>
          <div className="rw-seg rw-tables-sets" role="group" aria-label={label("web.newTable.variant")} data-testid="new-table-set">
            {game.sets.map((st) => (
              <button key={st} type="button" id={`new-table-set-${st}`} className="rw-seg-one" lang={game.klass === "word" ? st : undefined} aria-pressed={w.draft.set === st}
                onClick={() => setW({ ...w, draft: { ...w.draft, set: st } })} data-testid={`new-table-set-${st}`}>{label(variantWord(game.id, st))}</button>
            ))}
          </div>
        </Stack>
        <Stack gap={8}>
          <h3 className="rw-lbl">{capital(label("web.newTable.seats"), LANG)}</h3>
          <div className="rw-line" role="group" aria-label={label("web.newTable.seats")} data-testid="new-table-seats">
            <Round icon="back" label={say("app.nt.fewer")} aria-disabled={at > 0 ? undefined : true} onClick={() => { if (at > 0) setSeats(game.seats[at - 1]); }} data-testid="new-table-seats-less" />
            <div className="rw-tables-num" aria-live="polite">
              <span hidden data-testid="new-table-count">{seats}</span>
              {sayCount("app.nt.seats", seats)}<Dots seated={1} seats={seats} />
            </div>
            <Round icon="chev" label={say("app.nt.more")} aria-disabled={at < game.seats.length - 1 ? undefined : true} onClick={() => { if (at < game.seats.length - 1) setSeats(game.seats[at + 1]); }} data-testid="new-table-seats-more" />
          </div>
        </Stack>
        <Field label={say("app.nt.name")} icon="pen" value={w.draft.name} maxLength={TABLE_NAME_MAX} autoComplete="off" data-testid="new-table-name"
          onChange={(v) => setW({ ...w, draft: { ...w.draft, name: graphemes(v, TABLE_NAME_MAX) } })} />
        {refused}
      </Fill>,
      <Button icon="eye" onClick={go} data-testid="new-table-next"><span data-testid="new-table-preview">{say("app.nt.preview")}</span></Button>);
  }
  // step 3: the card as the list will show it, how far it is seen, how long it stands open
  if (w.step === 3 && game && w.draft.set) {
    const seats = w.draft.seats ?? game.seats[0];
    const head = subParts([...new Set([label(gameName(game)), label(variantWord(game.id, w.draft.set))])]);
    return page(near,
      <Fill mid col className="rw-tables-see">
        <Stack gap={8}>
          <h2 className="rw-lbl">{say("app.nt.see")}</h2>
          <ul className="rw-card rw-tables-seen">
            <TableTile card={{ game: game.klass, set: w.draft.set, playing: 1, free_seats: seats - 1, watching: 0 }} title={named || head} meta={[radiusText(far), sayCount("app.nt.seats", seats), ...(named ? [head] : [])].join(" · ")} />
          </ul>
        </Stack>
        <Stack gap={8}>
          <h3 className="rw-lbl">{say("app.nt.far")}</h3>
          <Seg<number> label={say("app.nt.far")} testid="new-table-far" value={far} onPick={(r) => setFar(r as Radius)} choices={FAR.map((r) => ({ value: r, label: radiusText(r), testid: `new-table-far-${r}` }))} />
        </Stack>
        <Stack gap={8}>
          <h3 className="rw-lbl">{say("app.nt.for")}</h3>
          <Seg label={say("app.nt.for")} testid="new-table-for" value={openFor} onPick={setOpenFor} choices={FOR.map((m) => ({ value: m, label: forText(m), testid: `new-table-for-${m}` }))} />
        </Stack>
        <p className="rw-sub rw-center">{say("app.nt.anon")}</p>
        {refused}
      </Fill>,
      <Button icon="check" wait={busy} onClick={go} data-testid="new-table-go">{say("app.nt.open")}</Button>);
  }
  // a step with no game or variant chosen cannot be reached (canNext asks for both); nothing is drawn
  return null;
}
