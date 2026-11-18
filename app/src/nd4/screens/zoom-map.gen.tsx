// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 91 (family zoom-map: 91) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function ZoomMapScreen(p: { x: string; y: string; w: string; h: string }) {
  return (
    <span data-nd4="zoom-map" data-nd4-n="91" aria-hidden="true" data-testid="zoom-map" style={{ "position": 'absolute', "left": '10px', "top": '10px', "width": '70px', "height": '70px', "borderRadius": '10px', "background": 'var(--kit-fbf8f3, #fbf8f3)', "boxShadow": '0 6px 16px -6px rgba(40,30,20,.5),inset 0 0 0 1px var(--kit-ebe3d6, #ebe3d6)', "overflow": 'hidden' } as CSSProperties}><i data-testid="zoom-frame" style={{ "position": 'absolute', "left": p.x, "top": p.y, "width": p.w, "height": p.h, "border": '2px solid var(--accent)', "borderRadius": '4px' } as CSSProperties}></i></span>
  );
}
