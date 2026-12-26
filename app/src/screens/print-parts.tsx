// The printed sheets of the redesign (T-090.9): the poster of a spot and the flyer of a lost notice, their QR code, the photo picked for them.
// Nothing here asks the node for anything: the photo is drawn from memory and never leaves the device.
import type { CSSProperties, ReactNode } from "react";
import { say } from "../i18n";
import { Ico } from "../rw";

/** The dark modules of a code on white, whatever the theme. */
export function QrCode({ size, d, testid }: { size: number; d: string; testid: string }) {
  return (
    <svg className="rw-spots-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR" shapeRendering="crispEdges" data-testid={testid}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}

/** A sheet drawn `width` wide on the screen; tokens/layout.css prints it alone, grown by `zoom` to the paper's width. */
export function Paper({ testid, width, zoom, wide, children }: { testid: "poster" | "flyer"; width: number; zoom: number; wide: "phone" | "tablet" | "laptop"; children: ReactNode }) {
  return <div className="rw-spots-paper rw-rise" data-testid={testid} data-wide={wide} style={{ width, [`--${testid}-print-zoom`]: String(zoom) } as CSSProperties}>{children}</div>;
}
/** The photo stays on the device: what is said of it and the way to pick a file (never sent, drawn from memory). */
export function PhotoPick({ testid, picked, onPick }: { testid: "poster" | "flyer"; picked: boolean; onPick: (url: string) => void }) {
  return (
    <div className="rw-fld rw-spots-photo-pick rw-rise" style={{ "--d": 1 } as CSSProperties}>
      <Ico name="lock" size={24} />
      <p className="rw-h3 rw-grow" data-testid={`${testid}-photo-note`}>{say("app.flyer.photo_note")}</p>
      <label className="rw-chip rw-spots-act" data-testid={`${testid}-photo`}>
        {say(picked ? "app.flyer.photo_change" : "app.flyer.photo_add")}
        <input type="file" accept="image/*" className="sr-only" data-testid={`${testid}-photo-input`}
          onChange={(e) => { const f = e.target.files?.[0]; if (f && f.type.startsWith("image/")) onPick(URL.createObjectURL(f)); }} />
      </label>
    </div>
  );
}
