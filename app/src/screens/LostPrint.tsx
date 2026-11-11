// newdesign4 68 `lost-print`: the flyer of one's own lost notice (nd4/screens/lost-print*.gen.tsx). Its words are the notice's,
// its QR leads to <origin>/l/<id> (flyer-logic.ts). The photo is a file picked here and drawn from memory: never sent
// anywhere, gone with the screen. «Save PDF» and «Print A4» are the browser's print; app/tokens/layout.css prints the sheet only.
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useState } from "react";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { LostPrintScreen } from "../nd4/screens/lost-print.gen";
import { LostPrintScreenLaptop } from "../nd4/screens/lost-print-laptop.gen";
import { LostPrintScreenTablet } from "../nd4/screens/lost-print-tablet.gen";
import { Rail, RailTablet } from "../shell/TabBar";
import { flyerLink, flyerWords, qrModules } from "./flyer-logic";

export function LostPrint({ id, text, onBack }: { id: string; text: string; onBack: () => void }) {
  const wide = useDrawing();
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const words = flyerWords(text);
  const qr = useMemo(() => { const c = qrcode(0, "M"); c.addData(flyerLink(location.origin, id)); c.make(); return qrModules(c); }, [id]);
  const Gen = wide === "laptop" ? LostPrintScreenLaptop : wide === "tablet" ? LostPrintScreenTablet : LostPrintScreen;
  const img = photo ? <img data-testid="flyer-photo-img" src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null;
  return (
    <main className="k-screen nd-screen" data-screen="lost-print" data-width={wide}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.flyer.title")} lostWord={say("app.flyer.lost")} photo={img}
        head={words.head} text={words.rest} qrBox={`0 0 ${qr.size} ${qr.size}`} qrPath={qr.d} qrText={say("app.flyer.qr")} qrNote={say("app.flyer.qr_note")}
        photoNote={say("app.flyer.photo_note")} changeText={say(photo ? "app.flyer.photo_change" : "app.flyer.photo_add")}
        onPhoto={(e) => { const f = e.target.files?.[0]; if (f && f.type.startsWith("image/")) setPhoto(URL.createObjectURL(f)); }}
        tipNear={say("app.flyer.tip_near")} tipWhere={say("app.flyer.tip_where")} tipFresh={say("app.flyer.tip_fresh")}
        pdfText={say("app.flyer.pdf")} onPdf={() => window.print()} printText={say("app.flyer.print")} onPrint={() => window.print()} />
    </main>
  );
}
