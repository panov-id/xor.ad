// The conversation's «…» (prototype ids chat-more, chat-fade, chat-end-confirm): a bottom sheet of six tiles, three
// over three (fade, game, safety code / new keys, end, block; the last two on the danger ground). The fade tile opens
// the span's four choices in the same sheet (chat-fade); end and block ask once more on a screen of their own
// (chat-end-confirm: the hero, the words, cancel and confirm at the foot), as the web's ChatActions did in the sheet.
// The web's testids: chat-actions, chat-menu, span, span-10/30/60/260, game-toggle, show-safety, rekey-ask, end,
// block, end-confirm, block-confirm; new ones: menu-close, menu-cancel, menu-back.
import { createContext, type ReactNode, useState } from "react";
import { SPANS, type Span } from "@platform/chat/span.ts";
import { label, say } from "../i18n";
import { MenuTile, SpanTile, SpanTileOn } from "../nd4/screens/chat-parts.gen";
import { ChatEndConfirmScreen } from "../nd4/screens/chat-end-confirm.gen";
import { ChatFadeScreen } from "../nd4/screens/chat-fade.gen";
import { ChatMoreScreen } from "../nd4/screens/chat-more.gen";
import { ConfirmDanger } from "../nd4/screens/confirm.gen";
import { NdIcon } from "../shell/NdIcon";
import { spanWord } from "./chat-logic";

export type MenuStep = "menu" | "span" | "end" | "block";

export interface MenuActions {
  onClose: () => void;
  onSpan: (span: Span) => void;
  onGame: () => void;
  onSafety: () => void;
  onRekey: () => void;
  onEnd: () => void;
  onBlock: () => void;
}

/** What the conversation lends to the screens that open over it (the game's, chat-game.tsx): the element they are
 * drawn into (inside the conversation's own frame) and its bar (back, the person, the ring, «…»). Lives here, which
 * both files import. */
export interface OverlayHost { el: HTMLElement | null; /** the frame draws RailTablet at its left (ChatPane, tablet, frame "screen"): a game page leaves it room */ rail?: boolean; bar: (onBack: () => void, backLabel: string, own: boolean) => ReactNode }
export const OverlayCtx = createContext<OverlayHost | null>(null);

function Pick({ icon, c, text, danger, testid, onOpen, disabled }:
  { icon: string; c: 1 | 2 | 3 | 4 | 5 | 6; text: string; danger?: boolean; testid: string; onOpen: () => void; disabled?: boolean }) {
  return <MenuTile id={testid} mark={<span className="k-badge" data-c={c} data-danger={danger ? "" : undefined} aria-hidden="true"><NdIcon name={icon} /></span>} text={text} off={disabled || undefined} onOpen={disabled ? undefined : onOpen} />;
}

export function ChatMenu({ span, busy, waitingForPeer, initial = "menu", actions }:
  { span: Span; busy: boolean; waitingForPeer: boolean; initial?: MenuStep; actions: MenuActions }) {
  const [step, setStep] = useState<MenuStep>(initial);
  const confirming = step === "end" || step === "block";
  return (
    <div className="k-chm" data-testid="chat-actions" data-step={step}>
      {step === "menu" && (
        // docs/newdesign4 screen 116 (family chat-more): the scrim and the box are the archive's, the six tiles the app's
        <ChatMoreScreen onClose={actions.onClose} closeLabel={say("common.back")} title={label("app.chat.menu_title")}
          row1={<>
            <Pick icon="clock" c={5} text={say("app.chat.fade_after")} testid="span" onOpen={() => setStep("span")} />
            <Pick icon="g-chess" c={1} text={say("app.chat.game")} testid="game-toggle" onOpen={actions.onGame} />
            <Pick icon="shield" c={5} text={say("app.chat.safety")} testid="show-safety" onOpen={actions.onSafety} />
          </>}
          row2={<>
            <Pick icon="keys" c={3} text={say("app.chat.new_keys")} testid="rekey-ask" onOpen={actions.onRekey} disabled={busy || waitingForPeer} />
            <Pick icon="close" c={1} text={say("app.chat.end")} danger testid="end" onOpen={() => setStep("end")} />
            <Pick icon="block" c={5} text={say("app.chat.block")} danger testid="block" onOpen={() => setStep("block")} />
          </>} />
      )}
      {step === "span" && (
        // screen 117 (family chat-fade): the four spans in the archive's box
        <ChatFadeScreen onClose={actions.onClose} closeLabel={say("common.back")} title={label("app.chat.fade_after")} lead={say("app.chat.span_lead")}
          tiles={SPANS.map((s) => {
            const w = spanWord(s);
            const pick = busy ? undefined : () => { actions.onSpan(s); setStep("menu"); };
            return s === span
              ? <SpanTileOn key={s} id={`span-${s}`} text={say(w.key, w.values)} on onOpen={pick} />
              : <SpanTile key={s} id={`span-${s}`} text={say(w.key, w.values)} on={false} onOpen={pick} />;
          })} />
      )}
      {confirming && (
        <main className="k-screen k-chm-screen" data-screen={`chat-${step}-confirm`} role="dialog" aria-modal="true" aria-labelledby="chm-title">
          <div className="k-col">
            {/* screen 123 (family chat-end-confirm): the frame and the back are the archive's, the body is confirm.gen.tsx's */}
            <ChatEndConfirmScreen backLabel={say("common.back")} onBack={() => setStep("menu")} body={
              <ConfirmDanger id={`${step}-confirm-body`} mark={<NdIcon name={step === "end" ? "close" : "block"} />} title={<span id="chm-title">{label(step === "end" ? "app.chat.end_ask" : "app.chat.block_ask")}</span>}
                lead={say(step === "end" ? "app.chat.end_lead" : "app.chat.block_lead")} price={null}
                cancelId="menu-cancel" cancelText={say("app.chat.cancel")} onCancel={() => setStep("menu")}
                okId={`${step}-confirm`} okText={say(step === "end" ? "app.chat.end" : "app.chat.block")} okMark={<NdIcon name={step === "end" ? "close" : "block"} />}
                onOk={step === "end" ? actions.onEnd : actions.onBlock} busy={busy} />} />
          </div>
        </main>
      )}
    </div>
  );
}
