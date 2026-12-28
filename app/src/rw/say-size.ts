/** The size of a phrase in a tile: by its length (the feed's steps: up to 40 signs, up to 100, longer) and by its longest word, so that a word of a
 *  narrow tile (390: 141 for the words) stands on one line. A word longer than the smallest size holds is hyphenated (tokens/rw.css .rw-say[lang]). */
export function saySize(text: string): "l" | "m" | "s" {
  const n = [...text].length, word = Math.max(0, ...text.split(/[\s—–-]+/u).map((w) => [...w].length));
  return n <= 40 && word <= 10 ? "l" : n <= 100 && word <= 12 ? "m" : "s";
}
