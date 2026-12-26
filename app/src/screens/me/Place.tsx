// The place (T-090, docs/design/canvas/redesign/src/entry.html place, reg-place; in «Me» me.html me-place): a city typed (the offline list,
// depth/core/place.ts searchCities — nothing leaves the device to name a place), a point pasted from a map, a recent one, or the way to
// the place's QR. Our own map (place-map.ts: land tiles from app/public/geo, the device's cities, the circle) stands beside the form from
// 820 and fills the screen on «On the map»: drag it, pinch or wheel it through the radius steps. «Done» and «Here» keep its centre where
// the web keeps a place ("place.v1", storePlace, the same shape), named by the nearest city. The radius is shown, not kept: the feed keeps
// its own chips (the stored shape has no radius). `wizard`: the fifth step of «how it works» (screens/Intro.tsx), the same body under the dots.
// Testids (the web's): place-search, place-city, place-point, place-qr, error; new: place-now, place-map, place-radius, place-near, place-here.
import { type FormEvent, type PointerEvent as PEvent, useContext, useEffect, useRef, useState, type WheelEvent } from "react";
import type { Radius } from "@sdk/client.ts";
import { type City, nameOf, parsePoint, type Place as PlaceT, searchCities, storePlace } from "@sdk/place.ts";
import { LANG, say } from "../../i18n";
import { recentPlaces, rememberPlace, storedPlace } from "../../place";
import { Button, Card, Chip, Field, Fill, Foot, Form, Halves, Ico, Line, List, Round, Row, RwScreen, Seg, Stack, Top } from "../../rw";
import { goSpot } from "../spot-parts";
import { RADII, radiusOfStep, radiusWord, widenedFor } from "../feed-logic";
import { Entry, EntryTop, Title } from "../entry-parts";
import { Tour } from "../../shell/Tour";
import { useMinWidth } from "../../shell/useMinWidth";
import { countryName } from "./me-logic";
import { MeSide } from "./MeList";
import { type At, citiesOn, dragged, fromView, mapState, metres, nearKind, onLand, pinched, pxPerM, type Tile, tilePath, tilesFor, toView } from "./place-map";
import { allPlaces } from "./cities";

/** How many cities the list shows (the sheet draws two). */
export const SHOWN = 2;
/** The feed's own fallback (web FALLBACK): where it looks until a place is chosen. */
const ROME = "Rome";

const radiusText = (r: Radius): string => {
  const w = radiusWord(r);
  return say(w.key, { n: w.n });
};

// Tiles once per session; a cell with no file (404: open sea) is an empty tile, a failed load is null: the map draws
// no land for either, but only the first is known to be sea (docs/newdesign4 screens 26 and 28).
const tiles = new Map<string, Promise<Tile | null>>();
function tile(key: string): Promise<Tile | null> {
  let t = tiles.get(key);
  if (!t) {
    t = fetch(`${import.meta.env.BASE_URL}geo/${key}.json`).then((r) => (r.ok ? r.json() : r.status === 404 ? { r: [] } : null)).then((j) => (j && Array.isArray(j.r) ? j as Tile : null)).catch(() => null);
    tiles.set(key, t);
  }
  return t;
}
let cityList: Promise<City[]> | null = null;
/** The cities nearest a point (equirectangular: enough to order neighbours). */
export function nearest(all: City[], at: { lat: number; lon: number }, n: number): PlaceT[] {
  const k = Math.cos((at.lat * Math.PI) / 180);
  const d = (c: City) => (c[2] - at.lat) ** 2 + ((c[3] - at.lon) * k) ** 2;
  return [...all].sort((a, b) => d(a) - d(b)).slice(0, n).map((c) => ({ name: c[0], cc: c[1], lat: c[2], lon: c[3], source: "city" as const }));
}
const allCities = () => (cityList ??= allPlaces().catch(() => []));

/** The place screen's map; the «Seen him?» screens (66, 67) reuse it: `onTap` makes it a picker (a tap, not a drag, sets the point, drawn as `mark`;
 * the centre pin and the ring are then not drawn), `dots` are the owner's marks with a point (seen-dot). */
