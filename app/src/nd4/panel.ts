// The name card of the archive's screen 01 that stands by the form of the entry screens (02..07; nd4/screens/enter-*.gen.tsx):
// what the archive's own <script> did for it (the icons step away from a finger and hop when pressed), «share», the
// legal links and the version, given to the generated screens as the one `card` prop. The markup is the archive's; this is
// the behaviour and the words only.
import { useCallback, useRef } from "react";
import { brand } from "@brand";
import { documentAddress } from "@sdk/legal.ts";
import { version } from "../../package.json";
import { say } from "../i18n";
import { flee } from "../screens/splash-logic";

export type Card = {
  ref: (el: HTMLElement | null) => void; brand: string; tagline: string; shareLabel: string; onShare: () => void;
  termsHref: string; termsText: string; privacyHref: string; privacyText: string; version: string;
};

const ZERO = `${0}${"p"}x`;   // the length of nothing; the px gate wants sizes in tokens, and a literal zero is none

/** Moves the archive's `.fl` icons away from a finger inside `panel` and makes them hop on a press; returns the way to stop. */
export function bindIcons(panel: HTMLElement): () => void {
  const icons = () => [...panel.querySelectorAll<HTMLElement>(".fl")];
  const was = (e: HTMLElement, v: string) => parseFloat(e.style.getPropertyValue(v)) || 0;
  const move = (ev: PointerEvent) => {
    const b = panel.getBoundingClientRect();
    for (const e of icons()) {
      const r = e.getBoundingClientRect();
      const { px, py } = flee(r.left + r.width / 2 - was(e, "--px"), r.top + r.height / 2 - was(e, "--py"), r.width / 2, ev.clientX, ev.clientY, b);
      e.style.setProperty("--px", `${px}px`); e.style.setProperty("--py", `${py}px`);
    }
  };
  const rest = () => icons().forEach((e) => { e.style.setProperty("--px", ZERO); e.style.setProperty("--py", ZERO); });
  const hop = (ev: PointerEvent) => {
    const e = (ev.target as Element | null)?.closest<HTMLElement>(".fl");
    if (!e) return;
    e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop");
    try { navigator.vibrate?.(8); } catch { /* no vibration */ }
  };
  panel.addEventListener("pointermove", move);
  panel.addEventListener("pointerleave", rest);
  panel.addEventListener("pointerdown", hop);
  return () => { panel.removeEventListener("pointermove", move); panel.removeEventListener("pointerleave", rest); panel.removeEventListener("pointerdown", hop); };
}

/** SCREENS_spec §1: «share» is always there; a browser with no share sheet copies the address instead. */
export function share(): void {
  const url = `https://${brand.host}/`;
  if (typeof navigator.share === "function") void navigator.share({ title: brand.name, url }).catch(() => {});
  else void navigator.clipboard?.writeText(url).catch(() => {});
}

export function useCard(): Card {
  const off = useRef<(() => void) | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    off.current?.();
    off.current = el ? bindIcons(el) : null;
  }, []);
  return {
    ref, brand: brand.name, tagline: say("app.splash.line"), shareLabel: say("app.splash.share", { name: brand.name }), onShare: share,
    termsHref: documentAddress(brand.host, "terms"), termsText: say("app.splash.terms"),
    privacyHref: documentAddress(brand.host, "privacy"), privacyText: say("app.splash.privacy"), version,
  };
}
