// T-082.7.9: a word longer than its tile's column («присоединиться» in 121) gets a smaller type, not a cut. hyphens: auto
// cannot do it: it needs `lang` to name the words' language, and a phrase's lang is its author's interface language
// (relay/node/src/routes/feed.ts), so a Russian phrase of an English interface has no hyphens. The text itself stays as it is.
export const FIT_MIN = 11;   // the type is not made smaller: past this the word breaks (kit.css [data-broken])

type Words = { scrollWidth: number; clientWidth: number; style: { setProperty(name: string, value: string): void }; dataset: { [name: string]: string | undefined } };

export function fitWords<T extends Words>(el: T, sizeOf: (el: T) => number): void {
  delete el.dataset.fit;
  delete el.dataset.broken;
  if (el.scrollWidth <= el.clientWidth) return;
  let size = Math.floor(sizeOf(el));   // the tile's own size: read with data-fit off
  el.dataset.fit = "";
  do el.style.setProperty("--fit", `${--size}px`);
  while (el.scrollWidth > el.clientWidth && size > FIT_MIN);
  if (el.scrollWidth > el.clientWidth) el.dataset.broken = "";
}
