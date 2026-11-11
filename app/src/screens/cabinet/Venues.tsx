// w4_cabinet-venues: the venues as cards, each proved by the code from an envelope mailed to its address; the
// card of an unproved venue holds the code's cells, Confirm the code under it, then "Add a venue" (and the way to
// the offers). The web's cabinet (web/src/adv/Cabinet.tsx Venues, VenueRow) through the same calls, which live in
// depth/core/cabinet.ts together with the code's and the point's readings. Not drawn yet, so not here: moving a
// venue's point, "this isn't us" (the code from an envelope nobody ordered).
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { addVenue, bareCode, CODE_LENGTH, codeReady, orderEnvelope, placeFrom, RADII, refusalMessage, type Refusal, type Venue, venues, venueState, venueStep, verify } from "@sdk/cabinet.ts";
import { say, sayCount } from "../../i18n";
import { ErrorLine } from "../me/parts";
import { brand } from "@brand";
import { useDrawing } from "../../nd4/drawing";
import { CabVenueTileScreen as VenueTile } from "../../nd4/screens/cab-venue-tile.gen";
import { CabVenuesScreen } from "../../nd4/screens/cab-venues.gen";
import { CabVenuesScreenTablet } from "../../nd4/screens/cab-venues-tablet.gen";
import { CabVenuesScreenLaptop } from "../../nd4/screens/cab-venues-laptop.gen";
import { CabAddVenueScreen } from "../../nd4/screens/cab-add-venue.gen";
import { CabAddVenueScreenTablet } from "../../nd4/screens/cab-add-venue-tablet.gen";
import { CabAddVenueScreenLaptop } from "../../nd4/screens/cab-add-venue-laptop.gen";
import { CabChipScreen } from "../../nd4/screens/cab-chip.gen";
import { CabVerifyScreen } from "../../nd4/screens/cab-verify.gen";
import { CabVerifyScreenTablet } from "../../nd4/screens/cab-verify-tablet.gen";
import { CabVerifyScreenLaptop } from "../../nd4/screens/cab-verify-laptop.gen";
import { CabCodeGroupScreen as CodeGroup } from "../../nd4/screens/cab-code-group.gen";
import { CabPlaceQrScreen } from "../../nd4/screens/cab-place-qr.gen";
import { CabPlaceQrScreenTablet } from "../../nd4/screens/cab-place-qr-tablet.gen";
import { CabPlaceQrScreenLaptop } from "../../nd4/screens/cab-place-qr-laptop.gen";
import qrcode from "qrcode-generator";
import { qrLink, type Step } from "@sdk/place_qr.ts";

const notTaken = (status: number) => say("web.cabinet.notTaken", { status });

/** "12 Leselidze St · 300 m circle": the address and the circle offers are shown in, or what is missing. */
export const venueLine = (v: Pick<Venue, "address" | "place">): string =>
  `${v.address} · ${v.place ? say("app.cabinet.circle", { m: v.place.area_radius }) : say("app.cabinet.no_point")}`;

// newdesign4 screen 154 from the archive at 390/820/1440: the venue's letter. The address step is done (coral with a
// tick); the licence tile stays hidden (no field on the node). The node's 12 signs fill the archive's three groups of
// four through one input; «No letter came» orders the envelope again; «Confirm» sends the code, or orders the first
// envelope when none was ordered yet.
function Verify({ venue, onChanged, onBack, onOffers, onNew, onAccount }: { venue: Venue; onAccount: () => void; onChanged: () => void; onBack: () => void; onOffers: () => void; onNew: () => void }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const step = venueStep(venue);
  const drawing = useDrawing();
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
      if (answer.status === 200) { onChanged(); return onBack(); } // proved: back to the venues, the tile now opens its code (153)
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
  const per = CODE_LENGTH / 3;
  const groups = [0, 1, 2].map((g) => {
    const signs = bare.slice(g * per, (g + 1) * per);
    const now = step === "code" && bare.length >= g * per && bare.length < (g + 1) * per;
    return <CodeGroup key={g} done={signs.length === per} now={now} next={signs.length < per && !now} n={String(g + 1)} signs={signs} />;
  });
  const Drawn = drawing === "laptop" ? CabVerifyScreenLaptop : drawing === "tablet" ? CabVerifyScreenTablet : CabVerifyScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-verify" data-width={drawing} data-bare="" data-status={venueState(venue.verification_status)}>
      <Drawn backLabel={say("app.reg.back")} onBack={onBack} title={say("app.cabinet.verify_title")} venue={venue.name}
        addressLabel={say("app.cabinet.address")} address={venueLine(venue)} licence={false}
        codeLabel={say("app.cabinet.code_label")} groups={groups} code={code} onCode={(e) => setCode(bareCode(e.target.value).slice(0, CODE_LENGTH))}
        codeOff={step !== "code"} invalid={wrong !== null} error={<ErrorLine text={wrong} />} days={say("app.cabinet.letter_days")}
        againLabel={say("app.cabinet.order")} onAgain={() => void order()}
        goText={say(step === "order" ? "app.cabinet.order" : "app.cabinet.confirm")} goOff={step === "code" ? !codeReady(code) || busy : busy} busy={busy} onGo={() => void confirm()}
        venuesText={say("app.cabinet.venues")} onVenues={onBack} offersText={say("app.cabinet.offers_title")} onOffers={onOffers}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}

