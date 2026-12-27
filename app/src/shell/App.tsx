import { here } from "../base.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Line } from "@platform/chat/chat_state.ts";
import type { Client, Radius } from "@sdk/client.ts";
import { type ChatKeys, chatKeysFor, type InboxChatRow } from "@platform/chat/keys.ts";
import { gateOf, gateScreen, landing, ownsPath, pathOf, type Screen, seatScreen } from "../router";
import { Arrival } from "../screens/Arrival";
import { Chat } from "../screens/Chat";
import { Composer } from "../screens/Composer";
import { TalksPane } from "../screens/talks/TalksPane";
import { EmptyPane } from "./EmptyPane";
import { Intro } from "../screens/Intro";
import { Away } from "../screens/Away";
import { Feed } from "../screens/Feed";
import { type SentPhrase, sentOf } from "../screens/feed-logic";
import { Restore } from "../screens/Gate";
import { Update } from "../screens/Update";
import { useNewVersion } from "./update";
import { version as appVersion } from "../../package.json";
import { Loading } from "../screens/Loading";
import { Locked } from "../screens/Locked";
import { Register, type Seated } from "../screens/Register";
import { NameCard, Splash } from "../screens/Splash";
import { NotifAsk } from "../screens/NotifAsk";
import { markAsked, notifDue, permissionNow } from "../screens/notif-logic";
import { Unlock } from "../screens/Unlock";
import { Me } from "../screens/me/Me";
import { Inbox } from "../screens/talks/Inbox";
import { Likes } from "../screens/talks/Likes";
import { Match } from "../screens/talks/Match";
import type { MatchRow } from "../screens/talks/talks-logic";
import { NewTable } from "../screens/tables/NewTable";
import { Table } from "../screens/tables/Table";
import { Tables } from "../screens/tables/Tables";
import { Offer } from "../screens/Offer";
import { codeOfPath } from "@sdk/offer_exit.ts";
import { parseQr } from "@sdk/place_qr.ts";
import { Button } from "../rw/buttons";
import { Foot } from "../rw/screen";
import { Sheet } from "../rw/sheet";
import { Place } from "../screens/me/Place";
import { storedPlace } from "../place";
import { qrWhere } from "../screens/qr-where";
import { nameOf, storePlace } from "@sdk/place.ts";
import { label, say } from "../i18n";
import { dropGrace, forget, hiddenWithGrace, idleMs, leavingWithGrace, readRecord, type Record_, returningWithGrace, stampGrace, unlockByGrace, watchIdle, watchLifecycle } from "../vault";
import { LayerStack } from "./layers";
import { type Beside, Covered, PaneShell } from "./pane";
import { type Tab, TabsContext } from "./TabBar";
import { useSkeleton } from "./loading";
import { watchTaps } from "./ripple";
import { InPane } from "../screens/me/parts";
import { LostPrint } from "../screens/LostPrint";
import { seenMarksOf } from "../screens/lost-logic";
import { LostScan } from "../screens/LostScan";
import { SpotGone } from "../screens/SpotGone";
import { SpotFeed } from "../screens/SpotFeed";
import { SpotUnsent } from "../screens/SpotWrite";
import { SpotMine } from "../screens/SpotMine";
import { SpotPin } from "../screens/SpotPin";
import { SpotLive } from "../screens/SpotLive";
import { SpotLinkPage } from "../screens/SpotLinkPage";
import { ADS_ON } from "./ads";
import { OfferRefused, offerKey } from "../screens/offer-line";
import { SpotNew } from "../screens/SpotNew";
import { SpotPoster } from "../screens/SpotPoster";
import { spotCodeOfPath, SpotDrafts } from "../screens/spot-logic";
import { lostIdOfPath } from "../screens/lost-logic";
import { startTelegram, telegramBack, youngInTelegram } from "./telegram";

// A place QR (web App.tsx QR, sosed.place 26): `/location#p=…&s=…` read once at load and taken out of the address at
// once, so the cell stays in no history, tab restore or copied address; anything off the shape is no QR. Once seated,
// the place screen opens at the QR's point; nothing is kept until «Here».
const QR = /^\/location\/?$/.test(here()) ? parseQr(location.hash) : null;
if (/^\/location\/?$/.test(here())) history.replaceState(null, "", "/");
// newdesign4 74: «Check in» on a spot's sheet goes to `/join#c=<code>`; the code is read once here and taken out of the address, as the
// place QR is. Once seated the app joins (POST /spots/join); a code that no longer opens shows 76.
const JOIN = /^\/join\/?$/.test(here()) ? (/^#c=([^&]+)$/.exec(location.hash)?.[1] ?? null) : null;
const JOIN_CODE = JOIN && spotCodeOfPath(`/s/${JOIN}`);
if (/^\/join\/?$/.test(here())) history.replaceState(null, "", "/");
startTelegram();

// In the dev server ?boot=<ms> makes the boot wait, to look at the loading screen.
async function boot(): Promise<void> {
  const ms = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("boot")) : 0;
  if (ms > 0) await new Promise<void>((r) => setTimeout(r, ms));
}