export function PlaceMap({ at, radius, onMove, onRadius, onSea, onTap, mark, dots, testid }: { at: At; radius: Radius; onMove: (c: At) => void; onRadius: (r: Radius) => void; onSea?: (sea: boolean | null) => void; onTap?: (p: At) => void; mark?: At | null; dots?: At[]; testid?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 358, h: 440 });
  const [land, setLand] = useState<{ key: string; t: Tile }[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const touch = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ at: At; radius: Radius; gap: number } | null>(null);
  const moved = useRef(0);   // how far the finger went since it came down: a tap is under TAP_PX
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { void allCities().then(setCities); }, []);
  const keys = tilesFor(at, radius, size.w, size.h).join(",");
  const [done, setDone] = useState<{ keys: string; sea: boolean | null } | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.all(keys ? keys.split(",").map((k) => tile(k).then((t) => (t ? { key: k, t } : null))) : [])
      .then((got) => {
        if (!live) return;
        const ok = got.filter((x): x is { key: string; t: Tile } => x !== null);
        setLand(ok);
        // known only when every tile of the view came back; below LAND_FROM no tiles are asked for
        const sea = keys && ok.length === got.length ? !onLand(at, ok) : null;
        onSea?.(sea);
        setDone({ keys, sea });
      });
    return () => { live = false; };
  // at too: a drag inside one tile moves the pin off or onto land; the tiles come from the session's cache
  }, [keys, at.lat, at.lon]);
  const s = pxPerM(radius, size.w, size.h);
  const gap = () => { const [a, b] = [...touch.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const down = (e: PEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touch.current.size === 1) moved.current = 0;
    start.current = { at, radius, gap: gap() };
  };
  const move = (e: PEvent) => {
    const was = touch.current.get(e.pointerId);
    if (!was) return;
    moved.current += Math.abs(e.clientX - was.x) + Math.abs(e.clientY - was.y);
    if (touch.current.size === 1) onMove(dragged(at, e.clientX - was.x, e.clientY - was.y, s));
    touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const up = (e: PEvent) => {
    if (touch.current.size === 2 && start.current?.gap) onRadius(pinched(start.current.radius, gap() / start.current.gap));
    if (onTap && touch.current.size === 1 && moved.current < 8 && box.current) {
      const r = box.current.getBoundingClientRect();
      onTap(fromView(e.clientX - r.left, e.clientY - r.top, at, s, size.w, size.h));
    }
    touch.current.delete(e.pointerId);
    start.current = null;
  };
  const wheel = (e: WheelEvent) => { if (e.deltaY) onRadius(pinched(radius, e.deltaY < 0 ? 3 : 1 / 3)); };
  const ring = Math.min(size.w, size.h) / 2 / 1.6;
  // none: below LAND_FROM no tiles are asked for; loading: this view's tiles are on their way; no-land: they failed
  const state = mapState(radius, keys !== "" && done?.keys !== keys, done?.sea ?? null);
  const stateText = state === "loading" ? say("app.place.state.loading") : state === "no-land" ? say("app.place.state.noLand") : state === "sea" ? say("app.place.state.sea") : null;
  return (
    <div ref={box} className="k-map" data-testid={testid ?? "place-map"}
      // from LAND_FROM the land tiles are drawn over the sea: the box's ground is then the archive's sea (screens 24, 26); not when a tile failed
      // (no-land): blue would say «sea» where the land is only unknown, the ground stays the plain card of screen 28
      data-sea={land.length > 0 && state !== "no-land" ? "" : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}
      data-map-state={state} role="img" aria-label={stateText ? `${say("app.place.map")}. ${stateText}` : say("app.place.map")}>
      <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
        {land.map(({ key, t }) => <path key={key} className="k-map-land" fillRule="evenodd" d={tilePath(key, t, at, s, size.w, size.h)} />)}
        {citiesOn(cities, at, radius, size.w, size.h).map((c) => {
          // a label clear of the pin (the centre city sits under it) and inside the view (the right third reads leftwards)
          const under = Math.hypot(c.x - size.w / 2, c.y - size.h / 2) < 20, left = c.x > size.w * 0.6;
          const dx = under ? 22 : 8;
          return (
            <g key={`${c.name}-${c.x}`} className="k-map-city" data-under={under ? "" : undefined}><circle cx={c.x} cy={c.y} r={c.label ? 3 : 2} />
              {c.label && <text x={left ? c.x - dx : c.x + dx} y={c.y + 4} textAnchor={left ? "end" : "start"}>{c.name}</text>}</g>
          );
        })}
        {!onTap && <circle className="k-map-ring" cx={size.w / 2} cy={size.h / 2} r={ring} />}
        {!onTap && <circle className="k-map-pin" cx={size.w / 2} cy={size.h / 2} r={14} />}
        {!onTap && <circle className="k-map-pin-dot" cx={size.w / 2} cy={size.h / 2} r={4} />}
        {mark && (() => { const [x, y] = toView(mark, at, s, size.w, size.h); return <g data-testid="seen-pin"><circle className="k-map-pin" cx={x} cy={y} r={14} /><circle className="k-map-pin-dot" cx={x} cy={y} r={4} /></g>; })()}
        {dots?.map((d, i) => { const [x, y] = toView(d, at, s, size.w, size.h); return <circle key={i} data-testid="seen-dot" className="k-map-pin-dot" cx={x} cy={y} r={5} />; })}
        {(state === "no-land" || state === "loading") && <text x={size.w / 2} y={size.h - 16} textAnchor="middle" fontSize={12.5} fill="#2a2926" role="status">{stateText}</text>}
      </svg>
    </div>
  );
}

export function Place({ onChosen, onBack, onQr, start, wizard }: { onChosen: (p: PlaceT) => void; onBack: () => void; onQr: () => void; start?: { lat: number; lon: number; s: number }; wizard?: boolean }) {
  // a place QR opened: its point is where the map starts and its step the radius; «Here» still keeps it, nothing moves alone
  const now = useRef(storedPlace()).current;
  const from = start ?? now;
  const [q, setQ] = useState("");
  const [found, setFound] = useState<PlaceT[]>([]);
  const [point, setPoint] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState<At>({ lat: from.lat, lon: from.lon });
  const [named, setNamed] = useState<PlaceT | null>(null);   // a city picked and not moved since: kept by its own name
  const [near, setNear] = useState<{ name: string; cc: string; m?: number } | null>(null);
  const [sea, setSea] = useState<boolean | null>(null);
  const [radius, setRadius] = useState<Radius>(start ? radiusOfStep(start.s) : 1000);
  useEffect(() => {
    let live = true;
    const list = searchCities(q, SHOWN);
    void list.then((l) => { if (live) setFound(l); }).catch(() => { if (live) setFound([]); });
    return () => { live = false; };
  }, [q]);
  useEffect(() => {
    if (named) return setNear({ name: named.name, cc: named.cc ?? "" });
    let live = true;
    const t = setTimeout(() => void allCities().then((all) => nearest(all, at, 1)[0]).then((c) => (c ? { name: c.name, cc: c.cc ?? "", m: metres(at, c) } : nameOf(at.lat, at.lon)))
      .then((n) => { if (live) setNear(n); }).catch(() => {}), 200);
    return () => { live = false; clearTimeout(t); };
  }, [at, named]);
  const go = (p: PlaceT) => { setAt({ lat: p.lat, lon: p.lon }); setNamed(p); };
  async function fromPoint(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const p = parsePoint(point);
    if (!p) return setError(say("web.place.badPoint"));
    setNamed(null);
    setAt(p);
  }
  async function here() {
    const p: PlaceT = named ?? { ...at, ...(near ?? (await nameOf(at.lat, at.lon))), source: "point" };
    storePlace(p);
    rememberPlace(p);
    onChosen(p);
  }
  const step = RADII.indexOf(radius);
  const [view, setView] = useState<"main" | "map">("main");
  const wide = useMinWidth("--bp-tablet");
  const me = useContext(MeSide);   // inside «Me» its list of pages stands at the side, and the place is one of them
  const [help, setHelp] = useState(false);
  const [coords, setCoords] = useState(false);
  const nowLine = start ? say("web.qr.ask", { where: near?.name ?? "…" }) : now.chosen ? say("app.place.now", { place: now.name }) : say("app.place.unset", { place: ROME });
  const kind = near ? nearKind(sea, named ? 0 : near.m ?? 0, radius) : "near";
  const nearLine = !near ? "\u00a0" : kind === "none" ? say("app.place.around", { radius: radiusText(radius) })
    : say(kind === "sea" ? "app.place.sea" : "app.place.near", { city: near.name, radius: radiusText(radius) });
  // the feed's widening was measured at the saved place: a point moved off it has no such fact (panel 31.10, F1)
  const atSaved = now.chosen && Math.abs(at.lat - now.lat) < 1e-6 && Math.abs(at.lon - now.lon) < 1e-6;
  const wider = atSaved ? widenedFor(radius) : null;
  const map = <PlaceMap at={at} radius={radius} onMove={(c) => { setNamed(null); setAt(c); }} onRadius={setRadius} onSea={setSea} />;
  // the pin of the sheet, with the name while the point stands on a known place (half a kilometre: its own middle)
  const town = near && (named || (near.m ?? Infinity) < 500) ? near.name : "";
  const spot = <><span className="rw-entry-spot" aria-hidden="true"><Ico name="place" size={24} /></span>{town && <b className="rw-entry-town" aria-hidden="true">{town}</b>}</>;
  const nearChip = <span className="rw-chip" data-testid="place-near" data-kind={kind}>{nearLine}</span>;
  const frame = { name: "place", className: "rw-entry", tab: me ? "me" as const : "feed" as const, sub: true, aside: me, asideSide: "start" as const, asideLabel: say("app.tab.me") };
  if (view === "map") {
    // «On the map»: the map is the screen; under it (at 1440 beside it) the radius as a range, what the feed did with it, «Here»
    return (
      <RwScreen {...frame} title={say("app.place.title")} data-view="map">
        <Halves>
          <div className="rw-entry-map nd-place-map" data-full="">{map}{spot}<div className="rw-entry-under">{nearChip}</div></div>
          <Form className="rw-entry-form rw-entry-low">
            <Top title={say("app.place.title")} onBack={() => setView("main")} backLabel={say("app.reg.back")} />
            <p className="rw-sub rw-entry-lines" data-testid="place-lead">{say("app.place.lead")}</p>
            <Card>
              <Line><span className="rw-h3 rw-grow">{say("app.place.radius")}</span><span className="rw-h3">{radiusText(radius)}</span></Line>
              <input className="rw-entry-range" type="range" min={0} max={RADII.length - 1} step={1} value={step} aria-label={say("app.place.radius")} aria-valuetext={radiusText(radius)}
                onChange={(e) => setRadius(RADII[Number(e.target.value)])} data-testid="place-radius" />
              {wider !== null && <p className="rw-sub" data-testid="place-wider">{say("app.place.wider", { radius: radiusText(radius), wide: radiusText(wider as Radius) })}</p>}
            </Card>
            <Foot rows><Button icon="place" onClick={() => void here()} data-testid="place-here">{say("app.place.here")}</Button></Foot>
          </Form>
        </Halves>
      </RwScreen>
    );
  }
  const recent = recentPlaces();
  const typed = parsePoint(q);
  // a city found by what is typed; before a letter the sheet has the recent places and the two other ways
  const city = (p: PlaceT) => <Row key={`${p.name}-${p.cc}-${p.lat}`} icon="place" title={p.name} note={countryName(LANG, p.cc)} go onClick={() => { go(p); setQ(""); }} data-testid="place-city" />;
  const rows = typed
    ? [<Row key="pt" icon="coords" title={`${typed.lat.toFixed(4)}, ${typed.lon.toFixed(4)}`} note={say("app.place.pointRow")} go onClick={() => { setNamed(null); setAt(typed); setQ(""); }} data-testid="place-point-row" />]
    : q.trim()
      ? found.map(city)
      : [...recent.map((p) => <Row key={`r-${p.lat}-${p.lon}`} icon="clock" title={p.name || `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`} note={p.cc ? countryName(LANG, p.cc) : say("app.place.recentRow")} go onClick={() => go({ lat: p.lat, lon: p.lon, name: p.name, ...(p.cc ? { cc: p.cc } : {}), source: "point" })} data-testid="place-recent" />),
         <Row key="qr" icon="qr" title={say("app.place.qr")} note={say("app.place.qrRow")} go onClick={onQr} data-testid="place-qr" />,
         ...(me ? [<Row key="new" icon="plus" title={say("app.spot_new.title")} note={say("app.spot_new.lead")} go onClick={() => goSpot({ at: "spot-new" })} data-testid="place-spot-new" />] : []),
         <Row key="pt" icon="coords" title={say("app.place.point")} note={say("app.place.pointHint")} go aria-expanded={wizard ? coords : undefined} onClick={wizard ? () => setCoords((c) => !c) : () => setError(say("app.place.pointHow"))} data-testid="place-coords" />];
  const live = wide && !wizard && !me;   // the map beside the form: then «On the map» and the line of what is near stand on it
  const toMap = <Chip icon="map" onClick={() => setView("map")} data-testid="place-map-open">{say("app.place.onMap")}</Chip>;
  const ask = <Round kind="help" label={say("app.tour.help")} onClick={() => setHelp(true)} data-testid="place-help" />;
  const note = start ? nowLine : say(wizard ? "app.place.area_only" : "app.place.note");
  const body = (
    <>
      <Fill className="rw-entry-fill" data-testid={wizard ? "intro-place" : undefined}>
        <Stack gap={8}>
          <Field label={say("app.place.search")} quiet icon="search" value={q} onChange={(v) => { setError(null); setQ(v); }} placeholder={say("app.place.search")} autoComplete="off" data-testid="place-search" />
          {error && <p className="rw-bad" role="alert" data-testid={wizard ? "error" : "place-error"}>{error}</p>}
        </Stack>
        <Card on className="rw-entry-chosen rw-rise" data-testid="place-chosen">
          <Line>
            <span className="rw-ink"><Ico name="place" size={28} /></span>
            <div className="rw-grow"><p className="rw-h2">{near?.name ?? (now.chosen ? now.name : ROME)}</p><p className="rw-sub">{[near?.cc ? countryName(LANG, near.cc) : "", radiusText(radius)].filter(Boolean).join(" · ")}</p></div>
            {!live && toMap}
          </Line>
        </Card>
        <Stack gap={8}>
          <p className="rw-lbl">{say("app.place.far")}</p>
          <Seg label={say("app.place.far")} value={radius} choices={RADII.slice(1).map((r) => ({ value: r, label: radiusText(r), testid: "place-step" }))} onPick={setRadius} />
        </Stack>
        {rows.length > 0 && (
          <Stack gap={8} data-testid="place-found">
            <p className="rw-lbl">{say(q.trim() ? "app.place.found" : recent.length ? "app.place.recent" : "app.place.more")}</p>
            <List>{rows}</List>
            {wizard && coords && <form onSubmit={(e) => void fromPoint(e)}><Field label={say("app.place.point")} icon="coords" value={point} onChange={setPoint} autoComplete="off" data-testid="place-point" /></form>}
          </Stack>
        )}
        <p className="rw-sub rw-entry-small rw-entry-low-end" data-testid="place-note">{note}</p>
        <p className="sr-only" data-testid="place-now">{nowLine}</p>
        {!live && <p className="sr-only" data-testid="place-near" data-kind={kind}>{nearLine}</p>}
      </Fill>
      <Foot rows={!me} col={!!me}><Button icon="check" onClick={() => void here()} data-testid="place-here">{say("app.place.done")}</Button></Foot>
      {help && <Tour onClose={() => setHelp(false)} steps={[
        { target: "place-chosen", title: say("app.place.yours"), text: say("app.place.street_sub") },
        { target: "place-search", title: say("app.place.search"), text: say("app.place.pointHow") },
        { target: "place-map-open", title: say("app.place.onMap"), text: say("app.place.lead") },
      ]} />}
    </>
  );
  if (wizard) {
    const step = { n: 5, of: 5 };
    return (
      <Entry name="intro" title={say("app.place.street")} data-step="place">
        <EntryTop onBack={onBack} backTestid="intro-back" now={step.n} of={step.of} label={say("app.intro.steps", step)}>{ask}</EntryTop>
        <Title note={say("app.place.street_sub")}>{say("app.place.street")}</Title>
        {body}
      </Entry>
    );
  }
  return (
    <RwScreen {...frame} title={say("app.place.yours")} data-view="main">
      <Halves>
        {live && <div className="rw-entry-map nd-place-map">{map}{spot}<div className="rw-entry-under">{nearChip}{toMap}</div></div>}
        <Form className={me ? "rw-entry-form rw-entry-alone" : "rw-entry-form"}>
          <Top title={say("app.place.yours")} onBack={onBack} backLabel={say("app.reg.back")}>{ask}</Top>
          {body}
        </Form>
      </Halves>
    </RwScreen>
  );
}
