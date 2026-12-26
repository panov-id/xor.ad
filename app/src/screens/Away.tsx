// w2_away, the redesign's away (T-090.10): a step away is on (POST /away; web screens/Me.tsx Away). Until when, what it did
// (the phrases are down, the talks wait), and the way back early (DELETE /away). The clock is the core's
// (depth/core/move_flow.ts awayClock); at the end the screen leaves by itself.
// The same testids as the web's: away-line, away-until, away-return, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { awayClock } from "@sdk/move_flow.ts";
import { brand } from "@brand";
import { failedLine, label, say } from "../i18n";
import { Button, Card, Fill, Foot, Ico, Mark, nth, Row, RwScreen, Stack } from "../rw";
import { Bad } from "./me/look";

export function Away({ client, until, onBack }: { client: Client; until: number; onBack: () => void }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clock = awayClock(until, now);
  useEffect(() => {
    const tick = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);
  useEffect(() => { if (clock.over) onBack(); }, [clock.over]); // eslint-disable-line react-hooks/exhaustive-deps

  function back() {
    if (busy) return;
    setBusy(true);
    setError(null);
    client.comeBack().then(onBack, (e: Error) => { setError(failedLine(e)); setBusy(false); });
  }

  return (
    <RwScreen name="away" title={label("app.away.title")} aside={null}>
      <header className="rw-top"><Mark size={40} /><p className="rw-h2">{brand.name}</p></header>
      <Fill mid>
        <div className="rw-me-away">
          <Card className="rw-me-gone rw-rise">
            <span className="rw-hero rw-pop" aria-hidden="true"><span className="rw-me-turn"><Ico name="hourglass" size={44} /></span></span>
            <h1 className="rw-h1">{say("app.away.title")}</h1>
            <p className="rw-lead" data-testid="away-line">{say("app.away.sub", { time: clock.time })}</p>
          </Card>
          <Card className="rw-rise" style={nth(1)}>
            <Stack gap={8} center><p className="rw-lbl">{say("app.away.until")}</p><p className="rw-me-num" data-testid="away-until">{clock.time}</p></Stack>
            <div className="rw-me-rows">
              <Row icon="phrase" title={say("app.away.phrases")} value={say("app.away.phrases_down")} />
              <Row icon="talks" title={say("app.away.talks")} value={say("app.away.talks_wait")} />
            </div>
          </Card>
        </div>
        <Bad error={error} />
      </Fill>
      <Foot col><Button icon="refresh" wait={busy} onClick={back} data-testid="away-return">{say("app.away.back")}</Button></Foot>
    </RwScreen>
  );
}
