// The sheet from below on a phone, a window in the middle from 820.
import { type KeyboardEvent, type ReactNode, useContext, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { label } from "../i18n";
import { SheetTitle } from "../shell/layers";
import { Round } from "./buttons";

type Inside = { title: ReactNode; onClose?: () => void; closeTestid?: string; children: ReactNode };

/** The inside alone, for a sheet the shell opens itself (useLayers().open): the shell's sheet takes the new look by it (tokens/rw.css .layer-sheet). */
export function SheetIn({ title, onClose, closeTestid = "sheet-close", titleId, children }: Inside & { titleId?: string }) {
  const shell = useContext(SheetTitle);
  return (
    <div className="rw-sheet-in">
      <div className="rw-top">
        <h2 id={titleId ?? shell} className="rw-h2 rw-grow">{title}</h2>
        {onClose && <Round icon="close" label={label("common.close")} onClick={onClose} data-testid={closeTestid} />}
      </div>
      {children}
    </div>
  );
}

const REACH = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** A sheet the screen holds itself: shown while it is mounted. Escape and a tap on the dim close it; the focus goes in, stays in, and comes back. */
export function Sheet({ size, testid, onClose, ...inside }: Inside & { onClose: () => void; size?: "l"; testid?: string }) {
  const box = useRef<HTMLDivElement>(null), titleId = useId();
  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus({ preventScroll: true });
    return () => { if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  // the pressed button may go with its step («Fades after» in the talk's menu): the focus then falls out and Escape finds nobody, so it is put back
  useEffect(() => { if (document.activeElement === document.body) box.current?.focus({ preventScroll: true }); });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab" || !box.current) return;
    const all = [...box.current.querySelectorAll<HTMLElement>(REACH)].filter((el) => el.checkVisibility());
    const first = all[0], last = all[all.length - 1], at = document.activeElement;
    if (!first) e.preventDefault();
    else if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  };
  return createPortal(
    <div className="rw-dim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={onKey}>
      <div ref={box} className="rw-sheet" data-size={size} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-testid={testid}>
        <SheetIn {...inside} onClose={onClose} titleId={titleId} />
      </div>
    </div>, document.body);
}

/** A short word over the screen («Скопировано»); the screen takes it away itself. */
export function Toast({ children, testid }: { children: ReactNode; testid?: string }) {
  return createPortal(<div className="rw-toast" role="status" data-testid={testid}>{children}</div>, document.body);
}
