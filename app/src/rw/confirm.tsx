// Asked before what cannot be taken back: the sign, the question, what it costs, two answers. The middle and the foot of a screen or a
// sheet; the props are those the archive's confirm family had.
import type { ReactNode } from "react";
import { Button } from "./buttons";
import { Fill, Foot, Stack } from "./screen";

type Ask = { id: string; mark: ReactNode; title: ReactNode; lead: ReactNode; price?: ReactNode; cancelId: string; cancelText: string; onCancel: () => void; okId: string; okText: string; okMark?: ReactNode; onOk: () => void; busy?: boolean };

function Confirm({ danger, ...p }: Ask & { danger: boolean }) {
  return (
    <>
      <Fill mid col data-testid={p.id}>
        <Stack gap={16} center>
          <span className="rw-orb rw-pop rw-ask" data-size="l" data-ask={danger ? "" : undefined} aria-hidden="true">{p.mark}</span>
          <h2 className="rw-h1">{p.title}</h2>
          <p className="rw-lead">{p.lead}</p>
          {p.price && <p className="rw-sub">{p.price}</p>}
        </Stack>
      </Fill>
      <Foot col>
        <Button kind="soft" onClick={p.onCancel} data-testid={p.cancelId}>{p.cancelText}</Button>
        <Button kind={danger ? "danger" : "main"} off={p.busy} onClick={p.onOk} data-testid={p.okId}>{p.okMark}{p.okText}</Button>
      </Foot>
    </>
  );
}
/** What cannot be undone: the answer is an outline. */
export const ConfirmDanger = (p: Ask) => <Confirm danger {...p} />;
/** What only costs something (a move passed): the answer is filled. */
export const ConfirmPlain = (p: Ask) => <Confirm danger={false} {...p} />;
