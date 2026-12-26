// The advertiser's account: the e-mail the session is for (GET /adv/me), the venues, the language (the next of the app's
// languages, kept as the splash keeps it) and «Sign out» (POST /adv/sign-out). «Terms for venues» and «Delete the account»
// have nothing on the node (BACKEND_GAPS 08.11) and are not drawn. T-090.11: no sheet of its own, the frame of the cabinet's others.
import { useEffect, useState } from "react";
import { me, signOut, venues } from "@sdk/cabinet.ts";
import { keep, LANG, listed, nameOf, say, sayCount } from "../../i18n";
import { Button, Foot, List, Row } from "../../rw";
import { Bad } from "../me/look";
import { CabScreen, type Ways } from "./parts";

export function Account({ ways, onOut }: { ways: Ways; onOut: () => void }) {
  const [email, setEmail] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
  return (
    <CabScreen name="cabinet-account" title={say("app.cabinet.account")} at="account" ways={ways} onBack={ways.onVenues} fill={{ col: true, mid: true }}
      foot={<Foot col><Button kind="danger" icon="door" wait={busy} onClick={() => void out()} data-testid="account-out">{say("app.cabinet.sign_out")}</Button></Foot>}>
      <List className="rw-rise">
        <Row icon="me" title={email} note={say("app.cabinet.sign_in_by_link")} data-testid="account-email" />
        <Row icon="store" title={count === null ? say("app.cabinet.venues") : sayCount("app.cabinet.venues_n", count)} go onClick={ways.onVenues} data-testid="account-venues" />
        <Row icon="lang" title={say("app.cabinet.language")} value={nameOf(LANG)} go onClick={() => { if (next !== LANG) keep(next); }} data-testid="account-lang" />
      </List>
      <Bad error={error} />
    </CabScreen>
  );
}
