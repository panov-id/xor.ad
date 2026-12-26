// The radius and the place as a sheet from below, a window from 820 (screen 48 in the redesign, T-090): the place (a press opens the place
// screen) and «How far», one tile per radius; a pick closes the sheet (Feed.tsx). The node gives a step, never a count, so no count is shown.
// Testids: radius-sheet, radius-place, radius-<m>, radius-done.
import type { Radius } from "@sdk/client.ts";
import { say } from "../i18n";
import { storedPlace } from "../place";
import { Button, Foot, Row, Seg, SheetIn, Stack } from "../rw";
import { RADII, radiusWord } from "./feed-logic";

export const radiusText = (r: Radius): string => {
  const w = radiusWord(r);
  return say(w.key, { n: w.n });
};

export function RadiusSheet({ radius, onPick, onPlace, onDone }: { radius: Radius; onPick: (r: Radius) => void; onPlace?: () => void; onDone: () => void }) {
  const place = storedPlace(), far = say("app.place.far");
  return (
    <SheetIn title={say("app.feed.around")} onClose={onDone}>
      <Stack gap={16} data-testid="radius-sheet">
        <Row card icon="place" title={place.chosen ? place.name : say("app.feed.no_place")} value={onPlace && say("app.feed.change")} go={!!onPlace} onClick={onPlace} data-testid="radius-place" />
        <Stack gap={8}>
          <p className="rw-lbl">{far}</p>
          <Seg label={far} value={radius} choices={RADII.map((r) => ({ value: r, label: radiusText(r), testid: `radius-${r}` }))} onPick={onPick} />
        </Stack>
        <Foot><Button icon="check" onClick={onDone} data-testid="radius-done">{say("app.place.done")}</Button></Foot>
      </Stack>
    </SheetIn>
  );
}