// newdesign4 screen 153 from the archive at 390/820/1440: a proved venue's place code — the app's place QR (the cell in
// the link's fragment, which the node never sees) at the venue's point and circle; «PNG» saves it, the coral button
// shares the link (no poster maker yet, BACKEND_GAPS 08.11).
function qrModules(text: string): { size: number; d: string } {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { size: n, d };
}

function PlaceCode({ venue, place, onBack, onOffers, onNew, onAccount }: { venue: Venue; place: NonNullable<Venue["place"]>; onBack: () => void; onOffers: () => void; onNew: () => void; onAccount: () => void }) {
  const [said, setSaid] = useState("");
  const drawing = useDrawing();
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
      a.download = `${venue.name.replace(/[^\p{L}\p{N}]+/gu, "-")}-qr.png`;
      a.click();
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: venue.name, url: link }); } catch { /* the person closed the sheet */ }
      return;
    }
    try { await navigator.clipboard.writeText(link); setSaid(say("web.ui.copied")); } catch { setSaid(link); }
  }
  const qr = (
    <svg data-testid="qr-code" data-link={link} width="200" height="200" viewBox={`0 0 ${code.size} ${code.size}`} role="img"
      aria-label={say("web.qr.code", { where: venue.name })} shapeRendering="crispEdges" style={{ display: "block" }}>
      <path d={code.d} fill="#2a2926" />
    </svg>
  );
  const Drawn = drawing === "laptop" ? CabPlaceQrScreenLaptop : drawing === "tablet" ? CabPlaceQrScreenTablet : CabPlaceQrScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-place-qr" data-width={drawing} data-bare="">
      <Drawn backLabel={say("app.reg.back")} onBack={onBack} title={say("app.cabinet.qr_title")} venue={venue.name} tagline={say("app.cabinet.qr_tagline")} qr={qr}
        camera={say("app.cabinet.qr_camera")} where={say("app.cabinet.qr_where", { address: venue.address })} whereMeta={say("app.cabinet.circle", { m: place.area_radius })}
        nobody={say("app.cabinet.qr_nobody")} nobodyMeta={say("app.cabinet.qr_nobody_meta")} pngText="PNG" onPng={png} shareText={say("app.qr.share")} onShare={() => void share()}
        said={<p role="status" className="k-sub" data-testid="qr-said">{said}</p>}
        venuesText={say("app.cabinet.venues")} onVenues={onBack} offersText={say("app.cabinet.offers_title")} onOffers={onOffers}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}

