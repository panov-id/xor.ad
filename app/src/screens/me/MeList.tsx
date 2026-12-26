// «Me» at 1440: the list of its pages stands between the menu and the pane, the page on show lit. Me.tsx fills it once and hands it down
// (MeSide); a page of «Me» stands in <MeScreen> and has the menu, the list and the «back» of a phone without a word of its own.
import { type ComponentProps, createContext, type ReactNode, useContext } from "react";
import { label, LANG, nameOf, say } from "../../i18n";
import { Count, Row, RwScreen } from "../../rw";
import type { Sub } from "./Me";
import { hubTitle } from "./Hubs";
import { meParent } from "./me-logic";

/** the list, given by Me; outside «Me» (the first place, a move from the entry) there is none */
export const MeSide = createContext<ReactNode>(null);

/** A page of «Me» in the new frame. Shown outside «Me» it has neither the menu nor the list. */
export function MeScreen(props: Omit<ComponentProps<typeof RwScreen>, "tab" | "sub" | "aside" | "asideSide" | "asideLabel">) {
  const side = useContext(MeSide);
  return <RwScreen {...props} tab={side ? "me" : undefined} sub aside={side} asideSide="start" asideLabel={say("app.tab.me")} />;
}

export function MeList({ at, who, device, place, range, theme, restrictions, onGo }: {
  at: Sub | null; who: string; device: string; place?: string; range?: string; theme: string; restrictions: number; onGo: (sub: Sub | null) => void;
}) {
  const rows: { sub: Sub; icon: string; text: string; value?: string; end?: ReactNode }[] = [
    { sub: "name", icon: "pen", text: say("app.me.name_title") },
    { sub: "place", icon: "place", text: say("app.feed.place"), value: place },
    { sub: "hub-visibility", icon: "eye", text: hubTitle("visibility"), value: range },
    { sub: "theme", icon: "theme", text: say("app.theme.title"), value: theme },
    { sub: "lang", icon: "lang", text: label("web.lang.title"), value: nameOf(LANG) },
    { sub: "notifications", icon: "bell", text: say("app.notif.s_title") },
    { sub: "hub-security", icon: "shield", text: hubTitle("security") },
    { sub: "away", icon: "door", text: say("app.me.away") },
    { sub: "legal", icon: "doc", text: label("web.legal.item") },
    { sub: "statements", icon: "alert", text: say("app.me.restrictions"), end: restrictions > 0 ? <Count>{restrictions}</Count> : undefined },
    { sub: "support", icon: "phrase", text: say("app.me.support") },
  ];
  // on «Me» itself the squares are not drawn at 1440 (Me.tsx): four of the rows carry their testids
  const SQUARE: Partial<Record<Sub, string>> = { theme: "me-theme", away: "me-away", legal: "me-legal", notifications: "me-notifications" };
  // a page inside a page («Change PIN» in «Security») lights its parent's row; name and age are one page
  const lit = at === "age" ? "name" : rows.some((r) => r.sub === at) ? at : meParent(at);
  return (
    <>
      <Row icon="me" className="rw-me-who" title={<b className="rw-h2">{who}</b>} note={device} aria-current={at === null ? "page" : undefined} onClick={() => onGo(null)} data-testid="me-list-me" />
      <div className="rw-me-list">
        {rows.map((r) => <Row key={r.sub} icon={r.icon} title={r.text} value={r.value} end={r.end} aria-current={r.sub === lit ? "page" : undefined} onClick={() => onGo(r.sub)} data-testid={(at === null && SQUARE[r.sub]) || `me-list-${r.sub}`} />)}
      </div>
      <p className="rw-sub rw-me-foot">{say("app.me.foot")}</p>
    </>
  );
}
