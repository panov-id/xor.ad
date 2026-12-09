// newdesign4 127 me-profile (kypros-*.html, generated: me-profile*.gen.tsx at 390/820/1440): the name with its counter, the age
// with − and +, what an edit goes through (the node's own limits), what neighbours see after a mutual like, Save. The web's
// EditProfile through the same call (client.editProfile, one field a call, as the web sends them); the move into the 21+ band
// asks once more (me.band21). Testids: edit-name, edit-left, edit-age, edit-age-less, edit-age-more, edit-save, error.
import { useContext, useState } from "react";
import type { Answer, Client } from "@sdk/client.ts";
import { graphemes } from "@sdk/limits.ts";
import { AGE_MIN, lettersLeft, NAME_MAX } from "@sdk/register.ts";
import { failedLine, label, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeProfileScreen } from "../../nd4/screens/me-profile.gen";
import { MeProfileScreenLaptop } from "../../nd4/screens/me-profile-laptop.gen";
import { MeProfileScreenTablet } from "../../nd4/screens/me-profile-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { youngInTelegram } from "../../shell/telegram";
import { ADS_ON } from "../../shell/ads";
import { OfferRefusal } from "../offer-refusal";
import { offerKey } from "../offer-line";
import { InPane, refusedStatus } from "./parts";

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

export function EditName({ client, name: was, age: wasAge, onDone, onBack }: { client: Client; name: string; age: number; onDone: () => void; onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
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
  const Screen = wide === "laptop" ? MeProfileScreenLaptop : wide === "tablet" ? MeProfileScreenTablet : MeProfileScreen;
  return (
    <main className="k-screen nd-screen" data-screen="edit-name" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={label("common.back")} backId="edit-name-back" onBack={onBack} title={say("app.me.name_title")}
        nameLabel={say("app.reg.name")} name={name} onName={(e) => setName(graphemes(e.target.value, NAME_MAX))} nameMax={NAME_MAX}
        left={say("app.reg.left", { n: lettersLeft(name), max: NAME_MAX })}
        ageLabel={say("app.reg.age")} age={String(age)} lessLabel={say("app.me.age_less")} onLess={() => step(-1)} moreLabel={say("app.me.age_more")} onMore={() => step(1)}
        nameRule={say("app.me.rule_name")} ageRule={say("app.me.rule_patch")}
        seeTitle={say("app.me.see_title")} seeName={`${name.trim() || was}, ${age}`} seeLine={say("app.me.see_line")}
        error={youngHere ? say("app.telegram.young") : refused ?? undefined}
        saveText={asking ? say("me.band21") : label("me.save")} saveOff={busy || (!nameChanged && !ageChanged)} onSave={press} />
      {offer && refused && <OfferRefusal ads={ADS_ON} />}
    </main>
  );
}