// newdesign4 screen 151 from the archive at 390/820/1440: the venues as tiles (coral: proved; light: waiting for the
// letter or for the envelope to be ordered), «Add a venue» last, the chosen venue's card (code, envelope) under them.
// The tabs (phone) and the rail (tablet, laptop) lead to the offers; «Account» (159) waits for its screen.
export function Venues({ onAdd, onOffers, onNew, onAccount }: { strip?: ReactNode; onAccount: () => void; onAdd: () => void; onOffers: () => void; onNew: () => void }) {
  const [rows, setRows] = useState<Venue[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const drawing = useDrawing();
  const load = () => venues().then((a) => (a.status === 200 ? setRows(a.body!.items) : setError(notTaken(a.status)))).catch(() => setError(notTaken(0)));
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = rows?.find((v) => v.id === pick && venueStep(v) !== "done") ?? null;
  const meta = (v: Venue) => {
    const step = venueStep(v);
    return step === "code" ? say("app.cabinet.waiting_letter") : step === "order" ? say("app.cabinet.order_needed") : say(`app.cabinet.status.${venueState(v.verification_status)}`);
  };
  const list = (
    <>
      {rows?.map((v, i) => (
        <VenueTile key={v.id} live={venueState(v.verification_status) === "verified"} waiting={venueState(v.verification_status) !== "verified"} add={false}
          d={Math.min(i + 1, 3)} testid="venue-tile" status={venueState(v.verification_status)} pressed={v.id === pick} onOpen={() => setPick(v.id)} name={v.name} meta={meta(v)} />
      ))}
      <VenueTile live={false} waiting={false} add d={3} testid="venue-add-open" status="" pressed={false} onOpen={onAdd} name={say("app.cabinet.add_venue")} meta="" />
    </>
  );
  const proved = rows?.find((v) => v.id === pick && venueStep(v) === "done" && v.place) ?? null;
  if (proved?.place) return <PlaceCode key={proved.id} venue={proved} place={proved.place} onBack={() => setPick(null)} onOffers={onOffers} onNew={onNew} onAccount={onAccount} />;
  if (open) return <Verify key={open.id} venue={open} onChanged={() => void load()} onBack={() => setPick(null)} onOffers={onOffers} onNew={onNew} onAccount={onAccount} />;
  const Drawn = drawing === "laptop" ? CabVenuesScreenLaptop : drawing === "tablet" ? CabVenuesScreenTablet : CabVenuesScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-venues" data-width={drawing} data-bare="">
      <Drawn list={list} listLabel={say("app.cabinet.venues")} error={<ErrorLine text={error} />}
        pane={null}
        note={say("app.cabinet.letter_note")} venuesText={say("app.cabinet.venues")} onVenues={() => setPick(null)} offersText={say("app.cabinet.offers_title")} onOffers={onOffers}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}

// newdesign4 screen 152 from the archive at 390/820/1440: name and address, the point offers are shown around (without
// it the node refuses to publish), the circle in the archive's chip row, «Continue». The archive's type chips and licence
// have no field on the node (BACKEND_GAPS 08.11), so the licence tile stays hidden and the row holds the circle.
export function AddVenue({ onDone, onOffers, onNew, onAccount }: { strip?: ReactNode; onAccount: () => void; onDone: () => void; onOffers: () => void; onNew: () => void }) {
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
      onDone();
    } finally {
      setBusy(false);
    }
  }
  const drawing = useDrawing();
  const Drawn = drawing === "laptop" ? CabAddVenueScreenLaptop : drawing === "tablet" ? CabAddVenueScreenTablet : CabAddVenueScreen;
  const chips = RADII.map((r) => (
    <CabChipScreen key={r} on={r === radius} off={r !== radius} testid={`venue-radius-${r}`} onPick={() => setRadius(r)} text={say("app.cabinet.metres", { m: r })} />
  ));
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-add-venue" data-width={drawing} data-bare="">
      <Drawn backLabel={say("app.reg.back")} onBack={onDone} title={say("app.cabinet.add_venue")}
        nameLabel={say("app.cabinet.name")} name={name} onName={(e) => setName(e.target.value)}
        addressLabel={say("app.cabinet.address")} address={address} onAddress={(e) => setAddress(e.target.value)}
        pointLabel={say("app.cabinet.point")} point={point} onPoint={(e) => setPoint(e.target.value)}
        radiusLabel={say("app.cabinet.radius")} chips={chips} licence={false} error={<ErrorLine text={refused} />}
        note={say("app.cabinet.letter_after")} goText={say("app.cabinet.continue")} goOff={!ready} busy={busy} onGo={() => void go()}
        venuesText={say("app.cabinet.venues")} onVenues={onDone} offersText={say("app.cabinet.offers_title")} onOffers={onOffers}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account={false} accountText={say("app.cabinet.account")} onAccount={onAccount}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}
