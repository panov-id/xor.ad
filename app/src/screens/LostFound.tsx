// newdesign4 70 `lost-found`: the author's own notice, just marked found (POST /feed/:id/found, client.found). The line under it counts
// the marks neighbours left (66's list); the node counts no flyer scans, so none are said. «Say thanks» is a new phrase.
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { RailTablet } from "../shell/TabBar";
import { LostFoundScreen } from "../nd4/screens/lost-found.gen";
import { LostFoundScreenLaptop } from "../nd4/screens/lost-found-laptop.gen";
import { LostFoundScreenTablet } from "../nd4/screens/lost-found-tablet.gen";

export function LostFound({ marks, onBack, onThanks }: { marks: number; onBack: () => void; onThanks?: () => void }) {
  const wide = useDrawing();
  const Gen = wide === "laptop" ? LostFoundScreenLaptop : wide === "tablet" ? LostFoundScreenTablet : LostFoundScreen;
  return (
    <main className="k-screen nd-screen" data-screen="lost-found" data-width={wide}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} head={say("app.found.title")} lineA={say("app.found.line_a")} lineB={say("app.found.line_b")}
        helped={marks > 0 ? say("app.found.helped", { n: marks }) : say("app.found.helped_none")} helpedNote={say("app.found.note")}
        thanksText={say("app.found.thanks")} onThanks={onThanks ?? onBack} />
    </main>
  );
}
