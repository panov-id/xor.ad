// T-051.6: «Support» in Me — the pure part. A request is waiting until a person answers, `new` while the answer is unread, then answered;
// opening an unread answer is the one thing that calls supportSeen. `statement` comes from GET /support (uuid of the
// statement, null for a plain request — T-051.6.1): the «Appeal» mark is read from that field and never guessed from the text.
import type { SupportRequest } from "../../../../depth/core/support.ts";

export type SupportRow = SupportRequest & { statement?: string | null };
export type SupportState = "waiting" | "new" | "answered";

export const supportState = (r: SupportRow): SupportState => (r.answer === null ? "waiting" : r.answer_seen ? "answered" : "new");
export const needsSeen = (r: SupportRow): boolean => r.answer !== null && !r.answer_seen;
export const appealed = (r: SupportRow): boolean => typeof r.statement === "string" && r.statement.length > 0;
