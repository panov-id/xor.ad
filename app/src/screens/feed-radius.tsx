// The radius and the place as a bottom sheet (sheet 3-nearby/radius): five circles as tiles, each with its own icon,
// the chosen one lit, and a sixth tile that opens the place screen. Testids: radius-sheet, radius-<m>, radius-place.
import type { Radius } from "@sdk/client.ts";
import { say } from "../i18n";
import { RadiusChip, RadiusSheet48 } from "../nd4/screens/radius-sheet.gen";
import { storedPlace } from "../place";
import { RADII, radiusWord } from "./feed-logic";

export const RADIUS_ICON: Record<Radius, string> = { 100: "r100", 300: "r300", 1000: "r1k", 3000: "r3k", 10000: "r10k" };


export const radiusText = (r: Radius): string => {
  const w = radiusWord(r);
  return say(w.key, { n: w.n });
};

// screen 48 `radius` of the archive (nd4/screens/radius-sheet.gen.tsx): the place card, «How far» and the circles, «Done»;
// the node gives a step, never a count: the count line stays empty but keeps its room above «Done» (shot 11.11)
export function RadiusSheet({ radius, onPick, onPlace, onDone }: { radius: Radius; onPick: (r: Radius) => void; onPlace?: () => void; onDone: () => void }) {
  const place = storedPlace();
  return (
    <RadiusSheet48 title={say("app.feed.around")} place={place.chosen ? place.name : say("app.feed.no_place")} area="" changeText={say("app.feed.change")}
      onPlace={onPlace} farText={say("app.place.far")} counted count={"\u00a0"} doneText={say("app.place.done")} onDone={onDone}
      radii={RADII.map((r) => <RadiusChip key={r} on={r === radius} label={radiusText(r)} testid={`radius-${r}`} onPick={() => onPick(r)} />)} />
  );
}
