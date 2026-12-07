// The hubs' titles on "Me" and the security page (newdesign4 131). The old tile hubs are gone (owner 18.11.2026: the profile hub
// was the old markup «Back» landed on after a theme pick).
import { AWAY_ORDER } from "@sdk/limits.ts";
import { LANG, label, say } from "../../i18n";
import { useContext, useEffect, useState } from "react";
import { useDrawing } from "../../nd4/drawing";
import { MeSecurityScreen } from "../../nd4/screens/me-security.gen";
import { MeSecurityScreenLaptop } from "../../nd4/screens/me-security-laptop.gen";
import { MeSecurityScreenTablet } from "../../nd4/screens/me-security-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { readRecord } from "../../vault";
import { codeMadeText } from "./me-logic";
import { InPane } from "./parts";

export type Hub = "profile" | "visibility" | "security";
export type Go = (sub: "name" | "age" | "theme" | "lang" | "filter" | "hidden" | "blocked" | "pin" | "reissue" | "reset" | "legal") => void;

/** The title of a hub and of its tile on Me (the prototype's: profile, visibility, safety), and the line under it on Me. */
export const hubTitle = (hub: Hub): string => say(`app.me.hub_${hub}`);
export const hubSub = (hub: Hub): string => say(`app.me.hub_${hub}_sub`);

export const awayValue = (): string => AWAY_ORDER.map((s) => say(`app.stepaway.${s}`)).join(" · ");

/** newdesign4 131 me-security (kypros-*.html, generated: me-security*.gen.tsx at 390/820/1440): PIN, paper code, move, «How sosed
 * keeps you safe» (opens the documents, 144) and «Start over». The paper code's date is the device's record's codeAt
 * (vault.ts: set at the issue and at a reissue); read async, and blank until it is read or where the record has none. */
export function SecurityPage({ onGo, onMove, onBack }: { onGo: Go; onMove: () => void; onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
  const Screen = wide === "laptop" ? MeSecurityScreenLaptop : wide === "tablet" ? MeSecurityScreenTablet : MeSecurityScreen;
  const blank = "\u00a0";
  const [codeAt, setCodeAt] = useState<number | undefined>(undefined);
  useEffect(() => {
    let live = true;
    readRecord().then((record) => { if (live) setCodeAt(record?.codeAt); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const codeDate = codeMadeText(LANG, codeAt, (date) => say("app.me.code_made", { date })) || blank;
  return (
    <main className="k-screen nd-screen" data-screen="me-hub-security" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={label("common.back")} backId="me-security-back" onBack={onBack} title={hubTitle("security")}
        onTile={{ pin: () => onGo("pin"), reissue: () => onGo("reissue"), move: onMove }}
        tileId={{ pin: "me-pin", reissue: "me-reissue", move: "me-move" }}
        tileText={{ pin: label("pin.item"), reissue: label("reissue.item"), move: label("move.item") }}
        tileValue={{ pin: blank, reissue: codeDate, move: blank }} dot={{ pin: false, reissue: false, move: false }}
        safeText={say("app.me.safe")} onSafe={() => onGo("legal")}
        resetText={label("reset.item")} resetNote={say("app.me.reset_note")} onReset={() => onGo("reset")} />
    </main>
  );
}
