// T-005.2.2: what stands under the node's refusal of a link or a phone (offer: true; the words are phrase.ts's, by the ads flag):
// the button «Make an offer» to the advertiser's cabinet, drawn only with ads on. Without ads nothing is drawn.
import { say } from "../i18n";
import { cabinetAddress } from "./cabinet/parts";

export function OfferRefusal({ ads }: { ads: boolean }) {
  return (
    <>
      {ads && <a className="k-btn" href={`https://${cabinetAddress()}`} target="_blank" rel="noopener" data-testid="offer-make">{say("app.compose.make_offer")}</a>}
    </>
  );
}
