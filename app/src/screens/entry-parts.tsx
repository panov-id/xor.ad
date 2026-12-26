// What every screen of the entry stands in (T-090; docs/design/canvas/redesign/src/entry.html): the name card beside the form from 820,
// the form alone on a phone; the head with the step dots in the middle; the title with its two lines.
import type { ComponentProps, ReactNode } from "react";
import { say } from "../i18n";
import { type Data, Form, Halves, RwScreen, Stack, Steps, Top } from "../rw";
import { useMinWidth } from "../shell/useMinWidth";
import { NameCard } from "./Splash";

/** `step` names what the form shows: another one mounts the form anew, so its cards rise again. `low`: the form is as high as what it holds. */
export function Entry({ name, title, step, low, halves, form, children, ...data }: {
  name: string; title: string; step?: string; low?: boolean; halves?: ComponentProps<"div">; form?: Data; children: ReactNode;
} & Data) {
  const wide = useMinWidth("--bp-tablet");
  return (
    <RwScreen name={name} title={title} aside={null} className="rw-entry" {...data}>
      <Halves {...halves}>
        {wide && <NameCard at="side" />}
        <Form key={step ?? name} className={low ? "rw-entry-form rw-entry-low" : "rw-entry-form"} {...form}>{children}</Form>
      </Halves>
    </RwScreen>
  );
}

/** Back at the left, the dots in the middle of the form, `children` at the right. */
export function EntryTop({ onBack, backTestid, now, of, label, testid, children }: {
  onBack?: () => void; backTestid?: string; now?: number; of?: number; label?: string; testid?: string; children?: ReactNode;
}) {
  return (
    <Top onBack={onBack} backLabel={say("app.reg.back")} backTestid={backTestid}>
      {now !== undefined && of !== undefined && (
        <span className="rw-entry-dots" role="progressbar" aria-valuemin={1} aria-valuemax={of} aria-valuenow={now} aria-label={label} data-testid={testid}><Steps now={now} of={of} /></span>
      )}
      {children}
    </Top>
  );
}

/** The question of the step and what it means, a line under a line. */
export function Title({ children, note }: { children: ReactNode; note: ReactNode }) {
  return <Stack gap={8} className="rw-entry-title"><h1 className="rw-h1">{children}</h1><p className="rw-sub rw-entry-lines">{note}</p></Stack>;
}
