// newdesign4 45 `link-gone`: a shared link that opens nothing (a flyer's page at /l/<id> the node says is gone or has never known). The archive's markup
// as is (nd4/screens/link-gone*.gen.tsx, made by scripts/design/nd4-families/help.py); «See phrases nearby» and the × start the app.
import { say } from "../i18n";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { adFor } from "../shell/ads";
import { useDrawing } from "../nd4/drawing";
import { LinkGoneScreen } from "../nd4/screens/link-gone.gen";
import { LinkGoneScreenLaptop } from "../nd4/screens/link-gone-laptop.gen";
import { LinkGoneScreenTablet } from "../nd4/screens/link-gone-tablet.gen";

export function LinkGone({ onOpen }: { onOpen: () => void }) {
  const wide = useDrawing();
  const Screen = wide === "laptop" ? LinkGoneScreenLaptop : wide === "tablet" ? LinkGoneScreenTablet : LinkGoneScreen;
  return (
    <main className="k-screen nd-screen" data-screen="link-gone" data-width={wide} data-state="gone">
      <Screen backLabel={say("app.scan.open")} backId="link-gone-back" onBack={onOpen} title={say("app.link_gone.title")} line={say("app.link_gone.line")}
        goText={say("app.link_gone.go")} onGo={onOpen} />
      <AdBoxScreen ad={adFor("dead-link")} />
    </main>
  );
}
