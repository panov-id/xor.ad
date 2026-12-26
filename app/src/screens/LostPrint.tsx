// newdesign4 68 `lost-print`: the flyer of one's own lost notice, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html flyer). Its words
// are the notice's, its QR leads to <origin>/l/<id> (flyer-logic.ts). The photo is a file picked here and drawn from memory: never sent
// anywhere, gone with the screen. «Save PDF» and «Print A4» are the browser's print; app/tokens/layout.css prints the sheet only.
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useState } from "react";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { Button, Fill, Foot, Ico, List, nth, Row, RwScreen, Top } from "../rw";
import { FLYER_PX, flyerLink, flyerWords, flyerZoom, qrModules } from "./flyer-logic";
import { Paper, PhotoPick, QrCode } from "./print-parts";
import { SpotHelp } from "./spot-parts";

/** The notice's own words apart: its signs, and where it was seen (after lost-logic.ts lostText's «Where seen: »). */
export function noticeParts(rest: string, seenWord: string): { signs: string; seen: string } {
  const at = rest.lastIndexOf(`${seenWord}: `);
  return at < 0 ? { signs: rest, seen: "" } : { signs: rest.slice(0, at).trim().replace(/[.]$/, ""), seen: rest.slice(at + seenWord.length + 2).trim() };
}

export function LostPrint({ id, text, seenBy, onBack }: { id: string; seenBy?: () => Promise<number | null>; text: string; onBack: () => void }) {
  const wide = useDrawing();
  const [marks, setMarks] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    seenBy?.().then((n) => { if (live) setMarks(n); }, () => { /* the row stands only with an answer */ });
    return () => { live = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const words = flyerWords(text), { signs, seen } = noticeParts(words.rest, say("app.lost.seen"));
  const qr = useMemo(() => { const c = qrcode(0, "M"); c.addData(flyerLink(location.origin, id)); c.make(); return qrModules(c); }, [id]);
  const tips = (
    <List className="rw-spots-tips rw-rise" style={nth(2)}>
      <Row icon="place" title={say("app.flyer.tip_near")} />
      <Row icon="coffee" title={say("app.flyer.tip_where")} />
      <Row icon="refresh" title={say("app.flyer.tip_fresh")} />
    </List>
  );
  return (
    <RwScreen name="lost-print" title={say("app.flyer.title")} tab="feed" sub asideLabel={say("app.lost.title")} aside={<>
      <p className="rw-lbl">{say("app.lost.title")}</p>
      <button type="button" className="rw-spots-to" onClick={onBack} data-testid="flyer-notice"><b className="rw-h2 rw-grow">{words.head}</b><Ico name="chev" size={18} /></button>
      <List className="rw-spots-side" data-airy="">
        {signs && <Row icon="cat" title={<><small>{say("app.lost.signs")}</small>{signs}</>} />}
        {seen && <Row icon="place" title={<><small>{say("app.lost.seen")}</small>{seen}</>} />}
        {marks !== null && <Row icon="eye" title={say("app.lost.seen_n", { n: marks })} data-testid="flyer-seen" />}
        <Row icon="clock" title={say("app.lost.note")} />
      </List>
      <p className="rw-sub rw-spots-foot-note">{say("rw.spots.marks_owner")}</p>
    </>}>
      <Top title={say("app.flyer.title")} onBack={onBack} backTestid="composer-back"><SpotHelp title={say("app.flyer.title")}>{tips}<p className="rw-sub">{say("app.flyer.photo_note")}</p></SpotHelp></Top>
      <Fill mid className="rw-spots-print">
        <Paper testid="flyer" width={FLYER_PX[wide]} zoom={flyerZoom(wide)} wide={wide}>
          <p className="rw-spots-paper-head">{say("app.flyer.lost")}</p>
          <div className="rw-spots-photo">{photo ? <img data-testid="flyer-photo-img" src={photo} alt="" /> : <Ico name="cat" size={56} line={1.6} />}</div>
          <p className="rw-spots-paper-name" data-testid="flyer-head">{words.head}</p>
          <p className="rw-spots-paper-text" data-testid="flyer-text">{words.rest}</p>
          <div className="rw-spots-cam">
            <QrCode size={qr.size} d={qr.d} testid="flyer-qr" />
            <p>{say("app.flyer.qr")}<span>{say("app.flyer.qr_note")}</span></p>
          </div>
        </Paper>
        <div className="rw-spots-tools"><PhotoPick testid="flyer" picked={photo !== null} onPick={setPhoto} />{tips}</div>
      </Fill>
      <Foot className="rw-spots-pair">
        <Button kind="soft" icon="doc" onClick={() => window.print()} data-testid="flyer-pdf">{say("app.flyer.pdf")}</Button>
        <Button icon="paper" onClick={() => window.print()} data-testid="flyer-print">{say("app.flyer.print")}</Button>
      </Foot>
    </RwScreen>
  );
}
