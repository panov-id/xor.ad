// The way into the cabinet is only the link from the letter. The email, a contact for a new account (the web's cabinet,
// web/src/adv/Cabinet.tsx SignIn: a contact makes it signUp, none is signIn; the answer is the same either way), «Send the link»;
// then «Check your mail». The link that expired: the same frame with the way to ask again. T-090.11, the sheet «cabinet» of
// docs/design/canvas/redesign/src/offers.html; the name card beside the form is the entry's (entry-parts.tsx).
import { type ReactNode, useState } from "react";
import { signIn, signUp } from "@sdk/cabinet.ts";
import { say } from "../../i18n";
import { Button, Card, Field, Fill, Foot, List, Orb, Row } from "../../rw";
import { Entry } from "../entry-parts";
import { Bad } from "../me/look";
import { CabName } from "./parts";

/** relay/node/src/lib/adv.ts LINK_TTL_MS: the sign-in link lives fifteen minutes. */
export const LINK_MINUTES = 15;

export function SignIn({ onSent }: { onSent: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const ready = email.includes("@") && !busy;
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
  return (
    <Entry name="cabinet-sign-in" title={say("app.cabinet.sign_title")}>
      <CabName />
      <Fill mid className="rw-offers-in">
        <h1 className="rw-word rw-offers-sign">{say("app.cabinet.sign_in")}</h1>
        <Field quiet label={say("app.cabinet.email")} placeholder={say("app.cabinet.email")} type="email" inputMode="email" autoComplete="email" value={email} onChange={setEmail} data-testid="adv-email" />
        <Field quiet label={say("app.cabinet.contact")} placeholder={say("app.cabinet.contact")} autoComplete="off" value={contact} onChange={setContact} data-testid="adv-contact" />
        <Bad error={refused} />
        <List className="rw-rise">
          <Row icon="link" title={say("app.cabinet.how")} note={say("app.cabinet.how_sub")} />
          <Row icon="store" title={say("app.cabinet.who")} />
        </List>
      </Fill>
      <p className="rw-sub rw-offers-mid">{say("app.cabinet.link_note", { n: LINK_MINUTES })}</p>
      <Foot className="rw-offers-send"><Button icon="link" wait={busy} off={!ready} onClick={() => void go()} data-testid="adv-send">{say("app.cabinet.send_link")}</Button></Foot>
    </Entry>
  );
}

/** What the cabinet answers in place of the form: the sign, the title, two lines, one button. */
function Said({ name, icon, title, lines, testid, children }: { name: string; icon: string; title: string; lines: string[]; testid: string; children: ReactNode }) {
  return (
    <Entry name={name} title={title}>
      <CabName />
      <Fill mid className="rw-offers-in">
        <Card className="rw-center rw-offers-said rw-rise" data-testid={testid}>
          <Orb icon={icon} />
          <h1 className="rw-h1">{title}</h1>
          {lines.map((line) => <p key={line} className="rw-lead">{line}</p>)}
        </Card>
      </Fill>
      <Foot className="rw-offers-send">{children}</Foot>
    </Entry>
  );
}

// The e-mail typed on the sign-in (none after a reload of /adv/sent: the tab keeps it in memory only), the link's LINK_MINUTES, and
// «Send again» with no clock: the node has no resend timer, only ceilings (relay/node/src/lib/adv.ts ADV_LINK_LIMITS); a request over
// them is refused on the sign-in with its wait.
export function Sent({ email, onAgain }: { email: string | null; onAgain: () => void }) {
  return (
    <Said name="cabinet-sent" icon="send" title={say("app.cabinet.sent_title")} testid="adv-sent"
      lines={[email ? say("app.cabinet.sent_to", { email }) : say("app.cabinet.sent_to_none"), say("app.cabinet.sent_works", { n: LINK_MINUTES })]}>
      <Button kind="soft" icon="refresh" onClick={onAgain} data-testid="adv-again">{say("app.cabinet.send_again")}</Button>
    </Said>
  );
}

// The link was old or used (401 on /adv/session); its minutes are LINK_MINUTES, «Send a new link» goes back to the sign-in
export function Expired({ onAgain }: { onAgain: () => void }) {
  return (
    <Said name="cabinet-expired" icon="link" title={say("app.cabinet.expired_title")} testid="adv-expired"
      lines={[say("app.cabinet.expired_works", { n: LINK_MINUTES }), say("app.cabinet.expired_fresh")]}>
      <Button icon="link" onClick={onAgain} data-testid="adv-again">{say("app.cabinet.send_new")}</Button>
    </Said>
  );
}
