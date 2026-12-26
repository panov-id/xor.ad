// What the pages of «Me» share in the redesign (T-090.10, docs/design/canvas/redesign/src/me.html): the «?» with its sheet, the line of what
// went wrong. The frame is MeScreen (MeList.tsx), the rest is app/src/rw.
import { useState } from "react";
import { say } from "../../i18n";
import { List, Round, Row, Sheet } from "../../rw";

/** The «?» of a page: a sheet with what the page does, a line a row. */
export function MeHelp({ title, lines }: { title: string; lines: [icon: string, text: string][] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Round kind="help" label={say("app.help.label")} onClick={() => setOpen(true)} data-testid="me-help" />
      {open && <Sheet title={title} onClose={() => setOpen(false)} testid="me-help-sheet"><List>{lines.map(([icon, text]) => <Row key={text} icon={icon} title={text} />)}</List></Sheet>}
    </>
  );
}

/** The node's refusal or a failed call, said at once; nothing without words. */
export const Bad = ({ error }: { error: string | null }) => (error ? <p className="rw-bad" role="alert" data-testid="error">{error}</p> : null);
