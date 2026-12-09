// Support calls (protocol §4.10; relay routes/support.ts): write to the people behind the node, read what they
// answered, mark an answer read. Kept apart from client.ts so the app's unit tests can load it (client.ts has a
// constructor parameter property, which `node --strip-types` refuses); Client.supportSend/List/Seen hand over.
// All three are signed. The nonce is 16 bytes, base64url, one per send.

import { base64url } from "./sign.ts";
import type { Answer } from "./client.ts";

// The one door the Client has (Client.request).
export interface Requester {
  request<T>(method: string, path: string, body?: unknown, signed?: boolean): Promise<Answer<T>>;
}

// 201 {public_no}. 429 is the day's limit (3 a day, 1 a day from a frozen session): error.code rate_limited,
// error.until (unix seconds), message names the address to write to, and Answer.retryAfter is Retry-After.
export type SupportSent = { public_no?: string; error?: { code?: string; message?: string; until?: number } };

// One row of GET /support, newest first. `answer` and `answered_at` are null until a person answers.
export interface SupportRequest {
  public_no: string;
  created_at: number;
  body: string;
  answer: string | null;
  answered_at: number | null;
  answer_seen: boolean;
  /** The statement an appeal is for (uuid); null for a plain request (T-051.6.1). */
  statement?: string | null;
}

function nonce(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(16)));
}

// POST /support. `statement`: the Article 17 statement the appeal is about (uuid), optional.
export function supportSend(c: Requester, a: { body: string; statement?: string }): Promise<Answer<SupportSent>> {
  return c.request<SupportSent>("POST", "/support", {
    body: a.body,
    ...(a.statement ? { statement: a.statement } : {}),
    nonce: nonce(),
  });
}

// GET /support — my requests with the answers.
export function supportList(c: Requester): Promise<Answer<SupportRequest[]>> {
  return c.request<SupportRequest[]>("GET", "/support");
}

// POST /support/:no/seen — 204 whatever the number (the node does not say whether it exists).
export function supportSeen(c: Requester, no: string): Promise<Answer<null>> {
  return c.request<null>("POST", `/support/${encodeURIComponent(no)}/seen`);
}
