// Chapayev (sheet w3_table-chapayev): the 8×8 on the bare panel, my pieces lime at my edge. A tap on a piece of mine takes it
// up, a tap on a cell along a row, a column or a diagonal aims at it (an arrow from the piece), the same cell again or the foot's «flick» tile
// flicks ({flick: {piece, dir, power}}); the node knows where the piece ends. Testids: chapayev, pc-<x:y>, aim.
import { useState } from "react";
import { FLICK_MAX, flickTo, physicsOf } from "../../../../depth/core/tables_physics.ts";
import { NdIcon } from "../../shell/NdIcon";
import { say } from "../../i18n";
import type { BoardProps } from "./boards";
import { InFoot } from "./foot-slot";
import { aimLine, chapayevCells, seatIndex } from "./chapayev-logic";
import { sidesOf } from "./table-logic";

export function ChapayevBoard({ state, seat, seats, onMove }: BoardProps) {
  const [piece, setPiece] = useState<string | null>(null);
  const [aim, setAim] = useState<string | null>(null);
  const p = physicsOf(state as Record<string, unknown> | null);
  if (!p) return null;
  const n = seatIndex(sidesOf(state, seats), seat);
  const word = (stand: string, cell: string) => say(({ mine: "web.table.cell_mine", theirs: "web.table.cell_theirs", free: "web.table.cell_free" } as Record<string, string>)[stand], { cell });
  const tap = (id: string, stand: string) => {
    if (!onMove) return;
    if (stand === "mine") { setPiece(id === piece ? null : id); setAim(null); return; }
    const flick = piece && flickTo(piece, id);
    if (!flick) return;
    if (aim !== id) return setAim(id);
    onMove({ flick });
    setPiece(null); setAim(null);
  };
  const line = piece && aim ? aimLine(piece, aim, n) : null;
  const flick = piece && aim ? flickTo(piece, aim) : null;
  const fire = () => { if (!flick || !onMove) return; onMove({ flick }); setPiece(null); setAim(null); };
  return (
    <>
    {onMove && (
      // chapayev-turn: the foot holds the power bar (the aim's distance of FLICK_MAX) and the «flick» tile
      <InFoot>
        <div className="k-tb-flick">
          <span className="k-tb-power" role="meter" aria-label={say("web.table.power")} aria-valuemin={0} aria-valuemax={FLICK_MAX} aria-valuenow={flick?.power ?? 0}
            data-testid="flick-power">
            {Array.from({ length: FLICK_MAX }, (_, i) => <span key={i} style={{ "--i": i } as React.CSSProperties} data-on={i < (flick?.power ?? 0) || undefined} />)}
          </span>
          <button type="button" className="k-cta" disabled={!flick} onClick={fire} data-testid="flick-go"><NdIcon name="chev" /><span>{say("web.table.flick")}</span></button>
        </div>
      </InFoot>
    )}
    <div className="tg-chapayev" role="group" aria-label={say("web.table.board")} data-testid="chapayev">
      {chapayevCells(p, seat, n).map((c) => (
        <button key={c.id} type="button" className="tg-pc" data-stand={c.stand} data-picked={c.id === piece || undefined} data-aim={c.id === aim || undefined}
          data-reach={(piece && c.stand !== "mine" && flickTo(piece, c.id) !== null) || undefined}
          disabled={!onMove || (c.stand !== "mine" && !(piece && flickTo(piece, c.id)))} onClick={() => tap(c.id, c.stand)} aria-label={word(c.stand, c.id)} data-testid={`pc-${c.id}`}>
          <span />
        </button>
      ))}
      {line && (
        <svg className="tg-aim" viewBox="0 0 8 8" aria-hidden="true" data-testid="aim">
          <defs><marker id="tb-aim-head" viewBox="0 0 4 4" refX="3" refY="2" markerWidth="4" markerHeight="4" orient="auto"><path d="M0.5 0.5 L3 2 L0.5 3.5" /></marker></defs>
          <line markerEnd="url(#tb-aim-head)" x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
        </svg>
      )}
    </div>
    </>
  );
}
