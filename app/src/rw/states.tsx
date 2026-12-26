// Nothing here, on its way, did not come: the three states a screen with data has besides the data.
import type { ReactNode } from "react";
import { say } from "../i18n";
import { Orb, Tiles } from "./blocks";
import { Button } from "./buttons";
import { Ico } from "./icons";

type Words = { icon?: string; title: ReactNode; text?: ReactNode; children?: ReactNode; testid?: string };

/** Nothing here yet: why, and what to do (children: a <Button>). */
export function Empty({ icon = "empty", title, text, children, testid }: Words) {
  return (
    <div className="rw-state rw-rise" data-testid={testid}>
      <Orb icon={icon} />
      <h2 className="rw-h1">{title}</h2>
      {text !== undefined && <p className="rw-lead">{text}</p>}
      {children}
    </div>
  );
}

/** Did not come: said aloud at once, with «Ещё раз». `wait`: the second try is on its way. children stand under the button. */
export function Failed({ icon = "wifi-off", title, text, onAgain, again, wait, children, testid = "failed", againTestid = "retry" }: Words & { onAgain?: () => void; again?: string; wait?: boolean; againTestid?: string }) {
  return (
    <div className="rw-state rw-rise" role="alert" data-testid={testid}>
      <Orb icon={icon} />
      <h2 className="rw-h1">{title}</h2>
      {text !== undefined && <p className="rw-lead">{text}</p>}
      {onAgain && <Button icon="refresh" wait={wait} onClick={onAgain} data-testid={againTestid}>{again ?? say("rw.common.again")}</Button>}
      {children}
    </div>
  );
}

/** The state card in the middle, the bare places of the tiles behind it. */
export function Over({ children }: { children: ReactNode }) {
  return <div className="rw-over"><Bones kind="tiles" still />{children}</div>;
}

const HEIGHTS = [9, 7.25, 10, 7, 10.75, 6.25, 11, 6.5, 8.5, 8.25, 9.25, 11, 6.5, 10.5, 7.25, 10, 7, 9, 7.5, 8.5, 6.5, 6, 7.5, 8.75];
/** The bare places of what is on its way, for the eye alone. tiles: the feed; rows: a list; lines: a text. `still`: without the light. */
export function Bones({ kind, count, still }: { kind: "tiles" | "rows" | "lines"; count?: number; still?: boolean }) {
  return (
    <div className="rw-bones" data-still={still ? "" : undefined} aria-hidden="true">
      {kind === "tiles" ? <Tiles>{HEIGHTS.slice(0, count).map((h, i) => <span key={i} className="rw-bone" style={{ height: `${h}rem` }} />)}</Tiles>
        : kind === "rows" ? Array.from({ length: count ?? 6 }, (_, i) => <span key={i} className="rw-row" data-card=""><span className="rw-stack rw-grow" data-gap="8"><Bone width={48 - (i % 3) * 8} /><Bone width={84 - (i % 4) * 9} /></span></span>)
        : Array.from({ length: count ?? 3 }, (_, i) => <Bone key={i} width={[92, 100, 64][i % 3]} />)}
    </div>
  );
}
/** One bare line inside a card or a row that already stands; `width` in % of the place. */
export function Bone({ width = 100 }: { width?: number }) {
  return <span className="rw-bone" data-line="" aria-hidden="true" style={{ width: `${width}%` }} />;
}

/** On its way: the words are said aloud, the bare places show the shape of what comes. */
export function Loading({ children, kind = "tiles", count, testid = "loading" }: { children: ReactNode; kind?: "tiles" | "rows" | "lines"; count?: number; testid?: string }) {
  return (
    <div className="rw-stack" aria-busy="true" data-testid={testid}>
      <p className="rw-line rw-h3" data-gap="8" role="status"><span className="rw-spin rw-ink"><Ico name="refresh" /></span>{children}</p>
      <Bones kind={kind} count={count} />
    </div>
  );
}
