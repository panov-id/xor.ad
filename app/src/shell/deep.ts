import { here } from "../base.ts";
import { useEffect, useState } from "react";
import { tailOf, deepPath, goDeep } from "./deep-path.ts";
export { tailOf, deepPath, goDeep };

/** The place in depth as React state: read from the address, written by goDeep, re-read on Back and Forward. */
export function useDeep<T extends string>(base: string, known: readonly T[], first: T | null = null): [T | null, (to: T | null, up?: boolean) => void] {
  const [at, setAt] = useState<T | null>(() => first ?? tailOf(here(), base, known));
  useEffect(() => {
    // a place handed in (an App caller's `open`) takes the address too, so a reload keeps it
    if (first && tailOf(here(), base, known) !== first) history.replaceState(history.state, "", deepPath(base, first));
    const onPop = () => setAt(tailOf(here(), base, known));
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (to: T | null, up = false) => { goDeep(base, to, up); setAt(to); };
  return [at, go];
}
