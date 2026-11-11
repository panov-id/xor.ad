// w4_step-away, docs/newdesign4 screen 142 `step-away`: the archive's markup as is (nd4/screens/me-away*.gen.tsx, made by
// scripts/design/nd4-extract.py); this file gives the data. A break of 20 min, 1 h or 4 h — nothing chosen until one is pressed
// (§8.2, as the web) — and what it costs, counted on the spot (depth/core/me.ts awayCounts): the phrases that come down, who is in
// on you, the talks that wait. "Step away" is shut until a span is chosen; it calls client.stepAway (POST /away).
// Testids (the web's): away-short, away-hour, away-long, away-price, away-go, error, away-back.
import { useContext, useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { AWAY_MINUTES, AWAY_ORDER, type AwaySpan } from "@sdk/limits.ts";
import { awayCounts } from "@sdk/me.ts";
import { failedLine, label, say, sayCount } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeAwayScreen } from "../../nd4/screens/me-away.gen";
import { MeAwayScreenLaptop } from "../../nd4/screens/me-away-laptop.gen";
import { MeAwayScreenTablet } from "../../nd4/screens/me-away-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { awayRows } from "./me-logic";
import { ErrorLine, InPane } from "./parts";

export function StepAway({ client, onGone, onBack }: { client: Client; onGone: (until: number) => void; onBack: () => void }) {
  const [span, setSpan] = useState<AwaySpan | null>(null);
  const [counts, setCounts] = useState<{ phrases: number; likes: number; ends: number[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  useEffect(() => { awayCounts(client).then(setCounts).catch((e: Error) => setError(failedLine(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = counts ? awayRows(counts, AWAY_MINUTES[span ?? "short"], Math.floor(Date.now() / 1000)) : null;
  const go = () => {
    if (!span || busy) return;
    setBusy(true);
    setError(null);
    client.stepAway(span).then(onGone).catch((e: Error) => { setBusy(false); setError(failedLine(e)); });
  };
  const Screen = wide === "laptop" ? MeAwayScreenLaptop : wide === "tablet" ? MeAwayScreenTablet : MeAwayScreen;
  const costs = [
    rows ? sayCount("app.stepaway.come_down", rows.phrases) : "…",
    rows ? `${say("app.stepaway.in_on_you")} · ${sayCount("app.stepaway.neighbours", rows.likes)}` : "…",
    // A talk whose own end comes before the break's ends with it: said beside the ones that wait.
    rows ? (rows.end > 0 ? `${sayCount("app.stepaway.wait", rows.wait)} · ${sayCount("app.stepaway.end", rows.end)}` : sayCount("app.stepaway.wait", rows.wait)) : "…",
  ];
  return (
    <main className="k-screen nd-screen" data-screen="step-away" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={label("common.back")} backId="step-away-back" onBack={onBack} title={label("away.item")} spansLabel={say("app.stepaway.for")}
        spans={AWAY_ORDER.map((s) => say(`app.stepaway.${s}`))} ids={AWAY_ORDER.map((s) => `away-${s}`)}
        on={AWAY_ORDER.map((s) => span === s)} off={AWAY_ORDER.map((s) => span !== s)} onPick={(i) => () => setSpan(AWAY_ORDER[i]!)}
        costs={costs} note={say("app.stepaway.sub")} error={<ErrorLine text={error} />}
        goText={label("away.go")} goOff={!(span && !busy)} busy={busy} onGo={go} />
    </main>
  );
}
