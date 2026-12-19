import { here as pathHere } from "../../base.ts";
// A new table (sosed Dusk w3_new-table-1..3; POST /tables): 1) a game by its tile — a tap picks it, «Next» goes on;
// 2) how you play — the variant, the seats and a name nobody has to give; 3) the table as neighbours will see it, and
// «Sit at the table» makes it. The web's NewTable (web screens/NewTable.tsx) through the same call (Tables.create), at the
// person's own spot and the circle the list looks in; the games, the body and the words are depth/core/new_table.ts.
// Back on every step: the step before, from step 1 out to where the person came from. Testids are the web's:
// new-table-back, new-table-step, new-table-games, new-table-game-<id>, new-table-set(-<set>), new-table-seats(-<n>),
// new-table-name, new-table-next, new-table-preview, new-table-go, error.
//
// Not compared with the sheet: Backgammon's «Short» (the node plays one backgammon) and «2 + watchers» (watchers need no
// seat: the node lets anyone watch) — a variant or seats the node cannot play are not offered (GOALS §6 question 9).
import { useEffect, useRef, useState } from "react";

// the wizard's step is in the address (owner 07.11.2026): /tables/new, /tables/new/2, /tables/new/3; Back is a step back
export const WIZARD_BASE = "/tables/new";
export const stepOfPath = (path: string): number => Number(path.replace(/\/+$/, "").slice(WIZARD_BASE.length + 1)) || 1;
const stepPath = (n: number) => (n > 1 ? `${WIZARD_BASE}/${n}` : WIZARD_BASE);
import type { Client } from "@sdk/client.ts";
import { GAMES, gameById, refusalCode, seatsWord, TABLE_NAME_MAX, tableBody } from "@sdk/new_table.ts";
import { Tables } from "@sdk/tables.ts";
import { graphemes } from "@sdk/limits.ts";
import { failedLine, label, say, sayCount } from "../../i18n";
import { storedPlace } from "../../place";
import { ADS_ON } from "../../shell/ads";
import { NdIcon } from "../../shell/NdIcon";
import { offerKey } from "../offer-line";
import { OfferRefusal } from "../offer-refusal";
import { Rail, RailTablet } from "../../shell/TabBar";
import { ErrorLine, refusedStatus } from "../me/parts";
import { gameIcon, gameName, variantWord } from "./table-row";
import { back, canNext, landOn, nameRefused, next, pick, startWizard, TABLES_RADIUS, tileText, type Wizard } from "./tables-logic";
import { fullUntil, TABLES_FULL_KEY } from "./table-logic";
import { NewTableGameScreen } from "../../nd4/screens/new-table-game.gen";
import { NewTableGameScreenTablet } from "../../nd4/screens/new-table-game-tablet.gen";
import { NewTableGameScreenLaptop } from "../../nd4/screens/new-table-game-laptop.gen";
import { NewTableHowScreen } from "../../nd4/screens/new-table-how.gen";
import { NewTableHowScreenTablet } from "../../nd4/screens/new-table-how-tablet.gen";
import { NewTableHowScreenLaptop } from "../../nd4/screens/new-table-how-laptop.gen";
import { NewTableSetOnScreen } from "../../nd4/screens/new-table-set-on.gen";
import { NewTableSetOffScreen } from "../../nd4/screens/new-table-set-off.gen";
import { NewTableSeeScreen } from "../../nd4/screens/new-table-see.gen";
import { NewTableSeeScreenTablet } from "../../nd4/screens/new-table-see-tablet.gen";
import { NewTableSeeScreenLaptop } from "../../nd4/screens/new-table-see-laptop.gen";
import { radiusText } from "../feed-radius";
import type { Radius } from "@sdk/client.ts";

// screen 85's «How far»: the four circles a table may be seen in (openapi area_radius; 100 m is a phrase's only)
const FAR = [300, 1000, 3000, 10000] as const;
type FarId = `r${(typeof FAR)[number]}`;
// screen 85's «Open for» (owner 12.11.2026 «Срок на узле», db/097): the archive's four chips, 2 h lit as the archive draws it
const FOR = [30, 60, 120, 240] as const;
type ForId = `m${(typeof FOR)[number]}`;
const byFor = <T,>(of: (m: (typeof FOR)[number]) => T) => Object.fromEntries(FOR.map((m) => [`m${m}`, of(m)])) as Record<ForId, T>;
const forText = (m: number) => (m < 60 ? say("app.nt.for_min", { n: m }) : say("app.nt.for_h", { n: m / 60 }));
const byFar = <T,>(of: (r: (typeof FAR)[number]) => T) => Object.fromEntries(FAR.map((r) => [`r${r}`, of(r)])) as Record<FarId, T>;
import { useDrawing } from "../../nd4/drawing";

type GameId = (typeof GAMES)[number]["id"];
const byGame = <T,>(of: (id: GameId) => T) => Object.fromEntries(GAMES.map((g) => [g.id, of(g.id)])) as Record<GameId, T>;