// The gates before an identity (web/src/App.tsx): a step forward pushes a history entry named by
// the gate, Back walks them, a reload opens the gate the path names, or the PIN when this device
// keeps an identity — and no PIN at all within the reload grace (depth/core/grace.ts).
// The desktop (1440 and up, tokens/wide.css): the talks' pane stands at the right of the panel of these screens
// (sosed Dusk desktop_1440_Feed, _Phrase, _Tables, _Write; "Me" has none: its sheet is one panel); below it is not mounted and reads nothing.
const PANE_BESIDE = new Set<Screen["at"]>(["feed", "likes", "tables", "composer"]);   // likes: desktop-1440/3-nearby/my-marks
// The breakpoints are the tokens --bp-tablet and --bp-desktop (tokens/wide.css, the same numbers as its @media): read off :root, as Feed reads --fd-cols.
function minWidthOf(token: string): string {
  if (typeof getComputedStyle !== "function") return "";
  return `(min-width: ${getComputedStyle(document.documentElement).getPropertyValue(token).trim()})`;
}
// Where the notice of a phrase a spot did not take may stand: the sections themselves. A talk, a table or the composer has a field of its own at the foot.
const SECTIONS: ReadonlySet<Screen["at"]> = new Set<Screen["at"]>(["feed", "tables", "inbox", "me"]);

