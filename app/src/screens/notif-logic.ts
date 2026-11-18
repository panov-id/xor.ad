// newdesign4 132/133 notifications: what the device keeps about them. The node has no push route and no per-identity settings
// (docs/newdesign4/BACKEND_GAPS 132, 133), so the four switches and the quiet hours live on this device only and nothing reads them
// yet; the browser's own question (Notification.requestPermission) is real.
export const NOTIF_KINDS = ["liked", "messages", "move", "offers"] as const;
export type NotifKind = (typeof NOTIF_KINDS)[number];
/** The three quiet-hour looks of screen 133: off, 22:00–8:00, 23:00–9:00 (the archive's). */
export const QUIET_HOURS = [null, "22:00–8:00", "23:00–9:00"] as const;
export interface NotifState { on: Record<NotifKind, boolean>; quiet: 0 | 1 | 2 }
/** The archive draws the first three switches on and «Offers» off, quiet hours on the middle one. */
export const NOTIF_DEFAULT: NotifState = { on: { liked: true, messages: true, move: true, offers: false }, quiet: 1 };

const KEY = "sosed.notif", ASKED = "sosed.notif.asked";
type Store = Pick<Storage, "getItem" | "setItem"> | null;

export function readNotif(store: Store): NotifState {
  try {
    const raw = JSON.parse(store?.getItem(KEY) ?? "null") as Partial<NotifState> | null;
    if (!raw || typeof raw !== "object") return NOTIF_DEFAULT;
    const on = { ...NOTIF_DEFAULT.on };
    for (const k of NOTIF_KINDS) if (typeof raw.on?.[k] === "boolean") on[k] = raw.on[k];
    return { on, quiet: raw.quiet === 0 || raw.quiet === 1 || raw.quiet === 2 ? raw.quiet : NOTIF_DEFAULT.quiet };
  } catch { return NOTIF_DEFAULT; }
}
export function writeNotif(store: Store, s: NotifState): void { try { store?.setItem(KEY, JSON.stringify(s)); } catch { /* a full or closed store keeps nothing */ } }

/** The ask (132) comes once, after the first talk both agreed to (SCREENS_spec: not at the entrance), and only while the browser has not decided. */
export const notifDue = (permission: string | null, store: Store): boolean => {
  if (permission !== "default" || !store) return false;   // with nowhere to remember the ask it would come every time
  try { return store?.getItem(ASKED) == null; } catch { return false; }
};
export function markAsked(store: Store): void { try { store?.setItem(ASKED, "1"); } catch { /* as above */ } }
/** The browser's permission, or null where there are no notifications at all. */
export const permissionNow = (): string | null => (typeof Notification === "undefined" ? null : Notification.permission);
