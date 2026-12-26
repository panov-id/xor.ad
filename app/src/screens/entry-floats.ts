// The twelve icons drifting on the name card of the entry (docs/design/canvas/redesign/src/entry.html, .fl): the shape (rw/icons.tsx), the
// accent, the tilt in degrees, and the place in % of the card: `at` on the whole card, `side` beside the form of a tablet, `door` round
// the PIN of a phone. The parts' own card (rw/blocks.tsx Hello) has the older set, splash-art.gen.ts.
type At = readonly [x: number, y: number];
export const ENTRY_FLOATS: readonly { icon: string; acc: boolean; r: number; at: At; side: At; door: At }[] = [
  { icon: "phrase", acc: true, r: -12, at: [14, 10], side: [14, 10], door: [14, 10] },
  { icon: "g-durak", acc: false, r: 6, at: [36, 12], side: [27, 16], door: [32, 9] },
  { icon: "hand", acc: true, r: 9, at: [62, 9], side: [73, 13], door: [62, 9] },
  { icon: "bike", acc: false, r: -4, at: [86, 14], side: [86, 14], door: [89, 22] },
  { icon: "g-tavli", acc: false, r: -10, at: [13, 30], side: [22, 40], door: [13, 30] },
  { icon: "coffee", acc: true, r: 3, at: [86, 32], side: [78, 42], door: [88, 37] },
  { icon: "talks", acc: false, r: -8, at: [12, 54], side: [9, 56], door: [11, 50] },
  { icon: "sun", acc: false, r: 5, at: [88, 55], side: [91, 57], door: [90, 52] },
  { icon: "g-chess", acc: true, r: -6, at: [17, 72], side: [14, 84], door: [12, 76] },
  { icon: "cat", acc: false, r: 4, at: [36, 74], side: [28, 74], door: [27, 81] },
  { icon: "ball", acc: false, r: 11, at: [64, 73], side: [72, 76], door: [73, 81] },
  { icon: "place", acc: true, r: 7, at: [86, 72], side: [86, 85], door: [89, 76] },
];
