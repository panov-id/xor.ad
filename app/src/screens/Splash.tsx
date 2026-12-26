// The splash (T-090, docs/design/canvas/redesign/src/entry.html splash, splash-lang): the name card with the drifting icons, «share», Terms ·
// Privacy · version; under it (at 1440 beside it) the language and «continue». The paper code and moving here live on register-1. The
// language button opens the list in place. Testids: start, lang-open, lang, lang-<code>.
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { brand } from "@brand";
import { documentAddress } from "@sdk/legal.ts";
import { version } from "../../package.json";
import { keep, LANG, nameOf, say } from "../i18n";
import { Button, Card, cx, Fill, Foot, Form, Halves, Ico, Mark, nth, RwScreen, Stack } from "../rw";
import { LangList } from "./LangList";
import { ENTRY_FLOATS } from "./entry-floats";
import { BASE } from "../base";
import { flee, shareSplash } from "./splash-logic";

/** The name card: the mark, the name, the line, the drifting icons, «share», Terms · Privacy · version. `at`: the whole screen (the
 *  splash, loading), the side of the form from 820, or the door of the PIN on a phone, where the PIN's dots stand under the line
 *  (`children`). `corner`: a button in the top right. `bare`: no «share», no Terms · Privacy (loading). */
export function NameCard({ at = "whole", line, children, corner, bare }: { at?: "whole" | "side" | "door"; line?: ReactNode; children?: ReactNode; corner?: ReactNode; bare?: boolean } = {}) {
  const panel = useRef<HTMLElement>(null);
  const icons = () => [...(panel.current?.querySelectorAll<HTMLElement>(".rw-entry-float") ?? [])];
  const away = (x: number, y: number) => {
    const b = panel.current?.getBoundingClientRect();
    if (!b) return;
    for (const e of icons()) {
      const r = e.getBoundingClientRect();
      const was = (v: string) => parseFloat(e.style.getPropertyValue(v)) || 0;
      const { px, py } = flee(r.left + r.width / 2 - was("--px"), r.top + r.height / 2 - was("--py"), r.width / 2, x, y, b);
      e.style.setProperty("--px", `${px}px`); e.style.setProperty("--py", `${py}px`);
    }
  };
  const rest = () => icons().forEach((e) => { e.style.removeProperty("--px"); e.style.removeProperty("--py"); });
  const hop = (e: HTMLElement) => { delete e.dataset.hop; void e.offsetWidth; e.dataset.hop = ""; try { navigator.vibrate?.(8); } catch { /* no vibration */ } };
  // SCREENS_spec §1: «share» is always there; a browser with no share sheet copies the address instead
  const [said, setSaid] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = (text: string) => { clearTimeout(timer.current); setSaid(text); timer.current = setTimeout(() => setSaid(""), 5000); };
  const share = async () => {
    setSaid("");
    const r = await shareSplash({
      origin: location.origin, base: BASE, title: brand.name,
      share: typeof navigator.share === "function" ? (d) => navigator.share(d) : undefined,
      clipboard: navigator.clipboard,
    });
    if (r.kind === "copied") tell(say("web.ui.copied"));
    else if (r.kind === "manual") tell(r.url);
  };
  const side = at === "side", mark = <Mark size={side ? 80 : at === "door" ? 72 : 88} />;
  return (
    <section ref={panel} className="rw-hello" data-at={at} onPointerMove={(e) => away(e.clientX, e.clientY)} onPointerLeave={rest}>
      {ENTRY_FLOATS.map((f, d) => {
        const [x, y] = at === "door" ? f.door : f.at, [tx, ty] = side ? f.side : f.at;
        return (
          <span key={f.icon} className="rw-float rw-entry-float" data-accent={f.acc ? "" : undefined} aria-hidden="true" onPointerDown={(e) => hop(e.currentTarget)}
            style={{ "--x": `${x}%`, "--y": `${y}%`, "--tx": `${tx}%`, "--ty": `${ty}%`, "--r": `${f.r}deg`, "--d": d } as CSSProperties}>
            <Ico name={f.icon} size={30} />
          </span>
        );
      })}
      {corner && <div className="rw-entry-corner">{corner}</div>}
      <div className="rw-hello-name">
        {side ? mark : <span className="rw-pop">{mark}</span>}
        <p className={cx("rw-word", !side && "rw-rise")}>{brand.name}</p>
        {line === undefined ? <p className={cx("rw-sub rw-entry-tag", !side && "rw-rise")} style={nth(1)}>{say("app.splash.line")}</p> : line}
        {children}
      </div>
      {!bare && (
        <button type="button" className="rw-round" aria-label={say("app.splash.share", { name: brand.name })} onClick={() => void share()} data-testid="splash-share">
          <svg className="rw-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        </button>
      )}
      {!bare && said && <p className="rw-entry-said" role="status" data-testid="splash-share-said">{said}</p>}
      {!bare && (
        <div className="rw-entry-legal">
          <a className="rw-link" href={documentAddress(brand.host, "terms")} target="_blank" rel="noopener noreferrer" data-testid="splash-terms">{say("app.splash.terms")}</a>
          <span aria-hidden="true">·</span>
          <a className="rw-link" href={documentAddress(brand.host, "privacy")} target="_blank" rel="noopener noreferrer" data-testid="splash-privacy">{say("app.splash.privacy")}</a>
          <span aria-hidden="true">·</span>
          <span>v {version}</span>
        </div>
      )}
    </section>
  );
}

export function Splash({ onStart }: { onStart: () => void }) {
  const [choosing, setChoosing] = useState(false);
  if (choosing) {
    return (
      <RwScreen key="lang" name="splash" title={say("web.lang.title")} aside={null} className="rw-entry" data-state="lang">
        <Fill mid>
          <Card className="rw-entry-tongue rw-rise">
            <h1 className="rw-h1">{say("web.lang.title")}</h1>
            <LangList current={LANG} testid="lang" onPick={(lang) => { if (keep(lang)) setChoosing(false); }} />
          </Card>
        </Fill>
      </RwScreen>
    );
  }
  return (
    <RwScreen key="splash" name="splash" title={say("app.splash.welcome")} aside={null} className="rw-entry">
      <Halves>
        <NameCard />
        <Form className="rw-entry-form rw-entry-low">
          <Stack gap={8} className="rw-no-phone rw-entry-welcome">
            <h1 className="rw-h1">{say("app.splash.welcome")}</h1>
            <p className="rw-sub">{say("app.splash.welcome_1")}<br />{say("app.splash.welcome_2")}</p>
          </Stack>
          <Foot>
            <Button kind="soft" fit icon="lang" aria-label={say("web.lang.title")} onClick={() => setChoosing(true)} data-testid="lang-open">{nameOf(LANG)}<Ico name="down" size={16} /></Button>
            <Button onClick={() => { keep(LANG); onStart(); }} data-testid="start">{say("web.offer.continue")}</Button>
          </Foot>
        </Form>
      </Halves>
    </RwScreen>
  );
}
