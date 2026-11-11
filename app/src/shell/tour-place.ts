// The help tour's ring and card (newdesign4 55, HELP_tours.md): where they stand, as the archive's own script puts them
// (screens/kypros-*.html, the [data-tour] script): the ring six pixels round the target; a small round target gets a round ring;
// the card at most 340 wide, centred on the ring, below it if it fits, else above, else to its left, else at the top.
export type Box = { left: number; top: number; width: number; height: number };
export type TourPlace = { ring: Box & { round: boolean }; card: { left: number; top: number; width: number } };

export function tourPlace(view: { width: number; height: number }, r: Box, cardHeight: number, round: boolean): TourPlace {
  const x = r.left - 6, y = r.top - 6;
  const ring = { left: x, top: y, width: r.width + 12, height: r.height + 12, round: round && r.width < 120 };
  const w = Math.min(340, view.width - 32);
  let left = Math.max(16, Math.min(view.width - w - 16, x + (r.width + 12) / 2 - w / 2));
  const below = y + r.height + 12 + 16;
  let top: number;
  if (below + cardHeight < view.height - 16) top = below;
  else if (y - 16 - cardHeight > 16) top = y - 16 - cardHeight;
  else if (x - w - 16 > 16) { left = x - w - 16; top = Math.max(16, y + (r.height + 12) / 2 - cardHeight / 2); }
  else top = 16;
  return { ring, card: { left, top, width: w } };
}
