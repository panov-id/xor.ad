// newdesign4 screen 159 from the archive at 390/820/1440: the advertiser's account. The e-mail the session is for
// (GET /adv/me), the venues (to 151), the language (the next of the app's languages, kept as the splash keeps it) and
// «Sign out» (POST /adv/sign-out). The archive's «Terms for venues» and «Delete the account» have nothing on the node
// (BACKEND_GAPS 08.11) and are not drawn.
import { type ReactNode, useEffect, useState } from "react";
import { me, signOut, venues } from "@sdk/cabinet.ts";
import { keep, LANG, listed, nameOf, say, sayCount } from "../../i18n";
import { ErrorLine } from "../me/parts";
import { brand } from "@brand";
import { useDrawing } from "../../nd4/drawing";
import { CabAccountScreen } from "../../nd4/screens/cab-account.gen";
import { CabAccountScreenTablet } from "../../nd4/screens/cab-account-tablet.gen";
import { CabAccountScreenLaptop } from "../../nd4/screens/cab-account-laptop.gen";

export function Account({ onVenues, onOffers, onNew, onOut }: { strip?: ReactNode; onVenues: () => void; onOffers: () => void; onNew: () => void; onOut: () => void }) {
  const [email, setEmail] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const drawing = useDrawing();
  useEffect(() => {
    void me().then((a) => { if (a.status === 200) setEmail(a.body!.email); }).catch(() => undefined);
    void venues().then((a) => { if (a.status === 200) setCount(a.body!.items.length); }).catch(() => undefined);
  }, []);
  async function out() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const a = await signOut();
      if (a.status >= 200 && a.status < 300) return onOut();
      setError(say("web.cabinet.notTaken", { status: a.status }));
    } catch {
      setError(say("web.cabinet.notTaken", { status: 0 }));
    } finally {
      setBusy(false);
    }
  }
  const next = listed()[1] ?? LANG;
  const Drawn = drawing === "laptop" ? CabAccountScreenLaptop : drawing === "tablet" ? CabAccountScreenTablet : CabAccountScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-account" data-width={drawing} data-bare="">
      <Drawn backLabel={say("app.reg.back")} onBack={onVenues} title={say("app.cabinet.account")} email={email} how={say("app.cabinet.sign_in_by_link")}
        venuesLine={count === null ? say("app.cabinet.venues") : sayCount("app.cabinet.venues_n", count)} langLabel={say("app.cabinet.language")} lang={nameOf(LANG)}
        onLang={() => { if (next !== LANG) keep(next); }} outText={say("app.cabinet.sign_out")} onOut={() => void out()} busy={busy} error={<ErrorLine text={error} />}
        venuesText={say("app.cabinet.venues")} onVenues={onVenues} offersText={say("app.cabinet.offers_title")} onOffers={onOffers}
        newText={say("app.cabinet.new_offer")} onNew={onNew} account accountText={say("app.cabinet.account")} onAccount={() => {}}
        word={say("app.cabinet.word", { name: brand.name })} />
    </main>
  );
}
