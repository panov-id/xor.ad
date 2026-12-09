// The statement an appeal is tied to (T-051; owner decision 07.12, variant C: an appeal is a support
// request tied to a statement of reasons). Absent or null — a plain request; a uuid — an appeal;
// anything else is a refusal, so a typo never reaches the database as a 503.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function statementOf(raw: unknown): { ok: true; id: string | null } | { ok: false } {
  if (raw === undefined || raw === null) return { ok: true, id: null };
  if (typeof raw !== "string" || !UUID.test(raw)) return { ok: false };
  return { ok: true, id: raw.toLowerCase() };
}
