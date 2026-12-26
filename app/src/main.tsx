import "./base-install.ts";
import { here } from "./base.ts";
import { createRoot } from "react-dom/client";
import { isCabinet } from "@sdk/cabinet.ts";
import "../tokens/fonts.css";
import "../tokens/nd4-fonts.gen.css";
import "../tokens/sosed.gen.css";
import "../tokens/motion.css";
import "../tokens/layout.css";
import "../tokens/me.css";
import "../tokens/themes.css";
import "../tokens/legacy-bridge.css";
import "../tokens/nd4-themes.gen.css";
import "../tokens/kit.css";
import "../tokens/nd4.css";
import "../tokens/nd4-kit.css";
import "../tokens/nd-icons.css";
import "./shell/shell.css";
import { applyTheme, followSun } from "./brands/sosed/theme";

// The look before the first paint; «by the sun» turns day and night at the place's sunrise and sunset (owner 2026-10-30).
applyTheme();
followSun();
import "./screens/screens.css";
import "./screens/me/me.css";
import "../tokens/wide.css";
import "../tokens/rw.css";
import "./screens/rw-entry.css";
import "./screens/rw-feed.css";
import "./screens/rw-talks.css";
import "./screens/rw-tables.css";
import "./screens/rw-lost.css";
import "./screens/rw-spots.css";
import "./screens/rw-me.css";
import "./screens/rw-move.css";
import "./screens/rw-offers.css";
import { Cabinet } from "./screens/cabinet/Cabinet";
import { App } from "./shell/App";
import { ChatStand, type ChatStandPane } from "./screens/chat-stand";
import { ComposerStand } from "./screens/composer-stand";
import { DepartureDone } from "./screens/Departure";
import { RwStand } from "./rw/stand";

// The advertiser's cabinet is its own page (web/src/App.tsx CABINET): adv.<storefront>, or /adv on a stand.
// The stand's build draws a few panes from views of their own for the measure (screens/chat-stand.tsx); a real
// build has no such path.
const stand = import.meta.env.VITE_STAND === "1" ? here().match(/^\/stand\/(chat|chat-over|chat-more|chat-game|chat-game-[a-z0-9-]+|chat-keys|chat-safety|composer|departure-done|rw-[a-z]+)$/)?.[1] : undefined;
createRoot(document.getElementById("root")!).render(stand === "composer" ? <ComposerStand />
  : stand === "departure-done" ? <DepartureDone bare onGone={() => {}} />   // the end of a move: reached in the app only through the node's approval (T-066.4)
  : stand?.startsWith("rw-") ? <RwStand pane={stand.slice(3)} />   // the redesign's parts (app/src/rw, T-090.2)
  : stand ? <ChatStand pane={stand as ChatStandPane} />
  : isCabinet(location.hostname, here()) ? <Cabinet /> : <App />);
