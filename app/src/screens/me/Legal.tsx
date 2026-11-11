// w4_legal ("Documents"), docs/newdesign4 screen 144 `legal`: the archive's markup as is (nd4/screens/me-legal*.gen.tsx and the tile
// me-legal-tile*.gen.tsx, made by scripts/design/nd4-extract.py); this file gives the data. When a text changed since this device
// accepted it, a card says so; the documents as tiles (each opens its text on the storefront), the changed ones marked; "I accept the
// new terms" and Accept. The web's Legal through the SDK's calls (depth/core/legal.ts: readManifest, toAccept, acceptAll, the
// same per-identity key), so what one face accepted the other knows. Testids: legal-doc-<doc> (data-changed, opens the text),
// legal-agree, legal-accept, legal-changed, legal-all, legal-back, error.
import { useContext, useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { acceptAll, acceptedKey, documentAddress, inLegalOrder, keepAcceptedIn, type LegalRevision, readAcceptedIn, readManifest, toAccept } from "@sdk/legal.ts";
import { brand } from "@brand";
import { failedLine, LANG, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeLegalScreen } from "../../nd4/screens/me-legal.gen";
import { MeLegalScreenLaptop } from "../../nd4/screens/me-legal-laptop.gen";
import { MeLegalScreenTablet } from "../../nd4/screens/me-legal-tablet.gen";
import { MeLegalTileScreen } from "../../nd4/screens/me-legal-tile.gen";
import { MeLegalTileScreenLaptop } from "../../nd4/screens/me-legal-tile-laptop.gen";
import { MeLegalTileScreenTablet } from "../../nd4/screens/me-legal-tile-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { dayMonth, revisionDay } from "./me-logic";
import { ErrorLine, InPane } from "./parts";

const storage = (): Storage | null => { try { return localStorage; } catch { return null; } };

export function Legal({ client, onDone, onBack }: { client: Client; onDone: () => void; onBack: () => void }) {
  const [manifest, setManifest] = useState<LegalRevision[] | null | undefined>(undefined);
  const [pending, setPending] = useState<LegalRevision[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  const key = acceptedKey(brand.name, client.identityId ?? "");
  async function load() {
    try {
      const m = await readManifest(client);
      setManifest(m);
      setPending(m && client.identityId ? toAccept(m, readAcceptedIn(storage(), key)) : []);
      setAgreed(false);
    } catch (e) {
      setError(failedLine(e));
      setManifest(null);
    }
  }
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function accept() {
    if (!agreed || busy || pending.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const { accepted, stale } = await acceptAll(client, pending, readAcceptedIn(storage(), key));
      keepAcceptedIn(storage(), key, accepted);
      if (stale) { setError(say("web.legal.stale")); await load(); return; }
      onDone();
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  const day = (r: LegalRevision) => dayMonth(LANG, revisionDay(r.revision_date));
  const first = inLegalOrder(pending)[0];
  const Screen = wide === "laptop" ? MeLegalScreenLaptop : wide === "tablet" ? MeLegalScreenTablet : MeLegalScreen;
  const Tile = wide === "laptop" ? MeLegalTileScreenLaptop : wide === "tablet" ? MeLegalTileScreenTablet : MeLegalTileScreen;
  const open = (r: LegalRevision) => () => { window.open(documentAddress(brand.host, r.document), "_blank", "noopener,noreferrer"); };
  // the archive draws the card for what changed; with nothing to accept it says so (the node's own line)
  const noticeId = first ? "legal-changed" : manifest ? "legal-all" : "";
  return (
    <main className="k-screen nd-screen" data-screen="legal" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="legal-back" onBack={onBack} title={say("web.legal.title")} listLabel={say("web.legal.title")}
        list={manifest ? inLegalOrder(manifest).map((r, i) => {
          const changed = pending.some((p) => p.document === r.document);
          return <Tile key={r.document} changed={changed} doc={i % 3 === 0} eye={i % 3 === 1} phrase={i % 3 === 2} d={i + 1} testid={`legal-doc-${r.document}`} changedAttr={changed ? "yes" : "no"}
            onOpen={open(r)} name={say(`app.legal.${r.document}`)} meta={changed ? `${say("app.legal.changed")} · ${day(r)}` : day(r)} />;
        }) : null}
        notice={noticeId !== ""} noticeId={noticeId}
        noticeTitle={first ? `${say(`app.legal.${first.document}`)} · ${say("app.legal.changed")}` : say("web.legal.accepted")}
        noticeText={first ? say(`app.legal.changed_${first.document}`, { date: day(first) }) : ""}
        pending={pending.length > 0} agreed={agreed} notAgreed={!agreed} onAgree={() => setAgreed((a) => !a)} agreeText={say("app.legal.agree")}
        error={<ErrorLine text={error} />}
        acceptText={say("app.legal.accept")} acceptOff={!(agreed && !busy)} busy={busy} onAccept={() => void accept()} />
    </main>
  );
}
