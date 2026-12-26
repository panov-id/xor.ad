// What the screens that open from "Me" still share with others: the pane flag, the error line and the bare refusal.
import { createContext } from "react";
import { say } from "../../i18n";

// desktop_1440 6-me: a sub-page inside Me's right pane; Me already stands beside the rail, so the pane draws none
export const InPane = createContext(false);

/** The error line under a form (the node's refusal in words). */
export const ErrorLine = ({ text }: { text: string | null }) => (text ? <p className="rw-bad" role="alert" data-testid="error">{text}</p> : null);

/** The node's refusal with no words of its own: its status. */
export const refusedStatus = (status: number): string => say("web.refused.status", { status });
