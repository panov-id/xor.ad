// The app's menu in the new look: a bar at the foot of a phone, a rail of 80 from 820, 232 with words, the brand and the ad's place at 1440.
// One markup, tokens/rw.css gives it the form; what a press does comes from the shell (shell/TabBar.tsx TabsContext).
import { useContext } from "react";
import { brand } from "@brand";
import { say } from "../i18n";
import { SideAd, type Tab, TabsContext } from "../shell/TabBar";
import { useMinWidth } from "../shell/useMinWidth";
import { Mark } from "./blocks";
import { Ico } from "./icons";

const TABS = [["feed", "feed"], ["tables", "dice"], ["chats", "talks"], ["me", "me"]] as const satisfies readonly (readonly [Tab, string])[];

/**
 * `tab`: the section the screen belongs to. On the section's own screen its tab does nothing; `sub`: a screen inside the section — its tab
 * leads back to the section, and a phone has no bar (the head's «back» is the way out, as the sheets draw it).
 */
export function Menu({ tab, sub, onTab }: { tab: Tab; sub?: boolean; onTab?: (tab: Tab) => void }) {
  const shell = useContext(TabsContext);
  const desk = useMinWidth("--bp-desktop"), wide = useMinWidth("--bp-tablet");
  if (sub && !wide) return null;
  const pick = (to: Tab) => { if (to === "say" || to !== tab || sub) (onTab ?? shell)?.(to); };
  const words = desk || !wide;   // the rail of 80 has no room for them: they are the buttons' names there
  return (
    <nav className="rw-nav rw-menu" aria-label={say("app.tab.main")} data-testid={desk ? "nav-laptop" : wide ? "nav-tablet" : "nav-phone"}>
      {wide && (
        <button type="button" className="rw-menu-say" aria-label={words ? undefined : say("app.rail.say")} onClick={() => pick("say")} data-testid="rail-say">
          <Ico name="pen" size={desk ? 20 : 24} />{words && say("app.rail.say")}
        </button>
      )}
      {TABS.map(([to, icon]) => (
        <button key={to} type="button" className="rw-menu-tab" aria-label={words ? undefined : say(`app.tab.${to}`)} aria-current={to === tab ? "page" : undefined} onClick={() => pick(to)} data-testid={`tab-${to}`}>
          <Ico name={icon} size={24} />{words && <span>{say(`app.tab.${to}`)}</span>}
        </button>
      ))}
      {desk && <SideAd />}
      {desk && <p className="rw-menu-brand"><Mark size={32} />{brand.name}</p>}
    </nav>
  );
}
