// The pieces the two sides of a move share (Departure.tsx, Arrival.tsx): the pace of the asking, the pair of devices and what each does now,
// the signs one reads and compares. The rules are the core's (depth/core/move_flow.ts). T-090.11, the sheet:
// docs/design/canvas/redesign/src/move.html; the look is rw-move.css.
import { useEffect, useRef } from "react";
import { oneAtATime } from "@sdk/move_flow.ts";
import { Ico, nth } from "../rw";

/** How often the state is asked, as the web asks it (web/src/api/transfer.ts MOVE_POLL_MS). */
export const MOVE_POLL_MS = 2_000;

/** Every `ms` while `on`, one ask at a time (move_flow.ts oneAtATime). */
export function useEvery(ms: number, tick: () => Promise<unknown> | undefined, on: boolean): void {
  const latest = useRef(tick);
  latest.current = tick;
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(oneAtATime(() => latest.current()), ms);
    return () => clearInterval(timer);
  }, [ms, on]);
}

type Side = { name: string; text: string; testid?: string };
/** From the left device to the right one; `here`: the one in the hand, on the accent. `flat`: two lines and no picture on a phone. `done`: moved. */
export function Devices({ left, right, here, flat, done }: { left: Side; right: Side; here: "left" | "right"; flat?: boolean; done?: boolean }) {
  const side = (s: Side, own: boolean) => (
    <div className="rw-move-side" data-here={own ? "" : undefined} data-testid={s.testid}><Ico name="device" size={28} /><b>{s.name}</b><small>{s.text}</small></div>
  );
  return (
    <div className="rw-move-pair rw-rise" data-flat={flat ? "" : undefined}>
      {side(left, here === "left")}
      <span className="rw-move-way" aria-hidden="true">{done ? <Ico name="chev" size={20} /> : <><i /><i /><i /></>}</span>
      {side(right, here === "right")}
    </div>
  );
}

/** Signs shown, not typed, a card each: the code in three rows of three, or (`four`) the four one compares. Read aloud as one line, `label`. */
export function Signs({ chars, four, label, testid, signTestid }: { chars: readonly string[]; four?: boolean; label: string; testid: string; signTestid?: string }) {
  return (
    <div className="rw-move-signs" data-four={four ? "" : undefined} role="group" aria-label={label} data-testid={testid}>
      {chars.map((c, i) => <b key={i} className="rw-move-sign rw-rise" style={nth(four ? i : Math.floor(i / 3))} data-testid={signTestid}>{c}</b>)}
    </div>
  );
}
