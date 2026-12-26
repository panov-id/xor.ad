// The conversation's «…» (redesign, talks.html chat-more, chat-span, chat-end-confirm, chat-block-confirm): a sheet of six squares (fade, game,
// safety code, new keys, end, block; the last two outlined), a window in the middle from 820. The fade square opens the span's four
// choices in the same sheet; end and block ask once more on a page of their own over the talk (rw/confirm.tsx).
// The web's testids: chat-actions, chat-menu, span, span-10/30/60/260, game-toggle, show-safety, rekey-ask, end,
// block, end-confirm, block-confirm; new ones: menu-close, menu-cancel, menu-back.
import { createContext, type ReactNode, useEffect, useRef, useState } from "react";
import { SPANS, type Span } from "@platform/chat/span.ts";
import { label, say } from "../i18n";
import { Ico, Seg, Sheet, Square, Squares, Stack, Top, nth } from "../rw";
import { ConfirmDanger } from "../rw/confirm";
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
export interface OverlayHost { el: HTMLElement | null; /** opens the talk's «…» */ onMore: () => void; /** the talk is a screen of its own beside the tablet's rail: a game's page has its own head there */ rail?: boolean; bar: (onBack: () => void, backLabel: string, own: boolean) => ReactNode }
export const OverlayCtx = createContext<OverlayHost | null>(null);

/** One of the menu's six squares; `n` is its place in the entry. */
function Pick({ icon, text, danger, testid, onOpen, disabled, n }: { icon: string; text: string; danger?: boolean; testid: string; onOpen: () => void; disabled?: boolean; n: number }) {
  return <Square icon={icon} iconSize={26} title={text} tone={danger ? "danger" : undefined} disabled={disabled} onClick={onOpen} className="rw-rise" style={nth(n)} data-testid={testid} />;
}

export function ChatMenu({ span, busy, waitingForPeer, initial = "menu", actions }:
  { span: Span; busy: boolean; waitingForPeer: boolean; initial?: MenuStep; actions: MenuActions }) {
  const [step, setStep] = useState<MenuStep>(initial);
  if (step === "end" || step === "block") return <Sure step={step} busy={busy} onCancel={() => setStep("menu")} onOk={step === "end" ? actions.onEnd : actions.onBlock} />;
  return (
    <Sheet title={label(step === "menu" ? "app.chat.menu_title" : "app.chat.fade_after")} onClose={actions.onClose} closeTestid="menu-close">
      <div className="rw-talks-menu" data-testid="chat-actions" data-step={step}>
        {step === "menu" ? (
          <Squares className="rw-talks-acts" data-testid="chat-menu">
            <Pick n={0} icon="clock" text={say("app.chat.fade_after")} testid="span" onOpen={() => setStep("span")} />
            <Pick n={1} icon="dice" text={say("app.chat.game")} testid="game-toggle" onOpen={actions.onGame} />
            <Pick n={2} icon="shield" text={say("app.chat.safety")} testid="show-safety" onOpen={actions.onSafety} />
            <Pick n={3} icon="keys" text={say("app.chat.new_keys")} testid="rekey-ask" onOpen={actions.onRekey} disabled={busy || waitingForPeer} />
            <Pick n={4} icon="close" text={say("app.chat.end")} danger testid="end" onOpen={() => setStep("end")} />
            <Pick n={5} icon="block" text={say("app.chat.block")} danger testid="block" onOpen={() => setStep("block")} />
          </Squares>
        ) : (
          <Stack gap={16} data-testid="chat-menu">
            <p className="rw-lead">{say("app.chat.span_lead")}</p>
            <Seg label={label("app.chat.fade_after")} value={span} onPick={(s) => { actions.onSpan(s); setStep("menu"); }}
              choices={SPANS.map((s) => { const w = spanWord(s); return { value: s, label: say(w.key, w.values), testid: `span-${s}`, off: busy }; })} />
          </Stack>
        )}
      </div>
    </Sheet>
  );
}

/** «End the talk?», «Block?»: a page of its own over the talk, inside its frame; the focus goes to it. */
function Sure({ step, busy, onCancel, onOk }: { step: "end" | "block"; busy: boolean; onCancel: () => void; onOk: () => void }) {
  const page = useRef<HTMLElement>(null);
  useEffect(() => { page.current?.focus({ preventScroll: true }); }, []);
  const icon = step === "end" ? "close" : "block";
  return (
    <section ref={page} className="rw-talks-page" data-screen={`chat-${step}-confirm`} role="dialog" aria-modal="true" aria-labelledby="chm-title" tabIndex={-1}>
      <div className="rw-talks-deep" data-testid="chat-actions" data-step={step}>
        <Top onBack={onCancel} backTestid="menu-back" />
        <ConfirmDanger id={`${step}-confirm-body`} mark={<Ico name={icon} size={48} />} title={<span id="chm-title">{label(step === "end" ? "app.chat.end_ask" : "app.chat.block_ask")}</span>}
          lead={say(step === "end" ? "app.chat.end_lead" : "app.chat.block_lead")}
          cancelId="menu-cancel" cancelText={say("app.chat.cancel")} onCancel={onCancel}
          okId={`${step}-confirm`} okText={say(step === "end" ? "app.chat.end" : "app.chat.block")} okMark={<Ico name={icon} size={20} />} onOk={onOk} busy={busy} />
      </div>
    </section>
  );
}
