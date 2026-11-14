// SCREENS_spec 253 «Переход между шагами — свайпом тоже»: a horizontal drag past SWIPE_MIN steps; left = next, right = back
export const SWIPE_MIN = 48;
export function swipeStep(dx: number, dy: number, n: number, last: number): number {
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return n;
  return dx < 0 ? Math.min(last, n + 1) : Math.max(0, n - 1);
}
