// The «?» tour (HELP_tours.md; newdesign4 screen 55: a ring round the target under a dimmed screen, a card with «n of m», dots,
// title, text, Skip and Next). The ring and the card are the redesign's (tokens/rw.css rw-tour), placed as the archive's own
// script places them (tour-place.ts). Reusable: a list of steps naming a target by data-testid.
// Focusable: the card takes focus, Tab stays inside it, Escape closes, focus goes back to what opened it.
// Reduced motion: the card's pop is an rw- class, which the block at the end of tokens/rw.css stops.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { say } from "../i18n";
import { Steps } from "../rw/blocks";
import { Button } from "../rw/buttons";
import { nextStep, type TourStep } from "./tour-logic";
import { tourPlace } from "./tour-place";

interface Box { top: number; left: number; width: number; height: number }

// "a|b": the first target that is on screen (help-game 86: the phone rings the talk button, a wide screen the talk pane)
function boxOf(testid: string): Box | null {
  for (const id of testid.split("|")) {
    const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width !== 0 || r.height !== 0) return { top: r.top, left: r.left, width: r.width, height: r.height };
  }
  return null;
}

export function Tour({ steps, onClose }: { steps: ReadonlyArray<TourStep>; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = steps[at];
  const last = nextStep(at, steps.length) === null;

  useLayoutEffect(() => {
    const measure = () => setBox(boxOf(step.target));
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [step.target]);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    card.current?.focus();
    return () => back?.focus?.();
  }, []);

  // the card has key={at}: a new step is a new element, and focus left on body would lose Escape and the Tab trap
  useEffect(() => { card.current?.focus(); }, [at]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab") return;
    const items = Array.from(card.current?.querySelectorAll<HTMLElement>("button") ?? []);
    if (items.length === 0) return;
    const first = items[0], end = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  };

  // where the archive's script puts the ring and the card; the card's own height once drawn, 190 before
  const view = { width: innerWidth, height: innerHeight };
  const place = box && tourPlace(view, box, card.current?.offsetHeight ?? 190, !!step.round);
  const width = Math.min(340, view.width - 32);
  const cardAt: React.CSSProperties = place ? place.card : { left: (view.width - width) / 2, top: Math.max(16, view.height / 2 - 90), width };
  const next = () => { const n = nextStep(at, steps.length); if (n === null) onClose(); else setAt(n); };

  return createPortal(
    <div data-testid="tour" style={{ position: "fixed", inset: 0, zIndex: 60 }}>
      <div className="rw-tour-ring" aria-hidden="true" data-round={place?.ring.round ? "" : undefined} style={place
        ? { left: place.ring.left, top: place.ring.top, width: place.ring.width, height: place.ring.height }
        : { left: "50%", top: "50%", width: 0, height: 0 }} />
      <div ref={card} className="rw-tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} style={cardAt} onKeyDown={onKey} key={at} data-testid="tour-card" data-step={at}>
        <div className="rw-tour-in">
          <div className="rw-line"><span className="rw-sub rw-grow" data-testid="tour-count">{say("app.tour.step", { n: at + 1, m: steps.length })}</span><Steps now={at + 1} of={steps.length} /></div>
          <h2 id="tour-title" className="rw-h2" data-testid="tour-title">{step.title}</h2>
          {step.text && <p className="rw-sub" data-testid="tour-text">{step.text}</p>}
          <div className="rw-line">
            <button type="button" className="rw-link" onClick={onClose} data-testid="tour-skip">{say("app.tour.skip")}</button>
            <Button fit className="rw-end" onClick={next} data-testid="tour-next">{say(last ? "app.tour.close" : "app.tour.next")}</Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
