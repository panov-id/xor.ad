// The «?» tour (HELP_tours.md; newdesign4 screen 55: a ring round the target under a dimmed screen, a card with «n of m», dots,
// title, text, Skip and Next). The ring and the card are the archive's (nd4/screens/tour.gen.tsx), placed as the archive's own
// script places them (tour-place.ts). Reusable: a list of steps naming a target by data-testid.
// Focusable: the card takes focus, Tab stays inside it, Escape closes, focus goes back to what opened it.
// Reduced motion: the card's pop is in screens.css under no-preference only.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { say } from "../i18n";
import { TOUR_CARD, TOUR_RING, TourBody, TourDots } from "../nd4/screens/tour.gen";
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
    const items = Array.from(card.current?.querySelectorAll<HTMLElement>('[role="button"]') ?? []);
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
      <div className="tring" aria-hidden="true" style={{ ...TOUR_RING, ...(place
        ? { left: place.ring.left, top: place.ring.top, width: place.ring.width, height: place.ring.height, ...(place.ring.round ? { borderRadius: "50%" } : {}) }
        : { left: "50%", top: "50%", width: 0, height: 0 }) }} />
      <div ref={card} className="tcard wpop" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} style={{ ...TOUR_CARD, ...cardAt }} onKeyDown={onKey} key={at} data-testid="tour-card" data-step={at}>
        <TourBody count={say("app.tour.step", { n: at + 1, m: steps.length })} dots={<TourDots n={at} of={steps.length} />} title={step.title} text={step.text}
          skipText={say("app.tour.skip")} onSkip={onClose} nextText={say(last ? "app.tour.close" : "app.tour.next")} onNext={next} />
      </div>
    </div>,
    document.body,
  );
}
