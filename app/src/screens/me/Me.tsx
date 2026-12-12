// w4_me (sosed Dusk, mobile): the name card, the settings as rows, the tab bar; what each row opens is its own
// screen in this folder (w4_me-edit-name, w4_me-pin, w4_me-reset, w4_place, w4_place-qr, w4_theme, w4_legal,
// w4_statements, w4_step-away, w4_age-filter). The web's Me (web screens/Me.tsx) through the same SDK calls:
// client.profile, statements; the rows' testids are the web's (me-name, me-theme, me-lang, me-filter, me-pin,
// me-reissue, me-move, me-away, me-legal, me-reset, me-statements) plus me-place, me-hidden, me-blocked.
//
// The rows of the sheets: w4_me (390) draws seven; tablet_834_Me adds «Hidden phrases», «Blocked» (with their counts), «Documents»
// and the step-away's choices on its row — the choices only from the tablet up (the phone's sheet has none). The place row and the
// statements row (only while the node holds one) are this shell's, no sheet draws them.
// Not here yet (rows drawn, opening a titled stand-in): the move (w4_wizard-*).
// Stepping away hands the moment it ends to onAway: the shell opens its own away screen (screens/Away.tsx, w2_away).
import { useEffect, useState, type ReactElement } from "react";
import { useDeep } from "../../shell/deep";
import type { Client } from "@sdk/client.ts";
import { failedLine, label, say } from "../../i18n";
import { storedPlace } from "../../place";
import { readChoice } from "../../brands/sosed/theme";
import { useDrawing } from "../../nd4/drawing";
import { MeHubScreen } from "../../nd4/screens/me-hub.gen";
import { MeHubScreenLaptop } from "../../nd4/screens/me-hub-laptop.gen";
import { MeHubScreenTablet } from "../../nd4/screens/me-hub-tablet.gen";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import { Rail, RailTablet, TabBar, type Tab } from "../../shell/TabBar";
import { AgeFilter } from "./AgeFilter";
import { Blocked } from "./Blocked";
import { ChangePin } from "./ChangePin";
import { EditName } from "./EditName";
import { Visibility } from "./Visibility";
import { Departure, DepartureDone } from "../Departure";
import { Hidden } from "./Hidden";
import { hubTitle, SecurityPage } from "./Hubs";
import { LangPicker } from "./LangPicker";
import { Legal } from "./Legal";
import { filterRange, rangeText, meParent } from "./me-logic";
import { Place } from "./Place";
import { PlaceQr } from "./PlaceQr";
import { Reissue } from "./Reissue";
import { Reset } from "./Reset";
import { Statements } from "./Statements";
import { Support } from "./Support";
import { Row } from "./parts";
import { StepAway } from "./StepAway";
import { Theme } from "./Theme";
import { Notifications } from "./Notifications";

type HubKey = "visibility" | "look" | "security" | "away" | "legal" | "restrictions";
// every place in Me's depth has its address /me/<sub> (shell/deep.ts, owner 07.11.2026)
export const SUBS = ["age", "move", "hub-visibility", "hub-security", "name", "theme", "lang", "filter", "pin", "reissue", "away", "place", "place-qr", "legal", "statements", "notifications", "support", "hidden", "blocked", "reset"] as const;
export type Sub = (typeof SUBS)[number];
type Profile = { name: string; age: number; pending?: string; filter_age_min?: number | null; filter_age_max?: number | null };

