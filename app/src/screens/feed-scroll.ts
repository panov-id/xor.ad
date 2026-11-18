// newdesign4 32/33: when the feed's place line stands in for its head row. Past the head (HEAD_PX) a move down shows it,
// any move up hides it; at the top it is always hidden. A move of less than a few pixels keeps what was.
export const HEAD_PX = 120;
const JITTER = 4;

export function scrolledDown(was: boolean, last: number, y: number): boolean {
  if (y < HEAD_PX) return false;
  if (y - last > JITTER) return true;
  if (last - y > JITTER) return false;
  return was;
}

/** Screen 33 `nearby-scroll-up`: past the head, a move up brings the veil back with the place line and the kind chips; a move down
 *  (or the top) takes it away; a move of a few pixels keeps what was. The mirror of scrolledDown: past the head exactly one of the two is on. */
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
