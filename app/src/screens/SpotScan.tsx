// newdesign4 74 `spot-scan`: a live spot's code, scanned. The archive's sheet (spot-scan.gen.tsx, the phone's; 820 and 1440 draw no sheet
// of their own) shows the spot's name and when it ends. The node tells a stranger only those two (GET /s/:code); the pinned card and the
// count are for members, so they are not drawn here. «Check in» hands the code to the app, which joins after the unlock (POST /spots/join).
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { SpotScanScreen } from "../nd4/screens/spot-scan.gen";
import { RailTablet } from "../shell/TabBar";

const clock = (at: number): string => new Date(at * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function SpotScan({ name, endsAt, onClose, onCheckIn, busy = false }: { name: string; endsAt: number; onClose: () => void; onCheckIn: () => void; busy?: boolean }) {
  const wide = useDrawing();
  return (
    <main className="k-screen nd-screen" data-screen="spot-scan" data-width={wide === "tablet" ? "tablet" : undefined}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <SpotScanScreen onClose={onClose} closeLabel={say("common.back")} name={name} meta={say("app.spot_scan.open_till", { time: clock(endsAt) })}
        note={say("app.spot_scan.note")} notNowText={say("app.spot_scan.not_now")} checkInText={say("app.spot_scan.check_in")} onCheckIn={onCheckIn} busy={busy} />
    </main>
  );
}
