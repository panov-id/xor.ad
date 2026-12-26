// The redesign's icons: the app's own shapes (shell/proto-icons.gen.ts, shell/nd-icons.gen.ts) with the thin line of the
// sheets (2.8 of 48), plus the three the sheets draw and those lists have not.
import { ND_ICONS } from "../shell/nd-icons.gen";
import { PROTO_ICONS } from "../shell/proto-icons.gen";

const OWN: Record<string, string> = {
  feed: '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="6"/>',
  hand: '<path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z"/>',
  erase: '<path d="M17 11H42V37H17L6 24ZM24 19L34 29M34 19L24 29"/>',
};

/** `size` in px of the drawing; a big one (30 and more) takes a thinner `line`, 2.2. Decorative: the words are the button's. */
export function Ico({ name, size = 22, line = size >= 30 ? 2.2 : 2.8 }: { name: string; size?: number; line?: number }) {
  const body = OWN[name] ?? PROTO_ICONS[name];
  const old = body === undefined ? ND_ICONS[name] : undefined;
  if (body === undefined && !old) return null;
  const box = { className: "rw-ico", width: size, height: size, viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: line,
    strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: false, "data-icon": name } as const;
  return old ? <svg {...box}>{old.els.map(([Tag, a], k) => <Tag key={k} {...a} />)}</svg> : <svg {...box} dangerouslySetInnerHTML={{ __html: body }} />;
}
