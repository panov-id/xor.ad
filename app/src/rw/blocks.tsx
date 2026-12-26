// What the redesign's screens are made of: the card, the list and its rows, the tiles, the marks, a talk's lines, the name card.
import { Children, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { brand } from "@brand";
import { useMinWidth } from "../shell/useMinWidth";
import { FLOATS } from "../screens/splash-art.gen";
import { Ico } from "./icons";

type Data = { [data: `data-${string}`]: string | number | undefined };
const cls = (own: string, more?: string) => (more ? `${own} ${more}` : own);
/** the order of entry for class rw-rise: `<Card className="rw-rise" style={nth(2)}>` */
export const nth = (d: number): CSSProperties => ({ "--d": d }) as CSSProperties;

export function Card({ on, className, ...rest }: ComponentProps<"div"> & Data & { on?: boolean }) {
  return <div {...rest} className={cls("rw-card", className)} data-on={on ? "" : undefined} />;
}

export function List({ className, ...rest }: ComponentProps<"div"> & Data) {
  return <div {...rest} className={cls("rw-list", className)} />;
}

/**
 * A row of a <List>; `card`: a row that is a card of its own. With onClick it is a button (and shows «›» if `go`), without it plain text.
 * `on` given: a switch (role=switch) and its position. `value`: the word at the right. `end`: anything else there.
 */
export function Row({ icon, title, note, value, end, go, on, card, tone, className, onClick, ...rest }: Omit<ComponentProps<"button">, "title" | "value"> & Data & {
  icon?: string | ReactNode; title: ReactNode; note?: ReactNode; value?: ReactNode; end?: ReactNode; go?: boolean; on?: boolean; card?: boolean; tone?: "danger";
}) {
  const body = (
    <>
      {typeof icon === "string" ? <Ico name={icon} size={24} /> : icon}
      <span className="rw-grow">{title}{note !== undefined && <small>{note}</small>}</span>
      {value !== undefined && <span className="rw-row-value">{value}</span>}
      {end}
      {on !== undefined && <span className="rw-switch" aria-hidden="true" />}
      {go && <Ico name="chev" size={18} />}
    </>
  );
  const look = { className: cls("rw-row", className), "data-card": card ? "" : undefined, "data-tone": tone };
  if (!onClick) return <div {...look} style={rest.style} id={rest.id} data-testid={rest["data-testid"]}>{body}</div>;
  return <button type="button" {...(on === undefined ? {} : { role: "switch", "aria-checked": on })} {...rest} {...look} onClick={onClick}>{body}</button>;
}

/** Tiles in columns of unequal heights: 2 on a phone, 3 from 820 (`columns` for another count). The order goes across: 1, 2, 3, then the next row. */
export function Tiles({ columns, children, ...rest }: { columns?: number; children: ReactNode } & Data) {
  const wide = useMinWidth("--bp-tablet");
  const n = columns ?? (wide ? 3 : 2), all = Children.toArray(children);
  return (
    <div className="rw-tiles" {...rest}>
      {Array.from({ length: n }, (_, c) => <div key={c} className="rw-tiles-col">{all.filter((_, i) => i % n === c)}</div>)}
    </div>
  );
}
/** A tile: with onClick a button. `size` of its phrase: l short, m, s long (<Say size>). */
export function Tile({ on, className, onClick, ...rest }: ComponentProps<"button"> & Data & { on?: boolean }) {
  const look = { className: cls("rw-tile", className), "data-on": on ? "" : undefined };
  if (onClick) return <button type="button" {...rest} {...look} onClick={onClick} />;
  return <div {...look} style={rest.style} data-testid={rest["data-testid"]}>{rest.children}</div>;
}
export function TileFoot({ likes, liked, children }: { likes?: ReactNode; liked?: boolean; children?: ReactNode }) {
  return (
    <span className="rw-tile-foot">
      {children}
      {likes !== undefined && <span className="rw-likes" data-on={liked ? "" : undefined}><Ico name="hand" size={20} />{likes}</span>}
    </span>
  );
}

/** A square of a menu («Me», a talk's menu): the icon, the word, a line under. `pick`: one of many to choose (a game), centred. */
export function Square({ icon, title, note, pick, on, tone, className, iconSize = pick ? 44 : 24, ...rest }: Omit<ComponentProps<"button">, "title"> & Data & {
  icon?: string; title: ReactNode; note?: ReactNode; pick?: boolean; on?: boolean; tone?: "danger"; iconSize?: number;
}) {
  return (
    <button type="button" aria-pressed={pick ? !!on : undefined} {...rest} className={cls("rw-square", className)} data-pick={pick ? "" : undefined} data-tone={tone}>
      {icon && <Ico name={icon} size={iconSize} />}<span>{title}</span>{note !== undefined && <small>{note}</small>}
    </button>
  );
}
export function Squares({ className, ...rest }: ComponentProps<"div"> & Data) {
  return <div {...rest} className={cls("rw-squares", className)} />;
}

/** Someone's words, in the serif. */
export function Say({ size, className, ...rest }: ComponentProps<"p"> & Data & { size?: "xl" | "l" | "m" | "s" }) {
  return <p {...rest} className={cls("rw-say", className)} data-size={size} />;
}
/** The size of a phrase in a tile by its length (the feed's steps: up to 40 signs, up to 100, longer). */
export const saySize = (text: string): "l" | "m" | "s" => { const n = [...text].length; return n <= 40 ? "l" : n <= 100 ? "m" : "s"; };

/** The round sign over a title. orb: pale, for a state or a question (`ask`: with an outline); hero: filled, a joy (both said yes, done). */
export function Orb({ icon, hero, ask, big, wave }: { icon: string; hero?: boolean; ask?: boolean; big?: boolean; wave?: boolean }) {
  const pic = <Ico name={icon} size={big ? 48 : 40} />;
  return <span className={`${hero ? "rw-hero" : "rw-orb"} rw-pop`} data-ask={ask ? "" : undefined} data-size={big ? "l" : undefined} aria-hidden="true">{wave ? <span className="rw-wave">{pic}</span> : pic}</span>;
}
/** A person's circle with the first letter, or an icon. */
export function Face({ icon, children }: { icon?: string; children?: ReactNode }) {
  return <span className="rw-face" aria-hidden="true">{icon ? <Ico name={icon} /> : children}</span>;
}
export function Badge({ icon, tone, children }: { icon?: string; tone?: "quiet"; children: ReactNode }) {
  return <span className="rw-badge" data-tone={tone}>{icon && <Ico name={icon} size={16} />}{children}</span>;
}
export function Count({ children, ...rest }: { children: ReactNode } & Data) {
  return <span className="rw-count" {...rest}>{children}</span>;
}
export function Notice({ icon = "info", role = "status", children, ...rest }: { icon?: string; role?: "status" | "alert" | "note"; children: ReactNode } & Data) {
  return <div className="rw-notice" role={role} {...rest}><Ico name={icon} size={24} /><div className="rw-grow">{children}</div></div>;
}
export function Stat({ value, children, ...rest }: { value: ReactNode; children: ReactNode } & Data) {
  return <p className="rw-stat" {...rest}><b>{value}</b>{children}</p>;
}
/** A group of a code (paper, move, safety): `n` over its signs; `on`: being typed; `shut`: not asked. */
export function Group({ n, on, shut, children, ...rest }: { n?: ReactNode; on?: boolean; shut?: boolean; children: ReactNode } & Data) {
  return <div className="rw-group" data-on={on ? "" : undefined} data-shut={shut ? "" : undefined} {...rest}>{n !== undefined && <small>{n}</small>}{children}</div>;
}

/** What is left of a life, 0…1, and its words («гаснет через 2 ч»). `wide`: the track takes the free width. */
export function Life({ left, wide, children, ...rest }: { left: number; wide?: boolean; children?: ReactNode } & Data) {
  return <span className="rw-life" data-wide={wide ? "" : undefined} {...rest}><i aria-hidden="true" style={{ "--left": Math.min(1, Math.max(0, left)) } as CSSProperties} />{children}</span>;
}
/** The step one is on, from 1; `label`: «шаг 1 из 3»; without it the dots are for the eye alone (the words stand beside them). */
export function Steps({ now, of, label }: { now: number; of: number; label?: string }) {
  return <span className="rw-steps" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{Array.from({ length: of }, (_, i) => <i key={i} data-was={i + 1 < now ? "" : undefined} data-now={i + 1 === now ? "" : undefined} />)}</span>;
}

export function Bubble({ mine, className, ...rest }: ComponentProps<"div"> & Data & { mine?: boolean }) {
  return <div {...rest} className={cls("rw-bub", className)} data-mine={mine ? "" : undefined} />;
}
/** Three dots; `label` is read aloud («Нино пишет»). */
export function Typing({ label }: { label: string }) {
  return <span className="rw-typing" role="img" aria-label={label}><i /><i /><i /></span>;
}

/** The brand's mark in the theme's accent (the drawing of screens/Splash.tsx Mark). */
export function Mark({ size = 80 }: { size?: number }) {
  return (
    <svg className="rw-ico" width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <circle cx="48" cy="48" r="46" fill="var(--accent)" />
      <g transform="translate(17,18) scale(0.86)">
        <path d="M48 6 V18 M42 8 L54 4" fill="none" stroke="var(--on-accent)" strokeWidth="3" strokeLinecap="round" />
        <path d="M10 18 H62 V56 H30 L18 66 V56 H10 Z" fill="var(--on-accent)" />
        {[25, 40].flatMap((y) => [17, 32, 47].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" fill="var(--accent)" />))}
      </g>
    </svg>
  );
}
/** The name card with the drifting icons (entry, move, the cabinet's sign-in): the mark, the word, `line`; children under them (the PIN's dots), `foot` at its bottom edge. */
export function Hello({ line, foot, className, children, ...rest }: ComponentProps<"section"> & Data & { line?: ReactNode; foot?: ReactNode }) {
  return (
    <section {...rest} className={cls("rw-hello", className)}>
      {FLOATS.map((f) => (
        <span key={f.d} className="rw-float" data-accent={f.acc ? "" : undefined} aria-hidden="true"
          style={{ "--x": `${f.x}%`, "--y": `${f.y}%`, "--tx": `${f.tx}%`, "--ty": `${f.ty}%`, "--r": `${f.r}deg`, "--d": f.d } as CSSProperties}>
          <svg className="rw-ico" width={30} height={30} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: f.svg }} />
        </span>
      ))}
      <div className="rw-hello-name">
        <span className="rw-pop"><Mark /></span>
        <p className="rw-word">{brand.name}</p>
        {line !== undefined && <p className="rw-lead">{line}</p>}
        {children}
      </div>
      {foot}
    </section>
  );
}