function useWide(token = "--bp-desktop"): boolean {
  const [wide, setWide] = useState(() => typeof matchMedia === "function" && matchMedia(minWidthOf(token)).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia(minWidthOf(token)), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

export function App() {
  useEffect(() => watchTaps(), []);
  const [screen, setScreen] = useState<Screen>({ at: "loading" });
  const [booting, setBooting] = useState(true);
  // One's own phrase just sent (Composer's answer), shown over the feed until taken down; leaving the feed drops it (web App.tsx leaveFeed).
  const [sent, setSent] = useState<SentPhrase | null>(null);
  useEffect(() => { if (screen.at !== "feed" && screen.at !== "composer") setSent(null); }, [screen.at]);
  // The identity the page holds (a registration made it, the PIN or the grace opened it), in memory only: the disk has it sealed.
  const [seated, setSeated] = useState<Seated | null>(null);
  // The chat keys of the seat (depth/web-platform/chat/keys.ts chatKeysFor): made from the long key the seat
  // holds, whichever way it was taken (registration, PIN, grace, a move); gone with the seat.
  const [chatKeys, setChatKeys] = useState<ChatKeys | null>(null);
  useEffect(() => {
    setChatKeys(null);
    if (!seated) return;
    let live = true;
    chatKeysFor(seated.client).then((k) => { if (live) setChatKeys(k); }, (e) => console.error(e));
    return () => { live = false; };
  }, [seated?.client]); // eslint-disable-line react-hooks/exhaustive-deps
  // Read lines by chat, for coming back to a talk: until the tab closes or the seat goes, never on disk (owner 03.11.2026).
  const joined = useRef(false);
  useEffect(() => {
    if (!seated || !JOIN_CODE || joined.current) return;
    joined.current = true;
    seated.client.joinSpot(JOIN_CODE).then((r) => { if (r.status === 404) setScreen({ at: "spot-gone" }); else if (r.status < 300) gate({ at: "spot", id: r.body.id }); }, (e) => console.error(e));
  }, [seated?.client]); // eslint-disable-line react-hooks/exhaustive-deps
  const heldLines = useMemo(() => new Map<string, Line[]>(), [seated?.client]); // eslint-disable-line react-hooks/exhaustive-deps
  // What is written into a spot and not said yet, with its send under way (T-095): the seat's memory, as the lines above.
  const spotDrafts = useMemo(() => new SpotDrafts(), [seated?.client]); // eslint-disable-line react-hooks/exhaustive-deps
  // Five minutes without input: the core is locked and the face is one line (Locked.tsx).
  const [locked, setLocked] = useState(false);
  // The vault's record as the page found it (null: none, or forgotten since): the gates read it.
  const vaulted = useRef<Record_ | null>(null);
  // An identity is on the page (a seat): Back and a typed address move between its screens (the feed, /move).
  const held = useRef(false);
  // The address the page opened on (a reload deep in Me, a table): after the PIN or the reload grace the seat
  // lands there, not on the feed (owner 07.11.2026: «роуты привязаны к экранам»). Used once.
  const wanted = useRef<string | null>(typeof location === "undefined" ? null : here());
  // the place QR leads once: a later seat (an unlock after a lock) does not open it again
  const qrUsed = useRef(false);
  const [qrAsk, setQrAsk] = useState<{ lat: number; lon: number; s: number } | null>(null);   // place-qr: the question over the feed
  // newdesign4 132: «Want a nudge?» once, right after the first talk both agreed to (notif-logic notifDue); then on to the talks as before
  const [notifAsk, setNotifAsk] = useState(false);
  const afterAgreed = () => {
    const store = typeof localStorage === "undefined" ? null : localStorage;
    if (notifDue(permissionNow(), store)) { markAsked(store); setNotifAsk(true); }
  };
  const [feedKey, setFeedKey] = useState(0);
  // Waiting rules (MOTION.md): the loading screen shows only if the wait outlasts 300 ms, and then stays 600 ms.
  const loadingShown = useSkeleton(booting);
  const fresh = useNewVersion(appVersion);   // screen 15: a newer build on the server
  const wide = useWide();
  const toPlace = () => { history.pushState({ gate: "place", i: 1 }, "", pathOf({ at: "place" })); setScreen({ at: "place" }); };
  // under the composer the feed stays mounted, hidden: its scroll and its page are there on the way back (shell/pane.tsx Covered)
  const feedOf = (seated: { client: Client }) => <Covered.Provider value={screen.at === "composer"}><Feed key={feedKey} client={seated.client} onTab={tab} onCompose={openComposer} sent={sent} onTakenDown={() => setSent(null)} onLikes={toLikes} onNewTable={() => toNewTable()} onTable={toTable} onPlace={toPlace} onTalk={(row) => row.kind === "chat" ? openChat(row as unknown as InboxChatRow) : toMatch(row as unknown as MatchRow)} /></Covered.Provider>;
  // The desktop: the talks' screen opens a talk beside its list (archive README_design.md §13, laptop). On a tablet the
  // list and the talk each take the whole area (png/tablet-kypros-day/108-inbox, 113-chat; owner /go 03.11.2026).
  const [beside, setBeside] = useState<InboxChatRow | null>(null);
  // desktop-1440 5-talks/offer.svg: at wide a match opens in the right pane beside the talks, as a talk does
  const [besideMatch, setBesideMatch] = useState<MatchRow | null>(null);
  // The talks opened in the pane stay mounted while the inbox is open, so a hidden one keeps its room and its unseen lines;
  // leaving the inbox unmounts them, and heldLines above carries what they had read.
  const [openTalks, setOpenTalks] = useState<InboxChatRow[]>([]);
  const talks = beside && !openTalks.some((r) => r.id === beside.id) ? [...openTalks, beside] : openTalks;
  useEffect(() => { setOpenTalks(talks); }, [beside?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (screen.at !== "inbox" || !seated) setOpenTalks(beside && seated ? [beside] : []); }, [screen.at, seated?.client]); // eslint-disable-line react-hooks/exhaustive-deps
  // The seat went (moved away, or closed): the next person in this tab must not open the last one's talk (panel 05.11).
  const [tgYoung, setTgYoung] = useState(false);
  const dropPane = () => { setBeside(null); setBesideMatch(null); setOpenTalks([]); };
  useEffect(() => { telegramBack((history.state?.i ?? 0) > 0); }, [screen]);
  // a step in a screen's depth (shell/deep.ts) or Back within it leaves `screen` as it is: the Telegram Back follows the entry
  useEffect(() => {
    const follow = () => telegramBack((history.state?.i ?? 0) > 0);
    addEventListener("deep", follow); addEventListener("popstate", follow);
    return () => { removeEventListener("deep", follow); removeEventListener("popstate", follow); };
  }, []);
  const closeBeside = (id: string) => { setBeside((b) => (b?.id === id ? null : b)); setOpenTalks((all) => all.filter((r) => r.id !== id)); };

  useEffect(() => {
    void (async () => {
      await boot();
      const record = await readRecord().catch(() => undefined);
      vaulted.current = record ?? null;
      // A reload within 30 s of the last input (owner 14.10.2026; grace.ts): the seals open with what this tab
      // kept, no PIN — the page lands where seat() lands (a place QR opened is the place at its point).
      const graced = record ? await unlockByGrace(record).catch(() => null) : null;
      if (graced) {
        seat({ client: graced.client, sealed: graced.wrapSame ? "unlocked" : "unlocked-new-wrap" });
        return setBooting(false);
      }
      // An offer's link (`/o/<code>`, web App.tsx): its exit screen opens before any unlock; a kept identity stays shut.
      const offered = codeOfPath(here());
      if (offered) {
        setScreen({ at: "offer", code: offered });
        return setBooting(false);
      }
      // newdesign4 69: a lost notice's flyer QR (`/l/<id>`) opens its page as an offer's link does: no PIN, a kept identity stays shut
      const lostId = lostIdOfPath(here());
      if (lostId) {
        setScreen({ at: "lost-page", id: lostId });
        return setBooting(false);
      }
      // newdesign4 76: a spot's code (`/s/<code>`, its poster's QR or a live screen) opens before any unlock, as a lost flyer does
      const spotCode = spotCodeOfPath(here());
      if (spotCode) {
        setScreen({ at: "spot-link", code: spotCode });
        return setBooting(false);
      }
      const to = gateScreen(here(), vaulted.current);
      if (gateOf(here())) history.replaceState({ gate: to.at, i: 0 }, "", pathOf(to));
      setScreen(to);
      setBooting(false);
    })();
  }, []);

  useEffect(() => {
    // An entry of the feed (its open card included) is the feed's own to read (screens/Feed.tsx), not a gate to re-pick.
    const onPop = () => {
      // Seated, Back that lands on a gate (splash, register: entries left from before the seat) does not reopen it:
      // the screen stays and takes that entry over (an away keeps its until), so a person in never sees the splash again.
      if (held.current && gateOf(here())) {
        setScreen((now) => {
          const until = (now as { until?: number }).until;
          history.replaceState({ gate: now.at, i: 0, ...(until === undefined ? {} : { until }) }, "", pathOf(now));
          return now;
        });
        return;
      }
      setScreen((now) => {
      if (now.at === "loading" || (now.at === "feed" && (history.state as { gate?: string } | null)?.gate === "feed")) return now;
      const offered = held.current ? null : codeOfPath(here());
      if (offered) return { at: "offer", code: offered };
      if (!held.current || gateOf(here())) return gateScreen(here(), vaulted.current);
      const to = seatScreen(here(), history.state as Parameters<typeof seatScreen>[1]);
      // A seat's address that opens another screen (an /away whose until lapsed): the entry says where the person is.
      if (!ownsPath(here(), to)) history.replaceState({ gate: to.at, i: 0 }, "", pathOf(to));
      return to;
      });
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  // The document leaving, hidden, frozen, back from the bfcache: the grace's marks (the same as the web's).
  useEffect(() => watchLifecycle({ hiddenWithGrace, leavingWithGrace, returningWithGrace }), []);

  // The lock (web App.tsx W13-WL): five minutes without input with an identity on the page. The reload grace
  // dies with the lock: a reload now asks the PIN. Not `registered` alone: a raised identity has a session before a PIN.
  useEffect(() => {
    if (!seated || locked) return;
    const client = seated.client;
    const watch = watchIdle(() => {
      if (!client.canLock || client.locked) return;
      void dropGrace().then(() => client.lock()).then(() => setLocked(true));
    }, stampGrace, idleMs());
    return () => watch.stop();
  }, [seated?.client, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  // The stand's build only: the client in the page's own scope for a test to drive (web does the same).
  useEffect(() => {
    if (import.meta.env.VITE_STAND !== "1") return;
    (globalThis as unknown as { xor?: unknown }).xor = seated ? { client: seated.client, openChat } : undefined;
  }, [seated]);

  function gate(to: Screen) {
    const was = history.state as { gate?: string; i?: number } | null;
    history.pushState({ gate: to.at, i: was?.gate && typeof was.i === "number" ? was.i + 1 : 1 }, "", pathOf(to));
    setScreen(to);
  }
  // A gate's own "back": the browser's when a gate lies behind, else the first gate in place.
  function gateBack() {
    const was = history.state as { gate?: string; i?: number } | null;
    if (was?.gate && (was.i ?? 0) > 0) return history.back();
    const to: Screen = vaulted.current ? { at: "unlock", record: vaulted.current } : { at: "splash" };
    history.replaceState({ gate: to.at, i: 0 }, "", pathOf(to));
    setScreen(to);
  }

  // Registered or unlocked: the feed. The gates behind are left: Back does not return to them. A place QR opened, or
  // the first entry with no place on this device (GOALS: a step before the feed, not Rome in silence): the place first.
  function seat(who: Seated, fresh = false) {
    vaulted.current = null;
    held.current = true;
    setSeated(who);
    // place-qr (the owner, 28.10): a QR opened asks over the feed; it no longer opens the place screen
    const qr = qrUsed.current ? null : QR;
    qrUsed.current = qrUsed.current || !!qr;
    const first = landing(null, storedPlace().chosen, fresh);
    const asked = wanted.current;
    wanted.current = null;
    const back = asked && !fresh && !qr && first.at === "feed" && !gateOf(asked) && !codeOfPath(asked) ? seatScreen(asked, null) : null;
    const kept = back && back.at !== "feed" && ownsPath(asked as string, back) ? back : null;
    const to: Screen = kept ?? (qr && first.at === "place" ? { at: "feed" } : first);
    if (qr) setQrAsk(qr);
    history.replaceState({ gate: to.at, i: 0 }, "", kept ? (asked as string).replace(/\/+$/, "") : pathOf(to));
    setScreen(to);
    void awayCheck(who.client);
    // a person under 18 restored by the code into Telegram stops here; the identity stays for a browser
    void who.client.profile().then((p) => { if (typeof p?.age === "number" && youngInTelegram(p.age)) setTgYoung(true); }).catch(() => {});
  }
  // Seated while a step away is on (the profile says until when; web App.tsx land): the away screen, not the feed.
  async function awayCheck(client: Client) {
    const until = (await client.profile().catch(() => null))?.stepped_away_until;
    if (typeof until === "number" && until > Date.now() / 1000) {
      history.replaceState({ gate: "away", i: 0, until }, "", pathOf({ at: "away", until }));
      setScreen({ at: "away", until });
    }
  }
  // Back to the feed from a seat's screen, in place (the away screen's end, the departure's back).
  function toFeed() {
    history.replaceState({ gate: "feed", i: 0 }, "", pathOf({ at: "feed" }));
    setScreen({ at: "feed" });
  }
  // Moved away: the node froze this session with the approval; this device forgets the identity and starts over (web App.tsx).
  function gone() {
    held.current = false;
    void forget().then(() => {
      dropPane();
      setSeated(null);
      history.replaceState({ gate: "splash", i: 0 }, "", pathOf({ at: "splash" }));
      setScreen({ at: "splash" });
    });
  }
  const unlocked = (client: Client, wrapSame: boolean) => seat({ client, sealed: wrapSame ? "unlocked" : "unlocked-new-wrap" });
  // The tab bar: the feed and "Me" are seats as the feed is (a reload asks the PIN); one replaces the other in history.
  // A chat opens over the screen it came from (the inbox, later; the stand now): its row rides in the entry, and
  // its own back is the history's Back (web App.tsx go/back).
  const openChat = (row: InboxChatRow, draft?: string) => {
    const was = history.state as { i?: number } | null;
    history.pushState({ gate: "chat", i: (typeof was?.i === "number" ? was.i : 0) + 1, row, draft }, "", pathOf({ at: "chat", row }));
    setScreen({ at: "chat", row, draft });
  };
  // The composer over the feed (web App.tsx: composer from the feed's «say it»): its circle rides in the entry; sent
  // or backed out of, the feed again by the history's Back.
  const openComposer = (radius: Radius) => {
    const was = history.state as { i?: number } | null;
    history.pushState({ gate: "composer", i: (typeof was?.i === "number" ? was.i : 0) + 1, radius }, "", pathOf({ at: "composer", radius }));
    setScreen({ at: "composer", radius });
  };
  const chatBack = () => ((history.state as { i?: number } | null)?.i ? history.back() : toFeed());
  const tab = (to: Tab) => {
    // the rail's «say something» (desktop_1440_*): the composer over the screen it is pressed on, with the feed's first circle
    if (to === "say") return openComposer(1000);
    if (to !== "feed" && to !== "tables" && to !== "chats" && to !== "me") return;
    const at = to === "chats" ? "inbox" : to;
    history.replaceState({ gate: at, i: 0 }, "", pathOf({ at }));
    setScreen({ at });
  };
  // The tables' «New table»: the wizard on top of the list, so its first Back (i: 1) is the history's Back onto /tables.
  // A row's «Watch»: the table over the list (i: 1, its id in the entry), so Back is the history's Back onto /tables.
  const toTable = (id: string) => {
    history.pushState({ gate: "table", i: 1, id }, "", pathOf({ at: "table", id }));
    setScreen({ at: "table", id });
  };
  const toNewTable = (game?: string) => {
    history.pushState({ gate: "new-table", i: 1, ...(game ? { game } : {}) }, "", pathOf({ at: "new-table" }));
    setScreen(game ? { at: "new-table", game } : { at: "new-table" });
  };
  // A table made: the list again, in place of the wizard's entry (the table's own screen, w3_table-*, is not in this shell yet).
  const toTables = () => {
    history.replaceState({ gate: "tables", i: 0 }, "", pathOf({ at: "tables" }));
    setScreen({ at: "tables" });
  };
  // The inbox's «Offers» circle: what I am in on, on top of the inbox.
  const toMatch = (row: MatchRow) => {
    // from the side pane of another screen the inbox is not mounted, and only the inbox draws besideMatch: go there too
    if (wide) { setBeside(null); setBesideMatch(row); if (screen.at !== "inbox") tab("chats"); return; }
    history.pushState({ gate: "match", i: 1, row }, "", pathOf({ at: "match", row }));
    setScreen({ at: "match", row });
  };
  // screen 113 at 1440 is three panes: a talk opened as its own screen at a wide width (a link, a reload, a turn from narrow) stands in the inbox's pane
  useEffect(() => {
    if (!wide || screen.at !== "chat") return;
    const row = screen.row;
    setBesideMatch(null); setBeside(row); tab("chats");
  }, [wide, screen]);
  // a match the same way (talks.html match at 1440: the list stays at its side); a window turned narrow gives it a screen of its own again
  useEffect(() => {
    if (wide && screen.at === "match") { setBeside(null); setBesideMatch(screen.row); tab("chats"); }
    else if (!wide && screen.at === "inbox" && besideMatch) { setBesideMatch(null); toMatch(besideMatch); }
  }, [wide, screen, besideMatch]);
  const toLikes = () => {
    history.pushState({ gate: "likes", i: 1 }, "", pathOf({ at: "likes" }));
    setScreen({ at: "likes" });
  };
  // The offer's exit, left: a seat goes back to its feed, in place; with no seat the page starts over from "/" (web App.tsx).
  const leaveOffer = () => {
    if (seated) return toFeed();
    history.replaceState(null, "", "/");
    location.reload();
  };
  // The identity closed for good (Me → Start again): nothing of it stays; the splash.
  const closed = () => {
    held.current = false;
    vaulted.current = null;
    dropPane();
    setSeated(null);
    history.replaceState({ gate: "splash", i: 0 }, "", pathOf({ at: "splash" }));
    setScreen({ at: "splash" });
  };

  if (tgYoung) return <LayerStack base={<main className="rw-screen rw-entry" data-screen="telegram-young"><div className="rw-frame"><div className="rw-pane"><NameCard line={<p className="rw-lead" role="alert" data-testid="telegram-young">{say("app.telegram.young_entry")}</p>} /></div></div></main>} />;
  // One line and nothing else while locked: no name, no counts, no rooms.
  if (locked && seated) return <LayerStack base={<Locked client={seated.client} onUnlocked={() => setLocked(false)} />} />;

  const view = () => {
    if (loadingShown) return <Loading />;
    switch (screen.at) {
      case "loading": return null; // the wait is under 300 ms: nothing is drawn
      case "splash": return <Splash onStart={() => gate({ at: "register" })} />;
      case "register": return <Register onDone={(who) => seat(who, true)} onRestore={() => gate({ at: "restore" })} onArrive={() => gate({ at: "arrival" })} onBack={gateBack} />;
      case "unlock": return <Unlock record={screen.record} onDone={unlocked} onForget={() => { vaulted.current = null; gate({ at: "splash" }); }} onRestore={() => gate({ at: "restore" })} />;
      // A clean device raised by the paper code: sealed under a new PIN, seated as after the PIN.
      case "restore": return <Restore over={seated?.client.identityId} onDone={(client) => seat({ client, sealed: "ok" })} onBack={gateBack} onNew={() => gate({ at: "register" })} onArrive={() => gate({ at: "arrival" })} />;
      // Arrived by a move: sealed under a first PIN, seated as after the PIN.
      case "arrival": return <Arrival onDone={(client) => seat({ client, sealed: "ok" })} onBack={gateBack} />;
      case "feed": return seated ? <>{feedOf(seated)}{qrAsk && <QrAsk at={qrAsk} onLater={() => setQrAsk(null)} onPut={(p) => { storePlace(p); setQrAsk(null); setFeedKey((k) => k + 1); }} />}</> : null;
      // desktop 3-nearby composer.svg: at the desktop the composer stands in the pane beside the feed
      case "composer": return seated ? <>{wide && feedOf(seated)}<Composer key={screen.lost ? "lost" : "phrase"} client={seated.client} radius={screen.radius} lost={screen.lost} onKind={(l) => { history.replaceState(history.state, "", pathOf({ at: "composer", radius: screen.radius, lost: l })); setScreen({ at: "composer", radius: screen.radius, lost: l }); }} onSent={(result, text) => { setSent(sentOf(result, text)); /* 65 → 68: a lost notice just posted goes on to its flyer */ if (screen.lost && result.state === "published") { history.replaceState({ id: result.id, text }, "", pathOf({ at: "flyer", id: result.id, text })); setScreen({ at: "flyer", id: result.id, text }); } else chatBack(); }} onBack={chatBack} onTab={tab} onPlace={toPlace} /></> : null;
      case "tables": return seated ? <Tables client={seated.client} onTab={tab} onNewTable={toNewTable} onTable={toTable} /> : null;
      // Back keeps the seat (web TB1); standing up, or a seat lost, is the list again.
      case "table": return seated ? <Table key={screen.id} client={seated.client} tableId={screen.id} onBack={() => ((history.state as { i?: number } | null)?.i ? history.back() : toTables())} onLeave={toTables} onTable={toTable} onChat={openChat} /> : null;
      case "new-table": {
        if (!seated) return null;
        const wizard = <NewTable client={seated.client} picked={screen.game} onMade={toTables} onTable={toTable} onBack={() => ((history.state as { i?: number } | null)?.i ? history.back() : toTables())} />;
        // docs/newdesign4 screens 83-85 at 1440: the wizard is a screen of its own beside the rail, not a pane beside the list
        return wizard;
      }
      case "lost-page": return <LostScan id={screen.id} onOpen={() => { location.assign("/"); }} />;
      case "spot-link": return <SpotLinkPage code={screen.code} onStreet={() => { location.assign("/"); }} onCheckIn={(code) => { location.assign(`/join#c=${encodeURIComponent(code)}`); }} />;
      case "spot": return seated ? <SpotFeed key={screen.id} client={seated.client} id={screen.id} drafts={spotDrafts} onBack={toFeed} onGone={() => setScreen({ at: "spot-gone" })}
        onLeft={() => { location.assign("/"); }} onManage={() => gate({ at: "spot-mine", id: screen.id })} /> : null;
      case "spot-mine": return seated ? <SpotMine client={seated.client} id={screen.id} onBack={() => { const id = screen.id; if (history.length > 1) history.back(); else gate({ at: "spot", id }); }} onGone={() => setScreen({ at: "spot-gone" })}
        onPoster={(code, name, closed) => gate({ at: "spot-poster", code, name, closed })} onClosed={() => { location.replace("/"); }} onPin={() => gate({ at: "spot-pin", id: screen.id })} onDoor={() => gate({ at: "spot-live", id: screen.id })} /> : null;
      case "spot-live": return seated ? <SpotLive client={seated.client} id={screen.id} onBack={() => { const id = screen.id; if (history.length > 1) history.back(); else gate({ at: "spot-mine", id }); }}
        onGone={() => setScreen({ at: "spot-gone" })} /> : null;
      case "spot-pin": return seated ? <SpotPin key={screen.id} client={seated.client} id={screen.id} onBack={() => { const id = screen.id; if (history.length > 1) history.back(); else gate({ at: "spot-mine", id }); }}
        onGone={() => setScreen({ at: "spot-gone" })} onPinned={() => { const id = screen.id; if (history.length > 1) history.back(); else gate({ at: "spot-mine", id }); }} /> : null;
      case "spot-gone": return <SpotGone onBack={() => { location.assign("/"); }} onStreet={() => { location.assign("/"); }} />;
      case "flyer": return seated ? <LostPrint id={screen.id} text={screen.text} seenBy={() => seated.client.seenMarks(screen.id).then((a) => (a.status === 200 ? seenMarksOf(a.body).marks.length : null))} onBack={chatBack} /> : null;
      case "spot-new": return seated ? <SpotNew onBack={chatBack} create={async (body) => {
        const made = await seated.client.createSpot(body);
        const offered = offerKey(made, ADS_ON);   // a link or a phone in the spot's name: SpotNew says the words and offers the cabinet
        if (offered) throw new OfferRefused(offered);
        if (made.status !== 200 || !made.body?.paper_code) throw new Error(`spot not made: ${made.status}`);
        const to = { at: "spot-poster" as const, code: made.body.paper_code, name: made.body.name, closed: made.body.closed === true };
        history.replaceState({ code: to.code, name: to.name, closed: to.closed }, "", pathOf(to)); setScreen(to);
      }} /> : null;
      case "spot-poster": return seated ? <SpotPoster client={seated.client} code={screen.code} name={screen.name} closed={screen.closed} onBack={chatBack} /> : null;
      case "chat": return seated && chatKeys ? <Chat key={screen.row.id} client={seated.client} keys={chatKeys} row={screen.row} draft={screen.draft} held={heldLines} onBack={chatBack} onTable={toTable} /> : null;
      // 134 «Forgot it? Use your paper code»: the restore by the paper code over Me; its back comes back here
      // /move, the old address of the move, is Me's own page of it, with the list of pages at its side (Me writes /me/move)
      case "departure":
      case "me": return seated ? <Me client={seated.client} open={screen.at === "departure" ? "move" : undefined} onTab={tab} onClosed={closed} onMoved={gone} onPaper={() => gate({ at: "restore" })}
        onAway={(until) => { history.replaceState({ gate: "away", i: 0, until }, "", pathOf({ at: "away", until })); setScreen({ at: "away", until }); }} /> : null;
      // The talks (w3): a match and a talk open over the inbox — a talk's row is the chat's when the node gave it whole.
      case "inbox": return seated ? (
        <Inbox client={seated.client} onTab={tab} onLikes={toLikes} onOpenMatch={toMatch} onOpenChat={wide ? (row) => { setBesideMatch(null); setBeside(row); } : openChat}
          selectedId={wide ? besideMatch?.id ?? beside?.id : undefined} opened={wide && !!(beside || besideMatch)}
          beside={!wide ? undefined : <>
            {chatKeys && talks.map((r) => <Chat key={r.id} client={seated.client} keys={chatKeys} row={r} held={heldLines} hidden={!!besideMatch || r.id !== beside?.id} onBack={() => closeBeside(r.id)} frame="pane" />)}
            {besideMatch && chatKeys && <Match key={besideMatch.id} client={seated.client} keys={chatKeys} row={besideMatch} frame="pane"
              onAgreed={() => { setBesideMatch(null); afterAgreed(); tab("chats"); }} onWaiting={setBesideMatch} onBack={() => setBesideMatch(null)} onTalks={() => setBesideMatch(null)} />}
          </>} />
      ) : null;
      // What I am in on, over the inbox (i: 1): its back is the history's Back onto /inbox; a reload on it, the inbox.
      // A match over the inbox (i: 1, its row in the entry); "Let's talk" agreed by both goes to the talks (the talk's own screen is the chat wave's), a lone yes is the wait in place.
      case "match": return seated && chatKeys ? <Match client={seated.client} keys={chatKeys} row={screen.row} onAgreed={() => { afterAgreed(); tab("chats"); }}
        // my yes into the entry itself: Forward back onto /match finds the wait, not "Let's talk" again
        onWaiting={(row) => { history.replaceState({ ...(history.state as object | null), row }, ""); setScreen({ at: "match", row }); }} onBack={() => (history.state as { i?: number } | null)?.i ? history.back() : tab("chats")} onTalks={() => tab("chats")} /> : null;
      case "likes": return seated ? <Likes client={seated.client} onBack={() => (history.state as { i?: number } | null)?.i ? history.back() : tab("chats")} /> : null;
      case "offer": return <Offer code={screen.code} client={seated?.client} onBack={leaveOffer} />;
      // Back from the first place is a choice too: the feed, which says no place is chosen
      // «How it works» once after a registration; its «Skip» and its fourth card lead to its place step (wizard-5)
      case "intro": return seated ? <Intro onPlaced={toFeed} onQr={() => tab("me")} /> : null;
      case "place": return seated ? <Place start={screen.start} onChosen={toFeed} onBack={toFeed} onQr={() => tab("me")} /> : null;
      case "away": return seated ? <Away client={seated.client} until={screen.until} onBack={toFeed} /> : null;
    }
  };
  // the tables' right pane holds what opens from the list; with nothing open, it says so (desktop-1920 tables.svg). Each in its two looks:
  // `inside` the side panel of a screen in the new frame, `old` fixed beside one that is not in it yet (shell/pane.tsx)
  const talksBeside = (inside: boolean) => <TalksPane client={seated!.client} inside={inside} actions={{ onOpenMatch: toMatch, onOpenChat: openChat, onLikes: toLikes }} />;
  const pane: Beside | null = !(wide && seated && !loadingShown && PANE_BESIDE.has(screen.at)) ? null
    : screen.at === "tables" ? { label: say("app.pane.nothing"), inside: <EmptyPane inside icon="tables" hint="app.pane.tables_hint" />, old: <EmptyPane hint="app.pane.tables_hint" /> }
    : { label: label("app.talks.title"), inside: talksBeside(true), old: talksBeside(false) };
  return <TabsContext.Provider value={tab}><LayerStack base={<PaneShell beside={pane}>{view()}</PaneShell>} />{seated && SECTIONS.has(screen.at) && <SpotUnsent drafts={spotDrafts} onOpen={(id) => gate({ at: "spot", id })} />}{notifAsk && seated && <NotifAsk onClose={() => setNotifAsk(false)} />}{fresh.version && <Update version={fresh.version} onLater={fresh.later} />}</TabsContext.Provider>;
}

// newdesign4 30 place-qr: a place QR opened asks over the feed — a sheet of the redesign (rw/sheet.tsx): the QR's
// place by its nearest city, «See phrases from around…», «Not now» and «Switch». The archive's line «where, how far from your place»
// waits for the current place here (BRIEF_REWORK: screen 30).
function QrAsk({ at, onLater, onPut }: { at: { lat: number; lon: number; s: number }; onLater: () => void; onPut: (p: { lat: number; lon: number; name: string; cc: string; source: "point" }) => void }) {
  const [near, setNear] = useState<{ name: string; cc: string } | null>(null);
  const where = qrWhere(at, storedPlace(), say);
  useEffect(() => { let live = true; void nameOf(at.lat, at.lon).then((n) => { if (live) setNear(n); }).catch(() => {}); return () => { live = false; }; }, [at]);
  return (
    <Sheet title={near?.name ?? "…"} onClose={onLater} closeTestid="place-qr-close" testid="place-qr-ask">
      {where.hasWhere && <p className="rw-sub">{where.where}</p>}
      <p>{say("app.qr.see")}<br />{say("app.qr.back")}</p>
      <Foot>
        <Button kind="soft" onClick={onLater} data-testid="place-qr-later">{say("app.qr.later")}</Button>
        <Button disabled={!near} onClick={() => { if (near) onPut({ lat: at.lat, lon: at.lon, ...near, source: "point" }); }} data-testid="place-qr-yes">{say("app.qr.switch")}</Button>
      </Foot>
    </Sheet>
  );
}
