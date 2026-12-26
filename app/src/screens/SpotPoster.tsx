// newdesign4 72 `spot-poster`: the organiser's poster of a spot, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html). Its QR leads
// to <origin>/s/<paper code> (spot-logic.ts); rotating the code on the node makes a printed poster lead to 76. The photo is a file picked here and
// drawn from memory: never sent, gone with the screen. «Save PDF» and «Print» are the browser's print; app/tokens/layout.css prints the sheet
// only, at the size picked. With `client` the side panel of 1440 shows the spot the code belongs to (GET /spots, paper_code).
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { Button, Fill, Foot, Ico, nth, RwScreen, Seg, Top } from "../rw";
import { qrModules } from "./flyer-logic";
import { Paper, PhotoPick, QrCode } from "./print-parts";
import { posterLink, posterZoom, type PosterSize, SHEET_PX } from "./spot-logic";
import { SpotHelp, SpotOwn } from "./spot-parts";

export function SpotPoster({ client, code, name, closed, onBack }: { client?: Client; code: string; name: string; closed: boolean; onBack: () => void }) {
  const wide = useDrawing();
  const [photo, setPhoto] = useState<string | null>(null);
  const [size, setSize] = useState<PosterSize>("a4");
  const [spot, setSpot] = useState<SpotView | null>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    if (!client) return;
    let live = true;
    client.mySpots().then((r) => { if (live && r.status === 200) setSpot(r.body.items.find((s) => s.paper_code === code) ?? null); }, console.error);
    return () => { live = false; };
  }, [client, code]);
  const qr = useMemo(() => { const c = qrcode(0, "M"); c.addData(posterLink(location.origin, code)); c.make(); return qrModules(c); }, [code]);
  return (
    <RwScreen name="spot-poster" title={say("app.poster.title")} data-size={size} tab="feed" sub
      aside={client && spot ? <SpotOwn client={client} id={spot.id} spot={spot} at="spot-poster" /> : null} asideLabel={say("app.spot_mine.title")}>
      <Top title={say("app.poster.title")} onBack={onBack} backTestid="composer-back"><SpotHelp /></Top>
      <Fill mid className="rw-spots-print">
        <Paper testid="poster" width={SHEET_PX[wide]} zoom={posterZoom(size, wide)} wide={wide}>
          <div className="rw-spots-photo">{photo ? <img data-testid="poster-photo-img" src={photo} alt="" /> : <Ico name="friends" size={56} line={1.6} />}</div>
          <p className="rw-spots-paper-head">{say("rw.spots.check_in")}</p>
          <p className="rw-spots-paper-name" data-testid="poster-name">{name}</p>
          <div className="rw-spots-cam">
            <QrCode size={qr.size} d={qr.d} testid="poster-qr" />
            <p>{say("rw.spots.qr")}<br />{say("rw.spots.qr2")}<span>{say(closed ? "app.poster.closed" : "app.poster.open")}</span></p>
          </div>
        </Paper>
        <div className="rw-spots-tools">
          <PhotoPick testid="poster" picked={photo !== null} onPick={setPhoto} />
          <div className="rw-rise" style={nth(2)}>
            <Seg label={say("app.poster.title")} value={size} onPick={setSize} choices={(["a4", "a3", "sticker"] as const).map((k) => ({ value: k, label: say(`app.poster.${k}`), testid: `poster-size-${k}` }))} />
          </div>
        </div>
      </Fill>
      <Foot className="rw-spots-pair">
        <Button kind="soft" icon="doc" onClick={() => window.print()} data-testid="poster-pdf">{say("app.flyer.pdf")}</Button>
        <Button icon="paper" onClick={() => window.print()} data-testid="poster-print">{say("app.poster.print")}</Button>
      </Foot>
    </RwScreen>
  );
}
