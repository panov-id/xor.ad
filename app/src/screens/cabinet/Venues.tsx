// The venues as tiles, each proved by the code from an envelope mailed to its address: a tile that waits opens the letter's
// check, a proved one opens its place code, «Add a venue» is the last. The web's cabinet (web/src/adv/Cabinet.tsx Venues,
// VenueRow) through the same calls, which live in depth/core/cabinet.ts together with the code's and the point's readings.
// Not here: moving a venue's point, "this isn't us" (the code from an envelope nobody ordered).
// T-090.11, the sheet cabinet-venues of docs/design/canvas/redesign/src/offers.html, rw-offers.css.
import { useEffect, useMemo, useState } from "react";
import { addVenue, bareCode, CODE_LENGTH, codeReady, orderEnvelope, placeFrom, RADII, refusalMessage, type Refusal, type Venue, venues, venueState, venueStep, verify } from "@sdk/cabinet.ts";
import qrcode from "qrcode-generator";
import { qrLink, type Step } from "@sdk/place_qr.ts";
import { say, sayCount } from "../../i18n";
import { Button, Card, Field, Foot, Group, Ico, List, nth, Row } from "../../rw";
import { Bad } from "../me/look";
import { CabScreen, Pills, type Ways } from "./parts";

const notTaken = (status: number) => say("web.cabinet.notTaken", { status });

/** "12 Leselidze St · 300 m circle": the address and the circle offers are shown in, or what is missing. */
export const venueLine = (v: Pick<Venue, "address" | "place">): string =>
  `${v.address} · ${v.place ? say("app.cabinet.circle", { m: v.place.area_radius }) : say("app.cabinet.no_point")}`;

// The venue's letter: the address it goes to, the node's 12 signs in three groups of four through one input; «Order an
// envelope» orders it, or orders it again; «Confirm» sends the code, or orders the first envelope when none was ordered yet.
function Verify({ venue, ways, onChanged, onBack }: { venue: Venue; ways: Ways; onChanged: () => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const step = venueStep(venue);
  async function order() {
    if (busy) return;
    setBusy(true);
    setWrong(null);
    try {
      const answer = await orderEnvelope(venue.id);
      if (answer.status !== 202) return setWrong(refusalMessage(answer) ?? notTaken(answer.status));
      onChanged();
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (step === "order") return void order();
    if (!codeReady(code) || busy) return;
    setBusy(true);
    setWrong(null);
    try {
      const answer = await verify(venue.id, bareCode(code));
      if (answer.status === 200) { onChanged(); return onBack(); } // proved: back to the venues, the tile now opens its code
      const refusal = answer.body as Refusal | null;
      if (answer.status === 422) {
        setWrong(`${say("app.cabinet.code_wrong")} ${sayCount("app.cabinet.tries", refusal?.error?.attempts_left ?? 0)}`);
        return onChanged();
      }
      if (answer.status === 409) {
        setWrong(say("web.cabinet.codeSpent"));
        return onChanged();
      }
      setWrong(refusalMessage(answer) ?? notTaken(answer.status));
    } finally {
      setBusy(false);
    }
  }
  const bare = bareCode(code);
  const per = CODE_LENGTH / 3, now = Math.min(Math.floor(bare.length / per), 2);
  return (
    <CabScreen name="cabinet-verify" title={say("app.cabinet.verify_title")} note={<span data-testid="verify-venue">{venue.name}</span>} at="venues" ways={ways} onBack={onBack} data-status={venueState(venue.verification_status)} fill={{ col: true, mid: true, className: "rw-offers-in" }}
      foot={<Foot col><Button icon="check" wait={busy} off={step === "code" && !codeReady(code)} onClick={() => void confirm()} data-testid="venue-verify">{say(step === "order" ? "app.cabinet.order" : "app.cabinet.confirm")}</Button></Foot>}>
      <List className="rw-rise"><Row icon="place" title={say("app.cabinet.address")} note={venueLine(venue)} /></List>
      <Card className="rw-rise" style={nth(1)}>
        <p className="rw-lbl" aria-hidden="true">{say("app.cabinet.code_label")}</p>
        <div className="rw-offers-code">
          {[0, 1, 2].map((g) => <Group key={g} n={g + 1} on={step === "code" && g === now} shut={step !== "code"} aria-hidden="true">{bare.slice(g * per, (g + 1) * per) || " "}</Group>)}
          <input type="text" inputMode="text" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={14} aria-label={say("app.cabinet.code_label")} value={code}
            onChange={(e) => setCode(bareCode(e.target.value).slice(0, CODE_LENGTH))} disabled={step !== "code"} aria-invalid={wrong !== null || undefined} data-testid="venue-code" />
        </div>
        <Bad error={wrong} />
      </Card>
      <List className="rw-rise" style={nth(2)}>
        <Row icon="paper" title={say("app.cabinet.letter_days")} />
        <Row icon="send" title={say("app.cabinet.order")} go aria-disabled={busy || undefined} onClick={() => void order()} data-testid="venue-envelope" />
      </List>
    </CabScreen>
  );
}

// A proved venue's place code — the app's place QR (the cell in the link's fragment, which the node never sees) at the venue's
// point and circle; «PNG» saves it, «Share» shares the link (no poster maker yet, BACKEND_GAPS 08.11).
function qrModules(text: string): { size: number; d: string } {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { size: n, d };
}

type Placed = Venue & { place: NonNullable<Venue["place"]> };
const provedAt = (v: Venue): v is Placed => venueStep(v) === "done" && venueState(v.verification_status) === "verified" && v.place !== null;

function usePlaceQr({ name, place }: Placed) {
  const [said, setSaid] = useState("");
  const step = (Math.max(0, RADII.indexOf(place.area_radius)) + 1) as Step;
  const link = useMemo(() => qrLink(location.origin, place, step), [place, step]);
  const code = useMemo(() => qrModules(link), [link]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${code.size + 4} ${code.size + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${code.size + 4}" height="${code.size + 4}" fill="#fff"/><path d="${code.d}"/></svg>`;
  function png() {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 1024;
      c.getContext("2d")!.drawImage(img, 0, 0, 1024, 1024);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `${name.replace(/[^\p{L}\p{N}]+/gu, "-")}-qr.png`;
      a.click();
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: name, url: link }); } catch { /* the person closed the sheet */ }
      return;
    }
    try { await navigator.clipboard.writeText(link); setSaid(say("web.ui.copied")); } catch { setSaid(link); }
  }
  const qr = (
    <div className="rw-offers-qr">
      <svg data-testid="qr-code" data-link={link} viewBox={`0 0 ${code.size} ${code.size}`} role="img" aria-label={say("web.qr.code", { where: name })} shapeRendering="crispEdges"><path d={code.d} fill="currentColor" /></svg>
    </div>
  );
  return { qr, png, share, said };
}

