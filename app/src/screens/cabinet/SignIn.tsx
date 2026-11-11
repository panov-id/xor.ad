// w4_cabinet-sign-in and w4_cabinet-sent: the way into the cabinet is only the link from the letter. The email, a
// contact for a new account (the web's cabinet, web/src/adv/Cabinet.tsx SignIn: a contact makes it signUp, none is
// signIn; the answer is the same either way), Get the link; then "Check your mail". The link that expired has no
// sheet yet: it is the sent screen's frame with the way to ask again.
import { useState } from "react";
import { signIn, signUp } from "@sdk/cabinet.ts";
import { say } from "../../i18n";
import { NdIcon } from "../../shell/NdIcon";
import { Field } from "../register-parts";
import { ErrorLine } from "../me/parts";
import type { ReactNode } from "react";
import { brand } from "@brand";
import { useDrawing } from "../../nd4/drawing";
import { useCard } from "../../nd4/panel";
import { CabSignInScreen } from "../../nd4/screens/cab-sign-in.gen";
import { CabSignInScreenTablet } from "../../nd4/screens/cab-sign-in-tablet.gen";
import { CabSignInScreenLaptop } from "../../nd4/screens/cab-sign-in-laptop.gen";
import { CabSentScreen } from "../../nd4/screens/cab-sent.gen";
import { CabSentScreenTablet } from "../../nd4/screens/cab-sent-tablet.gen";
import { CabSentScreenLaptop } from "../../nd4/screens/cab-sent-laptop.gen";
import { CabExpiredScreen } from "../../nd4/screens/cab-expired.gen";
import { CabExpiredScreenTablet } from "../../nd4/screens/cab-expired-tablet.gen";
import { CabExpiredScreenLaptop } from "../../nd4/screens/cab-expired-laptop.gen";

/** relay/node/src/lib/adv.ts LINK_TTL_MS: the sign-in link lives fifteen minutes. */
export const LINK_MINUTES = 15;

// the cabinet's strip (parts.tsx Strip) is the archive's mark and word on 148, drawn by the screen itself
export function SignIn({ onSent }: { strip?: ReactNode; onSent: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const ready = email.includes("@") && !busy;
  const drawing = useDrawing();
  const card = useCard();
  async function go() {
    if (!ready) return;
    setBusy(true);
    setRefused(null);
    try {
      const answer = contact.trim() ? await signUp(email.trim(), contact.trim()) : await signIn(email.trim());
      if (answer.status === 204) return onSent(email.trim());
      if (answer.status === 429) return setRefused(say("web.cabinet.tooMany", { n: answer.retryAfter ?? "?" }));
      setRefused(say("web.cabinet.notTaken", { status: answer.status }));
    } catch {
      setRefused(say("web.cabinet.notTaken", { status: 0 }));
    } finally {
      setBusy(false);
    }
  }
  // newdesign4 screen 148 from the archive at 390/820/1440; the link lives LINK_MINUTES (relay/node/src/lib/adv.ts LINK_TTL_MS)
  const Drawn = drawing === "laptop" ? CabSignInScreenLaptop : drawing === "tablet" ? CabSignInScreenTablet : CabSignInScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-sign-in" data-width={drawing} data-bare="">
      <Drawn card={card} mark={<NdIcon name="store" />} word={say("app.cabinet.word", { name: brand.name })} sub={say("app.cabinet.word_sub")}
        title={say("app.cabinet.sign_in")}
        email={<input className="k-tb-name-in" type="email" inputMode="email" autoComplete="email" aria-label={say("app.cabinet.email")}
          placeholder={say("app.cabinet.email")} value={email} onChange={(e) => setEmail(e.target.value)} data-testid="adv-email" />}
        contact={<label className="k-cab-contact"><input className="k-tb-name-in" autoComplete="off" aria-label={say("app.cabinet.contact")}
          placeholder={say("app.cabinet.contact")} value={contact} onChange={(e) => setContact(e.target.value)} data-testid="adv-contact" /></label>}
        how={say("app.cabinet.how")} howSub={say("app.cabinet.how_sub")} who={say("app.cabinet.who")}
        error={<ErrorLine text={refused} />} note={say("app.cabinet.link_note", { n: LINK_MINUTES })}
        sendText={say("app.cabinet.send_link")} shut={!ready} busy={busy} onSend={() => void go()} />
    </main>
  );
}

// newdesign4 screen 149 from the archive at 390/820/1440: the e-mail typed on 148 (none after a reload of /adv/sent: the
// tab keeps it in memory only), the link's LINK_MINUTES, and «Send again» with no clock: the node has no resend timer,
// only ceilings (relay/node/src/lib/adv.ts ADV_LINK_LIMITS); a request over them is refused on 148 with its wait.
export function Sent({ email, onAgain }: { strip?: ReactNode; email: string | null; onAgain: () => void }) {
  const drawing = useDrawing();
  const card = useCard();
  const Drawn = drawing === "laptop" ? CabSentScreenLaptop : drawing === "tablet" ? CabSentScreenTablet : CabSentScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-sent" data-width={drawing} data-bare="">
      <Drawn card={card} mark={<NdIcon name="store" />} word={say("app.cabinet.word", { name: brand.name })} sub={say("app.cabinet.word_sub")}
        title={say("app.cabinet.sent_title")}
        sentTo={email ? say("app.cabinet.sent_to", { email }) : say("app.cabinet.sent_to_none")}
        works={say("app.cabinet.sent_works", { n: LINK_MINUTES })}
        againText={say("app.cabinet.send_again")} onAgain={onAgain} />
    </main>
  );
}

// newdesign4 screen 150 from the archive at 390/820/1440: the link was old or used (401 on /adv/session); its minutes are
// LINK_MINUTES, «Send a new link» goes back to 148
export function Expired({ onAgain }: { strip?: ReactNode; onAgain: () => void }) {
  const drawing = useDrawing();
  const card = useCard();
  const Drawn = drawing === "laptop" ? CabExpiredScreenLaptop : drawing === "tablet" ? CabExpiredScreenTablet : CabExpiredScreen;
  return (
    <main className="k-screen nd-screen" data-screen="cabinet-expired" data-width={drawing} data-bare="">
      <Drawn card={card} mark={<NdIcon name="store" />} word={say("app.cabinet.word", { name: brand.name })} sub={say("app.cabinet.word_sub")}
        title={say("app.cabinet.expired_title")} note={say("app.cabinet.expired_works", { n: LINK_MINUTES })}
        again={say("app.cabinet.expired_fresh")} againText={say("app.cabinet.send_new")} onAgain={onAgain} />
    </main>
  );
}
