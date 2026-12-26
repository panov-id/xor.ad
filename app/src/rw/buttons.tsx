// The redesign's buttons and choices. Every other attribute (data-testid, aria-*, id, disabled) goes to the <button> as it is.
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { Ico } from "./icons";

type Btn = Omit<ComponentProps<"button">, "children"> & { [data: `data-${string}`]: string | number | undefined };
const cls = (own: string, more?: string) => (more ? `${own} ${more}` : own);

/**
 * main: the one filled button of a screen; soft: beside it; danger: what cannot be undone (an outline, never filled).
 * `wait`: the call is on its way (a spinner, taps do nothing). `off`: not yet possible, the button stays reachable and says so (aria-disabled).
 * `fit`: as wide as its words.
 */
export function Button({ kind = "main", icon, wait, off, fit, className, children, onClick, ...rest }: Btn & {
  kind?: "main" | "soft" | "danger"; icon?: string; wait?: boolean; off?: boolean; fit?: boolean; children: ReactNode;
}) {
  const held = wait || off;
  return (
    <button type="button" {...rest} className={cls("rw-btn", className)} data-kind={kind} data-fit={fit ? "" : undefined}
      aria-busy={wait || undefined} aria-disabled={held || rest["aria-disabled"]}
      onClick={(e: MouseEvent<HTMLButtonElement>) => { if (held) e.preventDefault(); else onClick?.(e); }}>
      {wait ? <span className="rw-spin"><Ico name="refresh" /></span> : icon && <Ico name={icon} />}
      {children}
    </button>
  );
}

/** A round button with an icon alone: `label` is its name. help: the outlined «?»; main: filled, 56 (send). */
export function Round({ icon, label, kind, size = 22, className, children, ...rest }: Btn & { icon?: string; label: string; kind?: "help" | "main"; size?: number; children?: ReactNode }) {
  return (
    <button type="button" {...rest} className={cls("rw-round", className)} data-kind={kind} aria-label={label}>
      {kind === "help" ? <span aria-hidden="true">?</span> : icon && <Ico name={icon} size={size} />}
      {children}
    </button>
  );
}

/** The round «say something» over a phone's list; from 820 the menu has it and this one is not shown. */
export function Fab({ icon = "write", ...rest }: Omit<Parameters<typeof Round>[0], "kind" | "size">) {
  return <Round {...rest} icon={icon} kind="main" size={28} className="rw-fab" />;
}

/** The pill of the head that says where one is («Тбилиси 1 км») and opens it. */
export function Place({ icon = "place", note, className, children, ...rest }: Btn & { icon?: string; note?: ReactNode; children: ReactNode }) {
  return (
    <button type="button" {...rest} className={cls("rw-place", className)}>
      <Ico name={icon} size={20} />
      <span>{children}{note !== undefined && <> <small>{note}</small></>}</span>
    </button>
  );
}

export type Choice<T extends string | number> = { value: T; label: ReactNode; icon?: string; testid?: string; off?: boolean };

/** One of a few (2–4), all in sight: the radius, the hours, «Фраза / Пропал / Нашёл» (`inline`: the icon beside the word). */
export function Seg<T extends string | number>({ label, value, choices, onPick, inline, testid }: {
  label: string; value: T | null; choices: Choice<T>[]; onPick: (v: T) => void; inline?: boolean; testid?: string;
}) {
  return (
    <div className="rw-seg" role="group" aria-label={label} data-inline={inline ? "" : undefined} data-testid={testid}>
      {choices.map((c) => (
        <button key={c.value} type="button" className="rw-seg-one" aria-pressed={c.value === value} disabled={c.off} data-testid={c.testid} onClick={() => onPick(c.value)}>
          {c.icon && <Ico name={c.icon} size={20} />}{c.label}
        </button>
      ))}
    </div>
  );
}

/** A small pill: with onClick a button (`on`: pressed), without it a plain mark. Many choices stand in <Chips>. */
export function Chip({ on, icon, className, children, onClick, ...rest }: Btn & { on?: boolean; icon?: string; children: ReactNode }) {
  const body = <>{icon && <Ico name={icon} size={18} />}{children}</>;
  if (!onClick) return <span className={cls("rw-chip", className)} data-on={on ? "" : undefined} data-testid={rest["data-testid"]}>{body}</span>;
  return <button type="button" aria-pressed={on} {...rest} className={cls("rw-chip", className)} onClick={onClick}>{body}</button>;
}
export function Chips({ label, children }: { label?: string; children: ReactNode }) {
  return <div className="rw-chips" role={label ? "group" : undefined} aria-label={label}>{children}</div>;
}
