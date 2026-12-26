// newdesign4 68 `lost-print`: what the flyer says and where its QR leads, apart from React for the unit tests.
/** The notice is one text (lost-logic.ts lostText): its first sentence is the flyer's head, the rest under it. */
export function flyerWords(text: string): { head: string; rest: string } {
  const t = text.trim();
  const m = /^(.+?[.!?…])(\s+|$)/u.exec(t);
  if (!m) return { head: t, rest: "" };
  return { head: m[1].replace(/[.]$/, ""), rest: t.slice(m[0].length).trim() };
}

/** The QR leads to the notice's own page on the node (relay/node/src/routes/lost.ts GET /l/:id): always the notice as it is now. */
export const flyerLink = (origin: string, id: string): string => `${origin.replace(/\/+$/, "")}/l/${encodeURIComponent(id)}`;

/** A code's dark modules as one path, in module units (the code itself is qrcode-generator's, made in LostPrint.tsx). */
export function qrModules(code: { getModuleCount(): number; isDark(r: number, c: number): boolean }): { size: number; d: string } {
  const n = code.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { size: n, d };
}

/** The flyer's width on screen per drawing, and the print zoom that takes it to the A4 width (210 mm at 96 per inch). */
export const FLYER_PX = { phone: 236, tablet: 456, laptop: 480 } as const;
export const flyerZoom = (wide: keyof typeof FLYER_PX): number => Math.round(794 / FLYER_PX[wide] * 1000) / 1000;
