// w4_step-away, the redesign's me-away (T-090.10). A break of 20 min, 1 h or 4 h — nothing chosen until one is pressed
// (§8.2, as the web) — and what it costs, counted on the spot (depth/core/me.ts awayCounts): the phrases that come down, who is in
// on you, the talks that wait. "Step away" is shut until a span is chosen; it calls client.stepAway (POST /away).
// Testids (the web's): away-short, away-hour, away-long, away-price, away-go, error, step-away-back.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { AWAY_MINUTES, AWAY_ORDER, type AwaySpan } from "@sdk/limits.ts";
import { awayCounts } from "@sdk/me.ts";
import { failedLine, label, say, sayCount } from "../../i18n";
import { Button, Fill, Foot, Ico, List, Orb, Row, Stack, Top } from "../../rw";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { awayRows } from "./me-logic";

export function StepAway({ client, onGone, onBack }: { client: Client; onGone: (until: number) => void; onBack: () => void }) {
  const [span, setSpan] = useState<AwaySpan | null>(null);
  const [counts, setCounts] = useState<{ phrases: number; likes: number; ends: number[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { awayCounts(client).then(setCounts).catch((e: Error) => setError(failedLine(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = counts ? awayRows(counts, AWAY_MINUTES[span ?? "short"], Math.floor(Date.now() / 1000)) : null;
  const go = () => {
    if (!span || busy) return;
    setBusy(true);
    setError(null);
    client.stepAway(span).then(onGone).catch((e: Error) => { setBusy(false); setError(failedLine(e)); });
  };
  const title = label("away.item");
  return (
    <MeScreen name="step-away" title={title}>
      <Top title={title} onBack={onBack} backTestid="step-away-back" col><MeHelp title={title} lines={[["info", say("app.stepaway.sub")]]} /></Top>
      <Fill mid col className="rw-me-gap">
        <Stack gap={8} center>
          <Orb icon="door" />
          <h2 className="rw-h1">{say("app.stepaway.title")}</h2>
          <p className="rw-lead">{say("app.stepaway.sub")}</p>
        </Stack>
        <div className="rw-me-spans" role="radiogroup" aria-label={say("app.stepaway.title")}>
          {AWAY_ORDER.map((s) => (
            <button key={s} type="button" className="rw-me-span" role="radio" aria-checked={span === s} onClick={() => setSpan(s)} data-testid={`away-${s}`}>
              <Ico name="clock" size={28} />{say(`app.stepaway.${s}`)}
            </button>
          ))}
        </div>
        <List className="rw-rise" aria-live="polite" data-testid="away-price">
          <Row icon="phrase" title={say("app.away.phrases")} value={rows ? sayCount("app.stepaway.come_down", rows.phrases) : "…"} />
          <Row icon="hand" title={say("app.stepaway.in_on_you")} value={rows ? sayCount("app.stepaway.neighbours", rows.likes) : "…"} />
          {/* A talk whose own end comes before the break's ends with it: said beside the ones that wait. */}
          <Row icon="talks" title={say("app.away.talks")} value={rows ? (rows.end > 0 ? `${sayCount("app.stepaway.wait", rows.wait)} · ${sayCount("app.stepaway.end", rows.end)}` : sayCount("app.stepaway.wait", rows.wait)) : "…"} />
        </List>
        <Bad error={error} />
      </Fill>
      <Foot col><Button icon="door" wait={busy} off={!span} onClick={go} data-testid="away-go">{label("away.go")}</Button></Foot>
    </MeScreen>
  );
}
