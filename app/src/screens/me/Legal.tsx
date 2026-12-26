// w4_legal ("Documents"), the redesign's me-legal (T-090.10). When a text changed since this device
// accepted it, a card says so; the documents as cards (each opens its text on the storefront), the changed ones marked; "I accept the
// new terms" and Accept; with nothing to accept, the check over them. The web's Legal through the SDK's calls (depth/core/legal.ts:
// readManifest, toAccept, acceptAll, the same per-identity key), so what one face accepted the other knows. Testids: legal-doc-<doc>
// (data-changed, opens the text), legal-agree, legal-accept, legal-changed, legal-all, legal-back, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { acceptAll, acceptedKey, documentAddress, inLegalOrder, keepAcceptedIn, type LegalRevision, readAcceptedIn, readManifest, toAccept } from "@sdk/legal.ts";
import { brand } from "@brand";
import { failedLine, label, LANG, say } from "../../i18n";
import { Badge, Bones, Button, Card, Check, Fill, Foot, Ico, Line, nth, Orb, Stack, Top } from "../../rw";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { dayMonth, revisionDay } from "./me-logic";

const storage = (): Storage | null => { try { return localStorage; } catch { return null; } };
const ICON: Record<string, string> = { terms: "doc", privacy: "eye", guidelines: "phrase" };

export function Legal({ client, onDone, onBack }: { client: Client; onDone: () => void; onBack: () => void }) {
  const [manifest, setManifest] = useState<LegalRevision[] | null | undefined>(undefined);
  const [pending, setPending] = useState<LegalRevision[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
  const title = say("web.legal.title"), why = `${label("web.legal.why")}.`;
  return (
    <MeScreen name="legal" title={title}>
      <Top title={title} onBack={onBack} backTestid="legal-back" col><MeHelp title={title} lines={[["info", why]]} /></Top>
      <Fill mid col className="rw-me-opts">
        {first ? (
          <Card on className="rw-rise" role="status" data-testid="legal-changed">
            <Line><span className="rw-ink"><Ico name="alert" size={28} /></span><p className="rw-h2 rw-grow">{`${say(`app.legal.${first.document}`)} · ${say("app.legal.changed")}`}</p></Line>
            <p className="rw-sub">{say(`app.legal.changed_${first.document}`, { date: day(first) })}</p>
          </Card>
        ) : manifest ? <Stack gap={8} center className="rw-me-all" role="status" data-testid="legal-all"><Orb icon="check" /><p className="rw-h1">{label("web.legal.accepted")}</p></Stack> : null}
        {manifest === undefined && <Bones kind="rows" count={3} />}
        {manifest && (
          <Stack role="list" aria-label={title}>
            {inLegalOrder(manifest).map((r, i) => {
              const changed = pending.some((p) => p.document === r.document);
              return (
                <div key={r.document} role="listitem">
                  <a className="rw-row rw-rise" style={nth(i)} data-card="" href={documentAddress(brand.host, r.document)} target="_blank" rel="noopener noreferrer"
                    data-testid={`legal-doc-${r.document}`} data-changed={changed ? "yes" : "no"}>
                    <Ico name={ICON[r.document] ?? "doc"} size={32} />
                    <span className="rw-grow"><b className="rw-h2">{say(`app.legal.${r.document}`)}</b><small>{label(`web.legal.${r.document}`)}</small><small>{say("web.legal.edition", { date: day(r) })}</small></span>
                    {changed && <Badge>{say("app.legal.changed")}</Badge>}
                    <Ico name="chev" size={20} />
                  </a>
                </div>
              );
            })}
          </Stack>
        )}
        {pending.length > 0 && <Check checked={agreed} onChange={setAgreed} data-testid="legal-agree">{say("app.legal.agree")}</Check>}
        <Bad error={error} />
        <p className="rw-sub rw-me-mid rw-me-why">{why}</p>
      </Fill>
      {pending.length > 0 && <Foot col><Button icon="check" wait={busy} off={!agreed} onClick={() => void accept()} data-testid="legal-accept">{say("app.legal.accept")}</Button></Foot>}
    </MeScreen>
  );
}
