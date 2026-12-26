// What stands at the right of 1440 beside a screen (the talks, «nothing open») while some screens are in the new frame (rw/screen.tsx) and some
// are not. App.tsx names it once; a new screen takes it into its own side panel, over an old one it is drawn as before, fixed at the right
// (tokens/wide.css). So a screen moves to the new frame without a change in App.tsx, and there is one panel, never two.
import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";

export type Beside = { label: string; inside: ReactNode; old: ReactNode };
type Shell = { beside: Beside | null; take: () => () => void };
const Ctx = createContext<Shell | null>(null);

export function PaneShell({ beside, children }: { beside: Beside | null; children: ReactNode }) {
  const [taken, setTaken] = useState(0);
  // the first drawing waits to hear from the screen, else the old panel would read the talks once for nothing
  const [heard, setHeard] = useState(false);
  const take = useCallback(() => { setTaken((n) => n + 1); return () => setTaken((n) => n - 1); }, []);
  useLayoutEffect(() => setHeard(true), []);
  const shell = useMemo(() => ({ beside, take }), [beside, take]);
  return <Ctx.Provider value={shell}>{children}{heard && taken === 0 && beside?.old}</Ctx.Provider>;
}

/** The shell's panel for a screen in the new frame; asking for it takes it. `covered`: another screen lies over this one, it takes nothing. */
export function useBeside(covered: boolean): Beside | null {
  const shell = useContext(Ctx), take = shell?.take;
  useLayoutEffect(() => (covered ? undefined : take?.()), [covered, take]);
  return covered ? null : shell?.beside ?? null;
}

/** A screen kept under another one (the feed under the composer at 1440): it stays mounted, hidden, and draws no menu and no panel. */
export const Covered = createContext(false);
