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
import { failedLine, label, LANG, nameOf, say } from "../../i18n";
import { storedPlace } from "../../place";
import { readChoice } from "../../brands/sosed/theme";
import { useMinWidth } from "../../shell/useMinWidth";
import { adFor } from "../../shell/ads";
import { AdBoxScreen } from "../../nd4/screens/ad-box.gen";
import type { Tab } from "../../shell/TabBar";
import { Card, Count, Fill, Line, List, Notice, nth, Place as Pill, Round, Row, RwScreen, Say, Square, Squares, Top, Two } from "../../rw";
import { AgeFilter, bandText } from "./AgeFilter";
import { Blocked } from "./Blocked";
import { ChangePin } from "./ChangePin";
import { EditName } from "./EditName";
import { Visibility } from "./Visibility";
import { Departure, DepartureDone } from "../Departure";
import { Hidden } from "./Hidden";
import { awayValue, hubSub, hubTitle, legalValue, SecurityPage } from "./Hubs";
import { LangPicker } from "./LangPicker";
import { Legal } from "./Legal";
import { filterRange, rangeText, meParent } from "./me-logic";
import { Place } from "./Place";
import { PlaceQr } from "./PlaceQr";
import { Reissue } from "./Reissue";
import { Reset } from "./Reset";
import { Statements } from "./Statements";
import { Support } from "./Support";
import { MeList, MeSide } from "./MeList";
import { StepAway } from "./StepAway";
import { Theme } from "./Theme";
import { Notifications } from "./Notifications";
import { MeHelp } from "./look";
import { goSpot } from "../spot-parts";

type HubKey = "visibility" | "look" | "security" | "away" | "legal" | "restrictions";
// every place in Me's depth has its address /me/<sub> (shell/deep.ts, owner 07.11.2026)
export const SUBS = ["age", "move", "hub-visibility", "hub-security", "name", "theme", "lang", "filter", "pin", "reissue", "away", "place", "place-qr", "legal", "statements", "notifications", "support", "hidden", "blocked", "reset"] as const;
export type Sub = (typeof SUBS)[number];
type Profile = { name: string; age: number; pending?: string; filter_age_min?: number | null; filter_age_max?: number | null };

