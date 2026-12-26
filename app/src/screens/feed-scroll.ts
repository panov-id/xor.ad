// The feed's scroll and its second try, apart from React for the unit tests.
/** The first screenful: above it the kinds are not shown. */
export const HEAD_PX = 120;
const JITTER = 4;

/** Screen 33 `nearby-scroll-up`, on a phone: past the first screenful, a move up brings the chips of the kinds over the list; a move down
 *  (or the top) takes them away; a move of a few pixels keeps what was. */
export function scrolledUp(was: boolean, last: number, y: number): boolean {
  if (y < HEAD_PX) return false;
  if (last - y > JITTER) return true;
  if (y - last > JITTER) return false;
  return was;
}

/** Screen 42 «We'll also try again by ourselves» (owner 12.11.2026 «Как в архиве»): a failed feed is asked again on its own,
 *  5 s, 10 s, 20 s, 40 s, then every 60 s; the device coming back online asks at once (Feed.tsx). */
export function retryDelay(tries: number): number {
  return Math.min(60_000, 5_000 * 2 ** Math.max(0, tries));
}
