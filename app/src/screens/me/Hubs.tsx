// The hubs' titles on "Me" and the security page, the redesign's me-hub-security (T-090.10; newdesign4 131). The old tile hubs are gone
// (owner 18.11.2026: the profile hub was the old markup «Back» landed on after a theme pick).
import { AWAY_ORDER } from "@sdk/limits.ts";
import { brand } from "@brand";
import { LANG, label, say } from "../../i18n";
import { type ReactNode, useEffect, useState } from "react";
import { Fill, Ico, nth, Row, Top } from "../../rw";
import { readRecord } from "../../vault";
import { MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { codeMadeText } from "./me-logic";

export type Hub = "profile" | "visibility" | "security";
export type Go = (sub: "name" | "age" | "theme" | "lang" | "filter" | "hidden" | "blocked" | "pin" | "reissue" | "reset" | "legal") => void;

/** The title of a hub and of its tile on Me (the prototype's: profile, visibility, safety), and the line under it on Me. */
export const hubTitle = (hub: Hub): string => say(`app.me.hub_${hub}`);
export const hubSub = (hub: Hub): string => say(`app.me.hub_${hub}_sub`);

export const awayValue = (): string => AWAY_ORDER.map((s) => say(`app.stepaway.${s}`)).join(" · ");
/** The three documents in one line, for the rows that open them. */
export const legalValue = (): string => ["terms", "privacy", "guidelines"].map((d, i) => { const word = say(`app.legal.${d}`); return i ? word.toLocaleLowerCase(LANG) : word; }).join(", ");

/** PIN, paper code, move, «How sosed keeps you safe» (opens the documents) and «Start over». The paper code's date is the device's
 * record's codeAt (vault.ts: set at the issue and at a reissue); read async, and blank until it is read or where the record has none. */
export function SecurityPage({ onGo, onMove, onBack }: { onGo: Go; onMove: () => void; onBack: () => void }) {
  const blank = "\u00a0";
  const [codeAt, setCodeAt] = useState<number | undefined>(undefined);
  useEffect(() => {
    let live = true;
    readRecord().then((record) => { if (live) setCodeAt(record?.codeAt); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const codeDate = codeMadeText(LANG, codeAt, (date) => say("app.me.code_made", { date })) || blank;
  const title = hubTitle("security");
  const opt = (d: number, icon: string, testid: string, name: ReactNode, note: ReactNode, onClick: () => void) => (
    <Row card go className="rw-rise" style={nth(d)} icon={<Ico name={icon} size={32} />} title={name} note={note} onClick={onClick} data-testid={testid} />
  );
  return (
    <MeScreen name="me-hub-security" title={title}>
      <Top title={title} onBack={onBack} backTestid="me-security-back" col>
        <MeHelp title={title} lines={[["lock", say("app.reg.pin_sub")], ["paper", say("app.reg.paper_sub")], ["move", say("app.move.head_line")]]} />
      </Top>
      <Fill mid col className="rw-me-opts rw-me-even">
        {opt(0, "lock", "me-pin", label("pin.item"), say("rw.me.pin_opens"), () => onGo("pin"))}
        {opt(1, "paper", "me-reissue", label("reissue.item"), <>{say("app.reg.paper_sub")}<span className="rw-me-line" data-testid="me-code-made">{codeDate}</span></>, () => onGo("reissue"))}
        {opt(2, "move", "me-move", label("move.item"), say("app.move.head_line"), onMove)}
        {opt(3, "shield", "me-safe", <span data-testid="me-safe-text">{say("rw.me.safe", { name: brand.name })}</span>, legalValue(), () => onGo("legal"))}
        {opt(4, "trash", "me-reset", <span className="rw-ink">{label("reset.item")}</span>, <span data-testid="me-reset-note">{say("app.me.reset_note")}</span>, () => onGo("reset"))}
      </Fill>
    </MeScreen>
  );
}
