// The help sheet of the likes, opened by the head's «?»: «How it works», the
// two lines of the empty screen (its hand drawn between them) and the talk's rule, «Got it» closes. Words are the app's keys, none new.
import { say } from "../../i18n";
import { useLayers } from "../../shell/layers";
import { Button, SheetIn } from "../../rw";
import { HandLine } from "../feed-parts";

function LikesHelp({ close }: { close: () => void }) {
  return (
    <SheetIn title={say("app.help.label")} onClose={close}>
      <div className="rw-stack" data-testid="likes-help-sheet">
        <p className="rw-feed-lines"><HandLine before={say("app.likes.empty_before")} after={say("app.likes.empty_after")} /></p>
        <p>{say("app.match.hint")}</p>
      </div>
      <Button onClick={close} data-testid="likes-help-ok">{say("app.tour.close")}</Button>
    </SheetIn>
  );
}

/** The «?» of the likes head: opens the help as a sheet (the phone from below, wider in the middle). */
export function useLikesHelp(): () => void {
  const { open, close } = useLayers();
  return () => open("likes-help", <LikesHelp close={close} />);
}
