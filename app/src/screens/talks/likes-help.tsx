// T-046: the help sheet of screens 49/50 (canvas td-oq-49-help-{390,820,1440}), opened by the head's «?»: «How it works», the
// two lines of the empty screen (its hand drawn between them) and the talk's rule, «Got it» closes. Words are the app's keys, none new.
import { say } from "../../i18n";
import { NdIcon } from "../../shell/NdIcon";
import { useLayers } from "../../shell/layers";

function LikesHelp({ close }: { close: () => void }) {
  return (
    <div className="k-stack" data-testid="likes-help-sheet">
      <h2 className="k-sheet-title">{say("app.help.label")}</h2>
      <p className="k-note">{say("app.likes.empty_before")}<NdIcon name="imin" />{say("app.likes.empty_after")}</p>
      <p className="k-note">{say("app.match.hint")}</p>
      <button type="button" className="k-btn" data-primary onClick={close} data-testid="likes-help-ok">{say("app.tour.close")}</button>
    </div>
  );
}

/** The «?» of the likes head: opens the help as a sheet (the phone and tablet from below, the desktop in the middle). */
export function useLikesHelp(): () => void {
  const { open, close } = useLayers();
  return () => open("likes-help", <LikesHelp close={close} />);
}
