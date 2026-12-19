import { here } from "../../base.ts";
// The advertiser's cabinet in the new shell (sheets w4_cabinet-sign-in, -sent, -venues, -offers, -new-offer; sosed
// Dusk). It is its own page, as in the web (web/src/App.tsx CABINET): at adv.<storefront> on a real deployment, at
// /adv on a stand — a separate web sign-in by mail with a session cookie of its own, no identity, no tab bar. The
// only way in is the link from the letter (`/enter#<token>`, the token in the fragment so no server log has it),
// opened in the browser that asked. The calls and readings are depth/core/cabinet.ts's; one view per sheet below.
import { type ReactNode, useEffect, useState } from "react";
import { useDeep } from "../../shell/deep";
import { me, openSession, tokenFromLink } from "@sdk/cabinet.ts";
import { Offers, NewOffer } from "./Offers";
import { Strip, type Tabs } from "./parts";
import { Expired, Sent, SignIn } from "./SignIn";
import { AddVenue, Venues } from "./Venues";
import { Account } from "./Account";

// every view but the sign-in has its address under the cabinet's base (owner 07.11.2026): /adv/sent, /adv/offers …
export const CABINET_PLACES = ["sent", "expired", "venues", "add-venue", "offers", "new-offer", "account"] as const;
type Place = (typeof CABINET_PLACES)[number];
type View = "loading" | "sign-in" | Place;
const INSIDE: readonly View[] = ["venues", "add-venue", "offers", "new-offer", "account"];

/** The cabinet's own base for a path: the path less a known place or the letter's /enter («/» on adv.<storefront>). */
export function cabinetBase(path: string): string {
  const p = path.replace(/\/+$/, "").replace(/\/enter$/, "");
  const last = p.slice(p.lastIndexOf("/") + 1);
  return ((CABINET_PLACES as readonly string[]).includes(last) ? p.slice(0, p.lastIndexOf("/")) : p) || "";
}

export function Cabinet() {
  const [base] = useState(() => cabinetBase(here()));
  const [place, goPlace] = useDeep<Place>(base, CABINET_PLACES);
  const [checked, setChecked] = useState(false);
  const [inSession, setInSession] = useState(false);
  // the e-mail the link went to, for screen 149: this tab's memory only, gone on a reload
  const [sentTo, setSentTo] = useState<string | null>(null);
  // a place the session cannot open (offers signed out, the sign-in signed in) is not shown: the right front instead
  const view: View = !checked ? "loading" : inSession ? (place && INSIDE.includes(place) ? place : "venues") : place === "sent" || place === "expired" ? place : "sign-in";
  const setView = (v: View) => goPlace(v === "loading" || v === "sign-in" ? null : v, v === "sign-in");

  useEffect(() => {
    void (async () => {
      const token = tokenFromLink(here(), location.hash);
      if (token !== null) {
        const opened = token ? await openSession(token).catch(() => ({ status: 0 })) : { status: 401 };
        const ok = opened.status === 204;
        history.replaceState(null, "", `${base}/${ok ? "venues" : "expired"}`);
        dispatchEvent(new PopStateEvent("popstate"));
        setInSession(ok);
        return setChecked(true);
      }
      const who = await me().catch(() => ({ status: 0 }));
      setInSession(who.status === 200);
      setChecked(true);
    })();
  }, []);

  const inside = view === "venues" || view === "add-venue" || view === "offers" || view === "new-offer" || view === "account";
  const tabs: Tabs | undefined = inside ? { active: view === "offers" || view === "new-offer" ? "offers" : "venues", onVenues: () => setView("venues"), onOffers: () => setView("offers") } : undefined;
  const strip: ReactNode = <Strip onHome={inside ? () => setView("venues") : undefined} current={view === "venues"} tabs={tabs} />;
  switch (view) {
    case "loading": return <main className="k-screen" data-screen="cabinet-loading"><div className="k-col">{strip}</div></main>;
    case "sign-in": return <SignIn strip={strip} onSent={(e) => { setSentTo(e); setView("sent"); }} />;
    case "sent": return <Sent strip={strip} email={sentTo} onAgain={() => setView("sign-in")} />;
    case "expired": return <Expired strip={strip} onAgain={() => setView("sign-in")} />;
    case "venues": return <Venues strip={strip} onAccount={() => setView("account")} onAdd={() => setView("add-venue")} onOffers={() => setView("offers")} onNew={() => setView("new-offer")} />;
    case "add-venue": return <AddVenue strip={strip} onAccount={() => setView("account")} onDone={() => setView("venues")} onOffers={() => setView("offers")} onNew={() => setView("new-offer")} />;
    case "offers": return <Offers strip={strip} onAccount={() => setView("account")} onNew={() => setView("new-offer")} onVenues={() => setView("venues")} />;
    case "new-offer": return <NewOffer strip={strip} onAccount={() => setView("account")} onList={() => setView("offers")} onVenues={() => setView("venues")} />;
    case "account": return <Account strip={strip} onVenues={() => setView("venues")} onOffers={() => setView("offers")} onNew={() => setView("new-offer")} onOut={() => { setInSession(false); setView("sign-in"); }} />;
  }
}
