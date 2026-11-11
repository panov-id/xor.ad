// The two codes of a spot (db/094; SCREENS_spec "Точки"; owner's brief
// 09.11.2026): the paper one a poster prints, and the live one the organiser's
// screen shows at the door, changing every minute so a screenshot dies fast.
//
//   paper   random letters and digits from an alphabet with no look-alikes
//           (no 0/O, 1/I/L), stored in spots.paper_code. Rotating writes a
//           new one; the old one then matches nothing.
//   live    `L-<spot id>-<window>-<mac>`: an HMAC-SHA256 over the spot id and
//           a time window, on a key derived (HKDF) from the node's
//           VAULT_SHARE_KEY — the same material lib/advertiser_sweeper.ts
//           derives its own key from, with a different salt and info. Nothing
//           is written: a code is checked by recomputing it. A code is good
//           for its own window and the one before it, so it lives between
//           WINDOW_SECONDS and twice that (45–90 s).
//
// A live code carries the spot id in the clear. That id opens nothing by
// itself: every organiser route is signed by the organiser, and a member
// route is a 404 to anybody not inside (routes/spots.ts).

import { config } from "../config.ts";

export const WINDOW_SECONDS = 45;
export const PAPER_CODE_LENGTH = 10;
const PAPER_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const PAPER_CODE = new RegExp(`^[${PAPER_ALPHABET}]{${PAPER_CODE_LENGTH}}$`);
const LIVE_CODE = /^L-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(\d{1,12})-([0-9a-f]{32})$/;

const KEY_SALT = new TextEncoder().encode("xor.ad/spot-live-code/v1");
const KEY_INFO = new TextEncoder().encode("spot live code, HMAC-SHA256");
let cached: CryptoKey | null = null;

export function newPaperCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(PAPER_CODE_LENGTH));
  return [...bytes].map((b) => PAPER_ALPHABET[b % PAPER_ALPHABET.length]).join("");
}

async function hmacKey(): Promise<CryptoKey | null> {
  if (cached) return cached;
  if (config.vaultShareKey.length === 0) return null;
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(config.vaultShareKey) as BufferSource, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: KEY_SALT as BufferSource, info: KEY_INFO as BufferSource }, material, 256);
  cached = await crypto.subtle.importKey("raw", bits, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return cached;
}

export const windowOf = (now = new Date()): number => Math.floor(now.getTime() / 1000 / WINDOW_SECONDS);

async function mac(spotId: string, window: number): Promise<string | null> {
  const key = await hmacKey();
  if (!key) return null;
  const bytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${spotId}\n${window}`) as BufferSource);
  return [...new Uint8Array(bytes)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function liveCode(spotId: string, now = new Date()): Promise<{ code: string; expires_at: number } | null> {
  const window = windowOf(now);
  const digest = await mac(spotId, window);
  if (digest === null) return null;
  return { code: `L-${spotId}-${window}-${digest}`, expires_at: (window + 1) * WINDOW_SECONDS };
}

export type ParsedCode = { kind: "paper"; code: string } | { kind: "live"; spotId: string } | { kind: "bad" };

export async function parseCode(raw: string, now = new Date()): Promise<ParsedCode> {
  const text = raw.trim();
  if (PAPER_CODE.test(text)) return { kind: "paper", code: text };
  const live = LIVE_CODE.exec(text);
  if (!live) return { kind: "bad" };
  const [, spotId, windowText, given] = live;
  const window = Number(windowText);
  const current = windowOf(now);
  if (window !== current && window !== current - 1) return { kind: "bad" };
  const expected = await mac(spotId, window);
  if (expected === null || !timingSafeEqual(expected, given)) return { kind: "bad" };
  return { kind: "live", spotId };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
