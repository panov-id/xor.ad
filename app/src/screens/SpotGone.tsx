// newdesign4 76 `spot-gone`: a scanned spot code that opens nothing — rotated, past its window, the spot full or closed. One state for
// all of them (the node answers them alike, so a probe learns nothing); «Open my street» leaves for the feed.
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { RailTablet } from "../shell/TabBar";
import { SpotGoneScreen } from "../nd4/screens/spot-gone.gen";
import { SpotGoneScreenLaptop } from "../nd4/screens/spot-gone-laptop.gen";
import { SpotGoneScreenTablet } from "../nd4/screens/spot-gone-tablet.gen";

export function SpotGone({ onBack, onStreet }: { onBack: () => void; onStreet: () => void }) {
  const wide = useDrawing();
  const Gen = wide === "laptop" ? SpotGoneScreenLaptop : wide === "tablet" ? SpotGoneScreenTablet : SpotGoneScreen;
  return (
    <main className="k-screen nd-screen" data-screen="spot-gone" data-width={wide}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} head={say("app.spot_gone.title")} lineA={say("app.spot_gone.line_a")}
        lineB={say("app.spot_gone.line_b")} hint={say("app.spot_gone.hint")} streetText={say("app.spot_gone.street")} onStreet={onStreet} />
    </main>
  );
}
