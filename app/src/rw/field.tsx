// The redesign's field and tick. The input is a real one: its keyboard, paste and autofill are the browser's.
import { type ComponentProps, type ReactNode, useId } from "react";
import { Ico } from "./icons";

type Data = { [data: `data-${string}`]: string | number | undefined };
type Common = {
  /** the word over the field; `quiet`: kept for a screen reader alone */
  label: string; quiet?: boolean; value: string; onChange: (v: string) => void;
  /** «9 / 24» */
  count?: ReactNode;
  /** a line under the field; `bad`: what is wrong, said at once */
  hint?: ReactNode; bad?: ReactNode;
};

function Around({ id, label, quiet, count, hint, bad, box, inside }: Pick<Common, "label" | "quiet" | "count" | "hint" | "bad"> & { id: string; box: ReactNode; inside?: ReactNode }) {
  return (
    <div className="rw-field">
      <label htmlFor={id} className={quiet ? "sr-only" : "rw-lbl"}>{label}</label>
      <div className="rw-fld" data-bad={bad ? "" : undefined}>
        {box}
        {(count !== undefined || inside) && <div className="rw-line">{count !== undefined && <span className="rw-lbl rw-end">{count}</span>}{inside}</div>}
      </div>
      {bad ? <p id={`${id}-n`} className="rw-bad" role="alert">{bad}</p> : hint ? <p id={`${id}-n`} className="rw-sub">{hint}</p> : null}
    </div>
  );
}

/** One line. `icon` before the text, `side` after it (a round button, a unit). */
export function Field({ label, quiet, value, onChange, count, hint, bad, icon, side, ...rest }: Common & { icon?: string; side?: ReactNode } & Omit<ComponentProps<"input">, "value" | "onChange"> & Data) {
  const own = useId(), id = rest.id ?? own;
  return (
    <Around {...{ label, quiet, count, hint, bad, id }} inside={side} box={<>
      {icon && <Ico name={icon} />}
      <input type="text" {...rest} id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={bad ? true : undefined} aria-describedby={bad || hint ? `${id}-n` : rest["aria-describedby"]} />
    </>} />
  );
}

/** A phrase, a letter to support: large, in the serif, the count under the text. `side`: what stands beside the count. */
export function Area({ label, quiet, value, onChange, count, hint, bad, side, ...rest }: Common & { side?: ReactNode } & Omit<ComponentProps<"textarea">, "value" | "onChange"> & Data) {
  const own = useId(), id = rest.id ?? own;
  return (
    <Around {...{ label, quiet, count, hint, bad, id }} inside={side} box={
      <textarea {...rest} id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={bad ? true : undefined} aria-describedby={bad || hint ? `${id}-n` : rest["aria-describedby"]} />
    } />
  );
}

/** A tick with its words (they may hold links). */
export function Check({ checked, onChange, children, ...rest }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode } & Omit<ComponentProps<"input">, "checked" | "onChange" | "type"> & Data) {
  return (
    <label className="rw-check">
      <input {...rest} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="rw-box" aria-hidden="true"><Ico name="check" size={16} line={5} /></span>
      <span className="rw-grow">{children}</span>
    </label>
  );
}