export function Me({ client, onTab, onClosed, onMove, onAway, onMoved, onPaper, open: opened = null }: { client: Client; onTab: (tab: Tab) => void; onClosed: () => void; onMove: () => void; onAway: (until: number) => void; onMoved: () => void; onPaper?: () => void; open?: Sub | null }) {
  const [sub, setSub] = useDeep<Sub>("/me", SUBS, opened);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [restrictions, setRestrictions] = useState(0);
  // How many I hid and whom I blocked (tablet_834_Me: «Hidden phrases 2», «Blocked 1»): the lists' own calls; a refusal shows no number.
  const [hidden, setHidden] = useState<number | null>(null);
  const [blocked, setBlocked] = useState<number | null>(null);
  const drawing = useDrawing();
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const place = storedPlace();
  useEffect(() => {
    client.profile()
      .then((p) => setProfile(p as unknown as Profile))
      .catch((e: Error) => setError(failedLine(e)));
    client.hidden().then((rows) => setHidden(rows.length)).catch(() => setHidden(null));
    client.blocks().then((rows) => setBlocked(rows.length)).catch(() => setBlocked(null));
    client.statements().then((s) => setRestrictions(s.length)).catch(() => setRestrictions(0));
  }, [refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  // a screen that a hub opened goes back to its hub; the hubs and the rest go back to Me
  const done = () => { setSub(meParent(sub) as Sub | null, true); setRefresh((n) => n + 1); };
  const home = () => setSub(meParent(sub) as Sub | null, true);
  const range = profile ? filterRange(profile.age, profile.filter_age_min, profile.filter_age_max) : null;

  const shown: Sub | null = sub;
  const page = ((): ReactElement | null => { switch (shown) {
    case "name": return profile ? <EditName client={client} name={profile.pending ?? profile.name} age={profile.age} onDone={done} onBack={home} /> : null;
    // newdesign4 127: the name and the age are one page at every width
    case "age": return profile ? <EditName client={client} name={profile.pending ?? profile.name} age={profile.age} onDone={done} onBack={home} /> : null;
    case "move": return <Departure client={client} onBack={home} onGone={onMoved} onApproved={() => setMoved(true)} />;
    case "pin": return <ChangePin client={client} onDone={done} onBack={home} onPaper={onPaper} />;
    case "reset": return <Reset client={client} onClosed={onClosed} onBack={home} />;
    case "place": return <Place onChosen={done} onBack={home} onQr={() => setSub("place-qr")} />;
    case "place-qr": return <PlaceQr place={place} onBack={home} />;
    // newdesign4 130: «Who I see» is one page, the age band, the hidden and the blocked on it
    case "hub-visibility": return profile ? <Visibility client={client} age={profile.age} min={profile.filter_age_min} max={profile.filter_age_max} onBack={() => setSub(null)} /> : null;
    case "hub-security": return <SecurityPage onGo={setSub} onMove={onMove} onBack={() => setSub(null)} />;
    case "theme": return <Theme onBack={home} onLang={() => setSub("lang")} />;
    case "lang": return <LangPicker onBack={home} />;
    case "legal": return <Legal client={client} onDone={done} onBack={home} />;
    case "hidden": return <Hidden client={client} onBack={done} />;
    case "blocked": return <Blocked client={client} onBack={done} />;
    case "statements": return <Statements client={client} onBack={home} />;
    // T-051.6: «Support» — my requests and the person's answers; no tile in the hub's six (me-hub*.gen.tsx are not edited), so Me draws its own row under the hub
    case "support": return <Support client={client} onBack={home} />;
    // newdesign4 133: the switches and the quiet hours; the hub has no tile for it (the hub's markup is me.py's), so it opens at /me/notifications
    case "notifications": return <Notifications onBack={home} />;
    case "away": return <StepAway client={client} onGone={onAway} onBack={home} />;
    case "filter": return profile ? <AgeFilter client={client} age={profile.age} min={profile.filter_age_min} max={profile.filter_age_max} onBack={done} /> : null;
    case "reissue": return <Reissue client={client} onDone={done} onBack={home} onLost={() => setSub("move")} />;
  } return null; })();
  if (page) return page;
  if (moved) return <DepartureDone onGone={onMoved} />;

  // docs/newdesign4 screen 125 `me` (126 with the coral line while a restriction stands): the archive's markup as is
  // (nd4/screens/me-hub*.gen.tsx from scripts/design/nd4-families/me.py); one column at every width, a sub-page takes its place
  const Hub = drawing === "laptop" ? MeHubScreenLaptop : drawing === "tablet" ? MeHubScreenTablet : MeHubScreen;
  const tiles = {
    visibility: [hubTitle("visibility"), range ? rangeText(range) : "\u00a0", "me-hub-visibility", "hub-visibility"],
    look: [say("app.theme.title"), say(`app.theme.${readChoice()}`), "me-theme", "theme"],
    security: [hubTitle("security"), "\u00a0", "me-hub-security", "hub-security"],
    away: [say("app.me.away"), "\u00a0", "me-away", "away"],
    legal: [label("web.legal.item"), "\u00a0", "me-legal", "legal"],
    restrictions: [say("app.me.restrictions"), restrictions > 0 ? say("app.me.restrictions_n", { n: restrictions }) : "\u00a0", "me-restrictions", "statements"],
  } as const satisfies Record<HubKey, readonly [string, string, string, Sub]>;
  const pick = <T,>(f: (v: readonly [string, string, string, Sub], k: HubKey) => T) =>
    Object.fromEntries((Object.keys(tiles) as HubKey[]).map((k) => [k, f(tiles[k], k)])) as Record<HubKey, T>;
  return (
    <main className="k-screen nd-screen" data-screen="me" data-width={drawing}>
      {drawing === "laptop" && <Rail active="me" />}
      {drawing === "tablet" && <RailTablet active="me" />}
      {error && <p className="k-note" data-tone="error" role="alert" data-testid="error">{error}</p>}
      <Hub title={profile ? `${profile.pending ?? profile.name}, ${profile.age}` : "…"} titleLabel={hubTitle("profile")} onTitle={() => setSub("name")}
        meta={place.chosen ? say("app.me.on_device_at", { place: place.name }) : say("app.me.on_device")} onMeta={() => setSub("place")}
        editLabel={say("app.me.edit")} onEdit={profile ? () => setSub("name") : undefined}
        onTile={pick((t) => () => setSub(t[3]))} tileId={pick((t) => t[2])} tileText={pick((t) => t[0])} tileValue={pick((t) => t[1])}
        dot={pick((_, k) => k === "restrictions" && restrictions > 0)}
        foot={say("app.me.foot")}
        banner={restrictions > 0} bannerTitle={say("statements.count", { n: restrictions })} bannerText={say("app.me.restriction_why")} onBanner={() => setSub("statements")}
        tabBar={drawing === "phone" ? <TabBar active="me" onSelect={onTab} /> : undefined} />
      {/* tablet and laptop: the hub's .scr is absolute over the whole main (tokens/nd4-kit.css), a row in the flow stands under it and no press lands */}
      <div style={drawing === "phone" ? undefined : { position: "absolute", zIndex: 4, bottom: 28, right: 32, left: drawing === "tablet" ? 144 : "calc(var(--panel-left) + 32px)" }}>
        <Row text={say("app.me.support")} onOpen={() => setSub("support")} testid="me-support" />
      </div>
      <AdBoxScreen ad={adFor("me-bottom")} />
    </main>
  );
}
