// newdesign4 16 `site`: sosed's own page at /site, open before any identity (shell/App.tsx). The archive's markup as is
// (nd4/screens/site*.gen.tsx, made by scripts/design/nd4-families/help.py); the words are the app's. «Enter the app» starts the app; the
// venues strip is drawn and not pressable (the venue cabinet is another address). Testids: site-enter, site-tile-<i>, site-foot.
import { brand } from "@brand";
import { documentAddress } from "@sdk/legal.ts";
import { keep, LANG, LANGUAGES, nameOf, say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { SiteScreen } from "../nd4/screens/site.gen";
import { SiteScreenLaptop } from "../nd4/screens/site-laptop.gen";
import { SiteScreenTablet } from "../nd4/screens/site-tablet.gen";

export const SITE_TILES = ["say", "like", "play", "lost", "spots", "places"] as const;
/** The page's own languages next to the current one (the archive: Ελληνικά · Русский). */
export const siteLanguages = (current: string, all: readonly string[]): string[] => ["el", "ru", "en"].filter((l) => l !== current && all.includes(l));

export function Site({ onEnter, onPaper }: { onEnter: () => void; onPaper: () => void }) {
  const wide = useDrawing();
  const Screen = wide === "laptop" ? SiteScreenLaptop : wide === "tablet" ? SiteScreenTablet : SiteScreen;
  const doc = (d: "terms" | "privacy") => documentAddress(brand.host, d);
  const foot = (
    <>
      <a href="/restore" onClick={(e) => { e.preventDefault(); onPaper(); }} data-testid="site-paper">{say("app.site.paper")}</a>
      {" · "}<a href={doc("terms")} target="_blank" rel="noopener noreferrer">{say("app.splash.terms")}</a>
      {" · "}<a href={doc("privacy")} target="_blank" rel="noopener noreferrer">{say("app.splash.privacy")}</a>
      {siteLanguages(LANG, LANGUAGES).map((l) => <span key={l}>{" · "}<a href="#lang" lang={l} onClick={(e) => { e.preventDefault(); keep(l); }} data-testid={`site-lang-${l}`}>{nameOf(l)}</a></span>)}
    </>
  );
  return (
    <main className="k-screen nd-screen" data-screen="site" data-width={wide} data-bare="">
      <Screen name={brand.name} tagline={say("app.site.tagline")} lead={say("app.site.lead")} enterText={say("app.site.enter")} onEnter={onEnter} enterNote={say("app.site.enter_note")}
        tiles={SITE_TILES.map((t) => say(`app.site.${t}`))} tileSubs={SITE_TILES.map((t) => say(`app.site.${t}_sub`))}
        venueTitle={say("app.site.venue")} venueSub={say("app.site.venue_sub")} venueGo={say("app.site.venue_go")} foot={foot} />
    </main>
  );
}