export function Me({ client, onTab, onClosed, onAway, onMoved, onPaper, open: opened = null }: { client: Client; onTab: (tab: Tab) => void; onClosed: () => void; onAway: (until: number) => void; onMoved: () => void; onPaper?: () => void; open?: Sub | null }) {
  const [sub, setSub] = useDeep<Sub>("/me", SUBS, opened);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [restrictions, setRestrictions] = useState(0);
  // How many I hid and whom I blocked (tablet_834_Me: «Hidden phrases 2», «Blocked 1»): the lists' own calls; a refusal shows no number.
  const [hidden, setHidden] = useState<number | null>(null);
  const [blocked, setBlocked] = useState<number | null>(null);
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const wide = useMinWidth("--bp-tablet"), desk = useMinWidth("--bp-desktop");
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
  // the band a page has just saved, for the next page that draws it
  const kept = (p: Partial<Profile>) => setProfile((was) => was && { ...was, ...p });
  const range = profile ? filterRange(profile.age, profile.filter_age_min, profile.filter_age_max) : null;

  const shown: Sub | null = sub;
  const page = ((): ReactElement | null => { switch (shown) {
    case "name": return profile ? <EditName client={client} name={profile.pending ?? profile.name} age={profile.age} onDone={done} onBack={home} /> : null;
    // newdesign4 127: the name and the age are one page at every width; /me/age draws the age large
    case "age": return profile ? <EditName client={client} name={profile.pending ?? profile.name} age={profile.age} at="age" onDone={done} onBack={home} /> : null;
    case "move": return <Departure client={client} onBack={home} onGone={onMoved} onApproved={() => setMoved(true)} />;
    case "pin": return <ChangePin client={client} onDone={done} onBack={home} onPaper={onPaper} />;
    case "reset": return <Reset client={client} onClosed={onClosed} onBack={home} />;
    case "place": return <Place onChosen={done} onBack={home} onQr={() => setSub("place-qr")} />;
    case "place-qr": return <PlaceQr place={place} onBack={home} />;
    // newdesign4 130: «Who I see» is one page, the age band, the hidden and the blocked on it
    case "hub-visibility": return profile ? <Visibility client={client} age={profile.age} min={profile.filter_age_min} max={profile.filter_age_max} onKept={kept} onGo={setSub} onBack={() => setSub(null)} /> : null;
    case "hub-security": return <SecurityPage onGo={setSub} onMove={() => setSub("move")} onBack={() => setSub(null)} />;
    case "theme": return <Theme onBack={home} onLang={() => setSub("lang")} />;
    case "lang": return <LangPicker onBack={home} />;
    case "legal": return <Legal client={client} onDone={done} onBack={home} />;
    case "hidden": return <Hidden client={client} onBack={done} />;
    case "blocked": return <Blocked client={client} onBack={done} />;
    case "statements": return <Statements client={client} onBack={home} onSupport={() => setSub("support")} />;
    // T-051.6: «Support» — my requests and the person's answers
    case "support": return <Support client={client} onBack={home} onStatements={() => setSub("statements")} />;
    // newdesign4 133: the switches and the quiet hours
    case "notifications": return <Notifications onBack={home} />;
    case "away": return <StepAway client={client} onGone={onAway} onBack={home} />;
    case "filter": return profile ? <AgeFilter client={client} age={profile.age} min={profile.filter_age_min} max={profile.filter_age_max} onKept={kept} onBack={done} /> : null;
    case "reissue": return <Reissue client={client} onDone={done} onBack={home} onLost={() => setSub("move")} />;
  } return null; })();
  const who = profile ? `${profile.pending ?? profile.name}, ${profile.age}` : "…";
  const list = <MeList at={sub} who={who} device={say("app.me.on_device")} place={place.chosen ? place.name : undefined} range={range ? rangeText(range) : undefined}
    theme={say(`app.theme.${readChoice()}`)} restrictions={restrictions} onGo={setSub} />;
  if (page) return <MeSide.Provider value={list}>{page}</MeSide.Provider>;
  if (moved) return <DepartureDone onGone={onMoved} />;

  // a sub-page takes the hub's place at every width; at 1440 the list of the pages stays at its side
  const tiles = {
    visibility: [hubTitle("visibility"), range ? rangeText(range) : "\u00a0", "me-hub-visibility", "hub-visibility"],
    look: [say("app.theme.title"), say(`app.theme.${readChoice()}`), "me-theme", "theme"],
    security: [hubTitle("security"), hubSub("security"), "me-hub-security", "hub-security"],
    away: [say("app.me.away"), awayValue(), "me-away", "away"],
    legal: [label("web.legal.item"), legalValue(), "me-legal", "legal"],
    restrictions: [say("app.me.restrictions"), restrictions > 0 ? say("app.me.restrictions_n", { n: restrictions }) : "\u00a0", "me-restrictions", "statements"],
  } as const satisfies Record<HubKey, readonly [string, string, string, Sub]>;
  const square = (key: HubKey, icon: string) => {
    const [title, note, testid, to] = tiles[key];
    return <Square icon={icon} title={title} note={note} onClick={() => setSub(to)} data-testid={testid} />;
  };
  return (
    <RwScreen name="me" title={say("app.tab.me")} tab="me" onTab={onTab} aside={list} asideSide="start" asideLabel={say("app.tab.me")}>
      <Top big title={(
        <button type="button" className="rw-me-name" aria-label={hubTitle("profile")} disabled={!profile} onClick={() => setSub("name")} data-testid="me-hub-profile"><span data-testid="me-name-age">{who}</span></button>
      )} note={say("app.me.on_device")}>
        <MeHelp title={say("app.tab.me")} lines={[["eye", say("app.me.foot")], ["alone", say("app.me.see_line")], ["device", say("app.theme.kept")]]} />
        <Round icon="pen" label={say("app.me.edit")} disabled={!profile} onClick={() => setSub("name")} data-testid="me-name" />
      </Top>
      <Line gap={8}>
        <Pill onClick={() => setSub("place")} data-testid="me-place">{place.chosen ? place.name : say("app.feed.place")}</Pill>
        <Pill icon="lang" aria-label={`${label("web.lang.title")}: ${nameOf(LANG)}`} onClick={() => setSub("lang")} data-testid="me-lang">{nameOf(LANG)}</Pill>
      </Line>
      <Fill>
        {error && <Notice icon="alert" role="alert" data-testid="error">{error}</Notice>}
        <Card className="rw-no-phone">
          <p className="rw-lbl">{say("app.me.see_title")}</p><Say size="xl">{who}</Say><p className="rw-sub">{say("app.me.see_line")}</p>
        </Card>
        {/* at 1440 the list at the side has these pages, and carries their testids */}
        {!desk && (
          <Squares className="rw-me-squares">
            {square("visibility", "eye")}
            {square("look", "theme")}
            {square("security", "shield")}
            {square("away", "door")}
            {square("legal", "doc")}
            <Square icon="bell" title={say("app.notif.s_title")} note={label("app.notif.quiet")} onClick={() => setSub("notifications")} data-testid="me-notifications" />
          </Squares>
        )}
        {wide && (
          <Two>
            <List className="rw-rise" style={nth(6)}>
              <Row icon="eye" go title={<b className="rw-h2">{hubTitle("visibility")}</b>} onClick={() => setSub("hub-visibility")} data-testid={desk ? "me-hub-visibility" : "me-visibility-head"} />
              <Row title={say("web.filter.title")} value={range ? bandText(range) : undefined} onClick={() => setSub("filter")} data-testid="me-filter" />
              <Row title={say("app.me.hidden")} value={hidden ?? undefined} onClick={() => setSub("hidden")} data-testid="me-hidden" />
              <Row title={say("app.me.blocked")} value={blocked ?? undefined} onClick={() => setSub("blocked")} data-testid="me-blocked" />
              <Row title={say("web.qr.title")} value={place.chosen ? place.name : undefined} onClick={() => setSub("place-qr")} data-testid="me-place-qr" />
            </List>
            <List className="rw-rise" style={nth(7)}>
              <Row icon="shield" go title={<b className="rw-h2">{hubTitle("security")}</b>} onClick={() => setSub("hub-security")} data-testid={desk ? "me-hub-security" : "me-security-head"} />
              <Row title={label("pin.item")} onClick={() => setSub("pin")} data-testid="me-pin" />
              <Row title={label("reissue.item")} onClick={() => setSub("reissue")} data-testid="me-reissue" />
              <Row title={label("move.item")} onClick={() => setSub("move")} data-testid="me-move" />
              <Row title={label("reset.item")} tone="danger" onClick={() => setSub("reset")} data-testid="me-reset" />
            </List>
          </Two>
        )}
        <List>
          <Row icon="alert" go title={restrictions > 0 ? <span data-testid="me-statements">{say("statements.count", { n: restrictions })}</span> : tiles.restrictions[0]}
            note={restrictions > 0 ? say("app.me.restriction_why") : undefined} end={restrictions > 0 ? <Count>{restrictions}</Count> : undefined}
            onClick={() => setSub(tiles.restrictions[3])} data-testid={tiles.restrictions[2]} />
          <Row icon="phrase" go title={say("app.me.support")} onClick={() => setSub("support")} data-testid="me-support" />
          <Row icon="plus" go title={say("app.spot_new.title")} note={say("app.spot_new.lead")} onClick={() => goSpot({ at: "spot-new" })} className="rw-me-spot" data-testid="me-spot-new" />
        </List>
        <AdBoxScreen ad={adFor("me-bottom")} />
        <p className="rw-sub rw-me-foot rw-no-laptop" data-testid="me-foot">{say("app.me.foot")}</p>
      </Fill>
    </RwScreen>
  );
}
