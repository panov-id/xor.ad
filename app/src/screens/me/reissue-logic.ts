// The pure part of the new paper code (w4_reissue-1, w4_reissue-2; web screens/Reissue.tsx): when "Next" and "Done" are
// open, what the first step says about a code that is not sixteen characters, and whether the two typed-back groups
// are the new code's. No React, no node, no crypto — tested in reissue.test.ts. The path, not @sdk: node:test has no aliases.
import { cleanGroup, CODE_GROUP } from "../../../../depth/core/register.ts";
import { CODE_LENGTH } from "./restore-logic.ts";

export { codeChars, refusalLine } from "./restore-logic.ts";

/** The two groups the third step asks for back: two different places of the four, in a random order (kypros-phone.html 137 asks
 * «group 3 and group 1»), so a person who copied only some groups is not let through by a fixed pair. `rand` is for the tests. */
export function pickPlaces(rand: () => number = Math.random): [number, number] {
  const a = 1 + Math.floor(rand() * 4);
  const b = 1 + ((a - 1 + 1 + Math.floor(rand() * 3)) % 4);
  return [a, b];
}

/** "Next" is open when all sixteen characters of the current code are in and nothing is being sent. */
export const nextReady = (code: string, busy: boolean): boolean => !busy && code.length === CODE_LENGTH;

/** What the first step says before it asks the device: a code that is not sixteen characters is not a paper code (a key), or null. */
export const notACode = (code: string): string | null => (code.length === CODE_LENGTH ? null : "restore.bad");

/** "Done" is open when both groups are typed whole (four characters each) and nothing is being sent. */
export const doneReady = (typed: readonly string[], busy: boolean): boolean =>
  !busy && cleanGroup(typed[0] ?? "").length === CODE_GROUP && cleanGroup(typed[1] ?? "").length === CODE_GROUP;

/** The typed groups against the new code's groups at `places` (1-based); false means "check what you wrote down" (web.reissue.mismatch). */
export const groupsAgree = (groups: readonly string[], typed: readonly string[], places: readonly number[]): boolean =>
  places.length === 2 && places.every((n, i) => groups[n - 1] !== undefined && cleanGroup(typed[i] ?? "") === groups[n - 1]);

/** The sixteen characters as the core wants them: four groups of four, the space the paper has. */
export const asPaperText = (code: string): string => code.replace(/(.{4})(?=.)/g, "$1 ");
