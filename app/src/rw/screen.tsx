// A screen of the redesign: the pattern and the light behind, the menu, the pane, the side panel of 1440.
import { type ComponentProps, type ReactNode, useContext } from "react";
import { label } from "../i18n";
import { Covered, useBeside } from "../shell/pane";
import { Screen } from "../shell/Screen";
import type { Tab } from "../shell/TabBar";
import { useMinWidth } from "../shell/useMinWidth";
import { Round } from "./buttons";
import { Menu } from "./menu";

export type Data = { [data: `data-${string}`]: string | undefined };
/** class names put together; an empty one is dropped */
export const cx = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");
type Box = ComponentProps<"div"> & Data;

/**
 * <main data-screen=name>. `tab`: the menu with this section lit; `sub`: a screen inside the section (menu.tsx). No `tab`: no menu (the entry,
 * a link from outside). `aside`: the panel of 1440 alone, not mounted below it. Left out, the shell's own stands there (the talks beside the
 * feed, shell/App.tsx); null: none. `asideSide="start"`: between the menu and the pane («Me», an open talk). `asideLabel` names it aloud.
 */
export function RwScreen({ name, title, className, tab, sub, onTab, aside, asideSide, asideLabel, hidden, children, ...data }: {
  name: string; title: string; className?: string; tab?: Tab; sub?: boolean; onTab?: (tab: Tab) => void;
  aside?: ReactNode; asideSide?: "start" | "end"; asideLabel?: string; inert?: boolean; hidden?: boolean; children: ReactNode;
} & Data) {
  const covered = useContext(Covered), desk = useMinWidth("--bp-desktop"), beside = useBeside(covered);
  const side = covered || !desk ? null : aside === undefined ? beside?.inside : aside;
  return (
    <Screen name={name} title={title} className={cx("rw-screen", className)} hidden={hidden || covered || undefined} {...data}>
      <div className="rw-frame">
        {tab && !covered && <Menu tab={tab} sub={sub} onTab={onTab} />}
        <div className="rw-pane">{children}</div>
        {side && <aside className="rw-aside" data-side={asideSide === "start" ? "start" : undefined} aria-label={asideLabel ?? (aside === undefined ? beside?.label : undefined)}>{side}</aside>}
      </div>
    </Screen>
  );
}

/** The head: back (or close), the title, a line under it, the round buttons at the right (children). `title` may be left out: then no h1. */
export function Top({ title, note, big, onBack, backIcon = "back", backLabel, backTestid = "back", col, children }: {
  title?: ReactNode; note?: ReactNode; big?: boolean; onBack?: () => void; backIcon?: "back" | "close"; backLabel?: string; backTestid?: string; col?: boolean; children?: ReactNode;
}) {
  return (
    <header className={cx("rw-top", col && "rw-col")}>
      {onBack && <Round icon={backIcon} label={backLabel ?? label(backIcon === "close" ? "common.close" : "common.back")} onClick={onBack} data-testid={backTestid} />}
      <div className="rw-grow">
        {title !== undefined && <h1 className={big ? "rw-h1" : "rw-h2"}>{title}</h1>}
        {note !== undefined && <div className="rw-sub">{note}</div>}
      </div>
      {children}
    </header>
  );
}

/** The part that scrolls. `mid`: little content stands in the middle of the height. `col`: one column of 560 from 820. */
export function Fill({ mid, col, className, ...rest }: Box & { mid?: boolean; col?: boolean }) {
  return <div className={cx("rw-fill", col && "rw-col", className)} data-mid={mid ? "" : undefined} {...rest} />;
}

/** The buttons at the bottom. `rows`: one under another (long words, three buttons). */
export function Foot({ rows, col, className, ...rest }: Box & { rows?: boolean; col?: boolean }) {
  return <div className={cx("rw-foot", col && "rw-col", className)} data-rows={rows ? "" : undefined} {...rest} />;
}

export function Stack({ gap, center, col, className, ...rest }: Box & { gap?: 8 | 12 | 16 | 24; center?: boolean; col?: boolean }) {
  return <div className={cx("rw-stack", center && "rw-center", col && "rw-col", className)} data-gap={gap} {...rest} />;
}
export function Line({ gap, wrap, className, ...rest }: Box & { gap?: 8 | 12; wrap?: boolean }) {
  return <div className={cx("rw-line", className)} data-gap={gap} data-wrap={wrap ? "" : undefined} {...rest} />;
}
/** Two columns from 820, one on a phone. */
export function Two({ className, ...rest }: Box) {
  return <div className={cx("rw-two", className)} {...rest} />;
}
/** Two halves of the screen: under one another on a phone and a tablet, side by side at 1440. A child <Form> keeps the form's width there. */
export function Halves({ mid, className, ...rest }: Box & { mid?: boolean }) {
  return <div className={cx("rw-halves", className)} data-mid={mid ? "" : undefined} {...rest} />;
}
export function Form({ className, ...rest }: Box) {
  return <div className={cx("rw-form", className)} {...rest} />;
}
