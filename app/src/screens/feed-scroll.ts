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