/** The code, what it opens, who sees it: the panel beside the venues (`aside`) and the inside of the venue's own screen. */
function PlaceQr({ venue, aside }: { venue: Placed; aside?: boolean }) {
  const { qr, png, share, said } = usePlaceQr(venue);
  return (
    <>
      {aside && <><h2 className="rw-h2">{say("app.cabinet.qr_title")}</h2><p className="rw-lbl">{venue.name} · {say("app.cabinet.qr_tagline")}</p></>}
      {qr}
      {!aside && <p className="rw-sub rw-offers-mid">{say("app.cabinet.qr_tagline")} {say("app.cabinet.qr_camera")}</p>}
      <div className="rw-offers-rows">
        <Row icon="place" title={say("app.cabinet.qr_where", { address: venue.address })} note={say("app.cabinet.circle", { m: venue.place.area_radius })} />
        <Row icon="hide" title={say("app.cabinet.qr_nobody")} note={say("app.cabinet.qr_nobody_meta")} />
      </div>
      <p role="status" className="rw-sub rw-offers-told" data-testid="qr-said">{said}</p>
      <Foot className="rw-offers-last">
        <Button kind="soft" fit onClick={png} data-testid="qr-png">PNG</Button>
        <Button kind={aside ? "soft" : "main"} icon="link" onClick={() => void share()} data-testid="qr-share">{say("app.qr.share")}</Button>
      </Foot>
    </>
  );
}

const PlaceCode = ({ venue, ways, onBack }: { venue: Placed; ways: Ways; onBack: () => void }) => (
  <CabScreen name="cabinet-place-qr" title={say("app.cabinet.qr_title")} note={venue.name} at="venues" ways={ways} onBack={onBack} fill={{ col: true, mid: true }}>
    <Card className="rw-offers-place rw-rise"><PlaceQr venue={venue} /></Card>
  </CabScreen>
);

