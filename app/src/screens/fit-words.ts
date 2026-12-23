// The feed's phrases fitted to their tiles (fit-words-logic.ts).
import { useEffect } from "react";
import { fitWords } from "./fit-words-logic";

/** Every phrase under `root`, again when the root's width, its cards or the fonts change. */
export function useFitWords(root: HTMLElement | null): void {
  useEffect(() => {
    if (!root) return;
    const fit = () => root.querySelectorAll<HTMLElement>('[data-testid="card-open"]')
      .forEach((el) => fitWords(el, (e) => parseFloat(getComputedStyle(e).fontSize)));
    const sized = new ResizeObserver(fit);
    const changed = new MutationObserver(fit);   // not attributes: fit's own marks would call it again
    sized.observe(root);
    changed.observe(root, { childList: true, subtree: true, characterData: true });
    document.fonts.addEventListener("loadingdone", fit);
    fit();
    return () => { sized.disconnect(); changed.disconnect(); document.fonts.removeEventListener("loadingdone", fit); };
  }, [root]);
}
