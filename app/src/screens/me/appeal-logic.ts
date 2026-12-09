// newdesign4 146: the reason's field (the archive's «64 / 500»): at most 500 characters.
export const APPEAL_MAX = 500;
export const appealText = (v: string): string => v.slice(0, APPEAL_MAX);
export const appealCount = (v: string): string => `${[...v].length} / ${APPEAL_MAX}`;

// T-051.5 (owner 07.12, C): the appeal is a request to support tied to the statement. A blank reason is not sent;
// the node's answer (POST /support) is one of four words: 201 sent, 429 the day's limit (3 a day), 404 the statement is not this
// person's or is gone, anything else a plain failure. The words are app.appeal.<outcome> (no deadline, no «other moderator»).
export type AppealOutcome = "sent" | "limit" | "gone" | "failed";
export const appealReady = (v: string): boolean => v.trim().length > 0;
export const appealOutcome = (a: { status: number; body?: unknown }): AppealOutcome =>
  a.status === 201 ? "sent" : a.status === 429 ? "limit" : a.status === 404 ? "gone" : "failed";