export function Venues({ ways, onAdd }: { ways: Ways; onAdd: () => void }) {
  const [rows, setRows] = useState<Venue[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const load = () => venues().then((a) => (a.status === 200 ? setRows(a.body!.items) : setError(notTaken(a.status)))).catch(() => setError(notTaken(0)));
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = rows?.find((v) => v.id === pick && venueStep(v) !== "done") ?? null;
  const proved = rows?.find((v) => v.id === pick && venueStep(v) === "done" && v.place) ?? null;
  if (proved?.place) return <PlaceCode key={proved.id} venue={proved as Placed} ways={ways} onBack={() => setPick(null)} />;
  if (open) return <Verify key={open.id} venue={open} onChanged={() => void load()} ways={ways}onBack={() => setPick(null)} />;
  // the panel of the wide screens: the first proved venue's code; a tap on any tile opens that venue
  const beside = rows?.find(provedAt);
  const badge = (v: Venue) => {
    const step = venueStep(v), state = venueState(v.verification_status);
    return step === "code" ? { icon: "hourglass", text: say("app.cabinet.waiting_letter") } : step === "order" ? { icon: "paper", text: say("app.cabinet.order_needed") }
      : { icon: state === "verified" ? "check" : "alert", text: say(`app.cabinet.status.${state}`) };
  };
  return (
    <CabScreen name="cabinet-venues" title={say("app.cabinet.venues")} at="venues" list ways={ways} fill={{ className: "rw-offers-fill" }}
      side={beside && <PlaceQr key={beside.id} venue={beside} aside />} sideLabel={say("app.cabinet.qr_title")} sideClass="rw-offers-qrs">
      <div className="rw-offers-venues" role="group" aria-label={say("app.cabinet.venues")} data-testid="cab-grid">
        {rows?.map((v, i) => {
          const state = venueState(v.verification_status), b = badge(v);
          return (
            <button key={v.id} type="button" className="rw-offers-venue rw-rise" style={nth(i)} data-on={v === beside ? "" : undefined} aria-pressed={v.id === pick} onClick={() => setPick(v.id)} data-testid="venue-tile" data-status={state}>
              <span className="rw-offers-sign-ico" data-live={state === "verified" ? "" : undefined}><Ico name="store" size={28} /></span>
              <span className="rw-offers-name"><b>{v.name}</b><span className="rw-offers-state" data-ok={state === "verified" ? "" : undefined}><Ico name={b.icon} size={16} />{b.text}</span></span>
            </button>
          );
        })}
        <button type="button" className="rw-offers-venue rw-rise" data-add="" style={nth(rows?.length ?? 0)} onClick={onAdd} data-testid="venue-add-open">
          <span className="rw-offers-sign-ico"><Ico name="plus" size={28} /></span><span className="rw-offers-name"><b>{say("app.cabinet.add_venue")}</b></span>
        </button>
      </div>
      <Bad error={error} />
      <List><Row icon="paper" title={say("app.cabinet.letter_note")} /></List>
    </CabScreen>
  );
}

// Name and address, the point offers are shown around (without it the node refuses to publish), the circle, «Continue». What kind
// of venue it is and its licence have no field on the node (BACKEND_GAPS 08.11) and are not asked. No sheet of its own (T-090.11).
export function AddVenue({ ways }: { ways: Ways }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [point, setPoint] = useState("");
  const [radius, setRadius] = useState(1000);
  const [refused, setRefused] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ready = name.trim() !== "" && address.trim() !== "" && !busy;
  async function go() {
    if (!ready) return;
    const at = placeFrom(point, radius);
    if (at === "bad") return setRefused(say("web.cabinet.pointNumbers"));
    setBusy(true);
    setRefused(null);
    try {
      const made = await addVenue(name.trim(), address.trim(), at ?? undefined);
      if (made.status !== 201) return setRefused(refusalMessage(made) ?? notTaken(made.status));
      ways.onVenues();
    } finally {
      setBusy(false);
    }
  }
  return (
    <CabScreen name="cabinet-add-venue" title={say("app.cabinet.add_venue")} at="venues" ways={ways} onBack={ways.onVenues} fill={{ col: true, mid: true, className: "rw-offers-in" }}
      foot={<Foot col><Button wait={busy} off={!ready} onClick={() => void go()} data-testid="venue-add">{say("app.cabinet.continue")}<Ico name="chev" size={20} /></Button></Foot>}>
      <Field label={say("app.cabinet.name")} icon="store" autoComplete="organization" value={name} onChange={setName} data-testid="venue-name-input" />
      <Field label={say("app.cabinet.address")} icon="place" autoComplete="street-address" value={address} onChange={setAddress} data-testid="venue-address" />
      <Field label={say("app.cabinet.point")} icon="search" autoComplete="off" value={point} onChange={setPoint} data-testid="venue-point" />
      <Pills name={say("app.cabinet.radius")} value={radius} onPick={setRadius} all={RADII.map((r) => ({ value: r, text: say("app.cabinet.metres", { m: r }), testid: `venue-radius-${r}` }))} />
      <Bad error={refused} />
      <p className="rw-sub rw-offers-mid">{say("app.cabinet.letter_after")}</p>
    </CabScreen>
  );
}