// `picked`: a game chosen already (the wide tables' «Start a game»), the wizard opens on its first step with it chosen.
export function NewTable({ client, onMade, onBack, picked }: { client: Client; onMade: (id: string) => void; onBack: () => void; picked?: string }) {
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
  const drawing = useDrawing();
  // docs/newdesign4 screen 83 (family new-table-game): on the phone the first step is the archive's screen whole; the app lights the chosen
  if (w.step === 1) {
    const Drawn = drawing === "laptop" ? NewTableGameScreenLaptop : drawing === "tablet" ? NewTableGameScreenTablet : NewTableGameScreen;
    return (
      <main className="k-screen nd-screen" data-screen="new-table" data-step="1" data-width={drawing}>
        {drawing === "laptop" && <Rail active="tables" />}{drawing === "tablet" && <RailTablet active="tables" />}
        <Drawn backLabel={label("common.back")} onBack={goBack} title={title} stepLabel={words} question={say("app.nt.pick")}
          tileLabel={byGame((id) => tileText(id, label(gameName(gameById(id)!)), say("app.nt.needs_sight")))} on={byGame((id) => w.draft.game === id)} off={byGame((id) => w.draft.game !== id)}
          onPick={byGame((id) => () => setW(pick(w, id)))}
          caption={game ? `${label(gameName(game))} · ${say("web.newTable.players", { n: seatsWord(game.seats) })}` : ""}
          nextText={label("web.newTable.next")} shut={!canNext(w)} onNext={go} />
      </main>
    );
  }
  // docs/newdesign4 screen 84 (family new-table-how): the variants are the archive's cards (new-table-set-on/off), the name the app's input in its pill
  if (w.step === 2 && game) {
    const Drawn = drawing === "laptop" ? NewTableHowScreenLaptop : drawing === "tablet" ? NewTableHowScreenTablet : NewTableHowScreen;
    const seats = w.draft.seats ?? game.seats[0];
    return (
      <main className="k-screen nd-screen" data-screen="new-table" data-step="2" data-width={drawing}>
        {drawing === "laptop" && <Rail active="tables" />}{drawing === "tablet" && <RailTablet active="tables" />}
        <Drawn backLabel={label("common.back")} onBack={goBack} title={title} stepLabel={words} icon={<NdIcon name={gameIcon(game.id)} />} game={label(gameName(game))}
          variantLabel={label("web.newTable.variant")} seatsLabel={label("web.newTable.seats")} seats={String(seats)}
          sets={game.sets.map((st) => {
            const Card = w.draft.set === st ? NewTableSetOnScreen : NewTableSetOffScreen;
            return <Card key={st} id={`new-table-set-${st}`} name={label(variantWord(game.id, st))} lang={game.klass === "word" ? st : undefined} onPick={() => setW({ ...w, draft: { ...w.draft, set: st } })} />;
          })}
          lessLabel={say("app.nt.fewer")} less={at > 0} onLess={() => { if (at > 0) setSeats(game.seats[at - 1]); }}
          moreLabel={say("app.nt.more")} more={at < game.seats.length - 1} onMore={() => { if (at < game.seats.length - 1) setSeats(game.seats[at + 1]); }}
          seatsLine={sayCount("app.nt.seats", seats)}
          name={<input className="k-tb-name-in" aria-label={say("app.nt.name")} placeholder={say("app.nt.name")} value={w.draft.name} maxLength={TABLE_NAME_MAX} autoComplete="off" data-testid="new-table-name"
            onChange={(e) => setW({ ...w, draft: { ...w.draft, name: graphemes(e.target.value, TABLE_NAME_MAX) } })} />}
          error={<><ErrorLine text={error} />{offer && error && <OfferRefusal ads={ADS_ON} />}</>} nextText={say("app.nt.preview")} onNext={go} />
      </main>
    );
  }
  // docs/newdesign4 screen 85 (family new-table-see): the archive's row with the table's words, «How far» the node's circles
  if (w.step === 3 && game && w.draft.set) {
    const Drawn = drawing === "laptop" ? NewTableSeeScreenLaptop : drawing === "tablet" ? NewTableSeeScreenTablet : NewTableSeeScreen;
    const seats = w.draft.seats ?? game.seats[0];
    const head = `${label(gameName(game))} · ${label(variantWord(game.id, w.draft.set))}`;
    return (
      <main className="k-screen nd-screen" data-screen="new-table" data-step="3" data-width={drawing}>
        {drawing === "laptop" && <Rail active="tables" />}{drawing === "tablet" && <RailTablet active="tables" />}
        <Drawn backLabel={label("common.back")} onBack={goBack} title={title} stepLabel={words} seeLabel={say("app.nt.see")} icon={<NdIcon name={gameIcon(game.id)} />}
          game={named || head} line={[radiusText(far), sayCount("app.nt.seats", seats), ...(named ? [head] : [])].join(" · ")}
          dots={Array.from({ length: seats }, (_, k) => <i key={k} className="k-tb-dot" data-on={k === 0 ? "yes" : undefined} />)}
          sitText={say("app.nt.sit")} farLabel={say("app.nt.far")} farText={byFar((r) => radiusText(r))}
          on={byFar((r) => far === r)} off={byFar((r) => far !== r)} onFar={byFar((r) => () => setFar(r))}
          forLabel={say("app.nt.for")} forText={byFor(forText)} forOn={byFor((m) => openFor === m)} forOff={byFor((m) => openFor !== m)} onFor={byFor((m) => () => setOpenFor(m))}
          note={say("app.nt.anon")} error={<><ErrorLine text={error} />{offer && error && <OfferRefusal ads={ADS_ON} />}</>} goText={say("app.nt.open")} busy={busy} onGo={go} />
      </main>
    );
  }
  // a step with no game or variant chosen cannot be reached (canNext asks for both); nothing is drawn
  return null;
}
