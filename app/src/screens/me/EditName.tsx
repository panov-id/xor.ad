// The redesign's me-name and me-age (T-090.10; newdesign4 127): the name with its counter, the age with − and +, what an edit goes through
// (the node's own limits), what neighbours see after a mutual like, Save. One page at two addresses: /me/name leads with what is seen,
// /me/age with the age large. The web's EditProfile through the same call (client.editProfile, one field a call, as the web sends them);
// the move into the 21+ band asks once more (me.band21). Testids: edit-name, edit-left, edit-age, edit-age-less, edit-age-more,
// edit-name-rule, edit-age-rule, edit-see, edit-save, error.
import { useState } from "react";
import type { Answer, Client } from "@sdk/client.ts";
import { graphemes } from "@sdk/limits.ts";
import { AGE_MIN, lettersLeft, NAME_MAX } from "@sdk/register.ts";
import { failedLine, label, say } from "../../i18n";
import { Button, Card, Field, Fill, Foot, Line, List, Round, Row, Say, Top } from "../../rw";
import { youngInTelegram } from "../../shell/telegram";
import { ADS_ON } from "../../shell/ads";
import { OfferRefusal } from "../offer-refusal";
import { offerKey } from "../offer-line";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { refusedStatus } from "./parts";

/** The node's top age (relay/node/src/routes/profile.ts AGE_MAX). */
export const AGE_TOP = 150;

/** A refused edit in words (web api/me.ts profileRefusal, without the moderation's own reasons). */
export function profileLine(answer: Answer<unknown>): string {
  const code = (answer.body as { error?: { code?: string } } | null)?.error?.code;
  if (code === "name_frozen") return say("profile.nameFrozen");
  if (code === "age_step_down") return say("profile.ageDown");
  if (code === "age_step_up") return say("profile.ageStepUp");
  if (code === "age_year_lock") return say("profile.ageYearLock");
  if (code === "rate_limited") return say("profile.patchDay", { n: String(Math.min(24, Math.max(1, Math.ceil((answer.retryAfter ?? 86400) / 3600)))) });
  return refusedStatus(answer.status);
}

export function EditName({ client, name: was, age: wasAge, at = "name", onDone, onBack }: { client: Client; name: string; age: number; at?: "name" | "age"; onDone: () => void; onBack: () => void }) {
  const [name, setName] = useState(was);
  const [age, setAge] = useState(wasAge);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const nameChanged = name.trim() !== "" && name.trim() !== was;
  const youngHere = youngInTelegram(age);   // Telegram is 18+ (owner 05.11): under 18 cannot be saved there, and the page says why
  const ageChanged = age !== wasAge && !youngHere;
  const crossesUp = ageChanged && wasAge <= 20 && age >= 21;
  async function send() {
    setBusy(true);
    setRefused(null);
    setOffer(false);
    try {
      for (const patch of [nameChanged ? { name: name.trim() } : null, ageChanged ? { age } : null]) {
        if (!patch) continue;
        const answer = await client.editProfile(patch);
        if (answer.status !== 200 && answer.status !== 202) {
          const key = offerKey(answer, ADS_ON);   // a link or a phone in the name: the words by the ads flag, and the offer button
          setOffer(key !== null);
          setRefused(key ? say(key) : profileLine(answer));
          return;
        }
      }
      onDone();
    } catch (e) {
      setRefused(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  const press = () => {
    if (busy || (!nameChanged && !ageChanged)) return;
    if (crossesUp && !asking) return setAsking(true);
    setAsking(false);
    void send();
  };
  const step = (by: number) => { setAge((a) => Math.min(AGE_TOP, Math.max(AGE_MIN, a + by))); setAsking(false); };
  const big = at === "age", title = say("app.me.name_title");
  const see = (
    <Card className="rw-rise" data-testid="edit-see">
      <p className="rw-lbl">{say("app.me.see_title")}</p><Say size={big ? undefined : "xl"}>{`${name.trim() || was}, ${age}`}</Say><p className="rw-sub">{say("app.me.see_line")}</p>
    </Card>
  );
  const less = <Round icon="back" label={say("app.me.age_less")} onClick={() => step(-1)} data-testid="edit-age-less" />;
  const more = <Round icon="chev" label={say("app.me.age_more")} onClick={() => step(1)} data-testid="edit-age-more" />;
  return (
    <MeScreen name="edit-name" title={title} data-at={at}>
      <Top title={title} onBack={onBack} backTestid="edit-name-back" col>
        <MeHelp title={title} lines={[["hourglass", say("app.me.rule_name")], ["clock", say("app.me.rule_patch")], ["eye", say("app.me.foot")]]} />
      </Top>
      <Fill mid col>
        {!big && see}
        <Field label={say("app.reg.name")} value={name} onChange={(v) => setName(graphemes(v, NAME_MAX))} autoComplete="off" spellCheck={false}
          count={<span aria-live="polite" data-testid="edit-left">{say("app.reg.left", { n: lettersLeft(name), max: NAME_MAX })}</span>} data-testid="edit-name" />
        <p className="rw-lbl">{say("app.reg.age")}</p>
        {big
          ? <Card on><Line role="group" aria-label={say("app.reg.age")}>{less}<p className="rw-me-num rw-grow" aria-live="polite" data-testid="edit-age"><span key={age} className="rw-me-tick rw-pop">{age}</span></p>{more}</Line></Card>
          : <Line role="group" aria-label={say("app.reg.age")}>{less}<p className="rw-fld rw-me-age rw-grow" aria-live="polite" data-testid="edit-age">{age}</p>{more}</Line>}
        <List>
          <Row icon="hourglass" title={say("app.me.rule_name")} data-testid="edit-name-rule" />
          <Row icon="clock" title={say("app.me.rule_patch")} data-testid="edit-age-rule" />
        </List>
        {big && see}
        <Bad error={youngHere ? say("app.telegram.young") : refused} />
        {offer && refused && <OfferRefusal ads={ADS_ON} />}
      </Fill>
      <Foot col><Button icon="check" wait={busy} off={!nameChanged && !ageChanged} onClick={press} data-testid="edit-save">{asking ? say("me.band21") : label("me.save")}</Button></Foot>
    </MeScreen>
  );
}
