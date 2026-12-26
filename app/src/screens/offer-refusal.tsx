// T-005.2.2: what stands under the node's refusal of a link or a phone (offer: true; the words are phrase.ts's, by the ads flag):
// the button «Make an offer» to the advertiser's cabinet, drawn only with ads on. Without ads nothing is drawn.
import { say } from "../i18n";
import { Ico } from "../rw";
import { cabinetAddress } from "./cabinet/parts";

export function OfferRefusal({ ads }: { ads: boolean }) {
  return (
    <>
      {ads && <a className="rw-btn" data-kind="soft" href={`https://${cabinetAddress()}`} target="_blank" rel="noopener" data-testid="offer-make">{say("app.compose.make_offer")}<Ico name="chev" size={20} /></a>}
    </>
  );
}
