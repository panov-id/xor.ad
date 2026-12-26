// What is left of the old bars: the tabs' names, the shell's handler for them and the desktop's ad under the tabs.
// The menu itself is the redesign's (rw/menu.tsx).
import { createContext } from "react";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { adFor } from "./ads";

// "say" is no tab of its own: the rail's button asks the shell for the composer through the same onSelect.
export type Tab = "feed" | "tables" | "chats" | "me" | "say";

/** What the tabs do, given by the shell (App.tsx) to the menu of a screen that names no handler of its own. */
export const TabsContext = createContext<((tab: Tab) => void) | undefined>(undefined);

/** Screen 283 `ad-sidebar`: the slot under the laptop's tabs of the menu (rw/menu.tsx); draws nothing with the flag off. */
export const SideAd = () => <AdBoxScreen ad={adFor("sidebar")} />;
