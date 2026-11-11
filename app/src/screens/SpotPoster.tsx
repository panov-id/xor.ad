// newdesign4 72 `spot-poster`: the organiser's poster of a spot (nd4/screens/spot-poster*.gen.tsx). Its QR leads to <origin>/s/<paper code>
// (spot-logic.ts); rotating the code on the node makes a printed poster lead to 76. The photo is a file picked here and drawn from memory:
// never sent, gone with the screen. «Save PDF» and «Print» are the browser's print; app/tokens/layout.css prints the sheet only, at the size picked.
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useState } from "react";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { SpotPosterScreen } from "../nd4/screens/spot-poster.gen";
import { SpotPosterScreenLaptop } from "../nd4/screens/spot-poster-laptop.gen";
import { SpotPosterScreenTablet } from "../nd4/screens/spot-poster-tablet.gen";
import { Rail, RailTablet } from "../shell/TabBar";
import { qrModules } from "./flyer-logic";
import { posterLink, posterZoom, type PosterSize } from "./spot-logic";

export function SpotPoster({ code, name, closed, onBack }: { code: string; name: string; closed: boolean; onBack: () => void }) {
  const wide = useDrawing();
  const [photo, setPhoto] = useState<string | null>(null);
  const [size, setSize] = useState<PosterSize>("a4");
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const qr = useMemo(() => { const c = qrcode(0, "M"); c.addData(posterLink(location.origin, code)); c.make(); return qrModules(c); }, [code]);
  const Gen = wide === "laptop" ? SpotPosterScreenLaptop : wide === "tablet" ? SpotPosterScreenTablet : SpotPosterScreen;
  const img = photo ? <img data-testid="poster-photo-img" src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null;
  return (
    <main className="k-screen nd-screen" data-screen="spot-poster" data-width={wide} data-size={size}
      style={{ ["--poster-print-zoom" as string]: String(posterZoom(size, wide === "laptop" || wide === "tablet" ? wide : "phone")) }}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.poster.title")} photo={img} checkIn={say("app.poster.check_in")} name={name}
        qrBox={`0 0 ${qr.size} ${qr.size}`} qrPath={qr.d} qrText={say("app.poster.qr")} qrText2={say("app.poster.qr2")}
        closedNote={say(closed ? "app.poster.closed" : "app.poster.open")} photoNote={say("app.flyer.photo_note")}
        changeText={say(photo ? "app.flyer.photo_change" : "app.flyer.photo_add")}
        onPhoto={(e) => { const f = e.target.files?.[0]; if (f && f.type.startsWith("image/")) setPhoto(URL.createObjectURL(f)); }}
        size={size} sizeText={{ a4: say("app.poster.a4"), a3: say("app.poster.a3"), sticker: say("app.poster.sticker") }}
        onSize={{ a4: () => setSize("a4"), a3: () => setSize("a3"), sticker: () => setSize("sticker") }}
        pdfText={say("app.flyer.pdf")} onPdf={() => window.print()} printText={say("app.poster.print")} onPrint={() => window.print()} />
    </main>
  );
}
