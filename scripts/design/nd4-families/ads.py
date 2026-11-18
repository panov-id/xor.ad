# Zone «9 · Реклама» (docs/newdesign4/inventory.csv 264..283): the slot the ad screens add to their base screen. Runs inside nd4-extract.py
# with its names. The ad screens differ from each other only in the slot's words, its box (width, height) and where it stands; the box is
# the archive's own, taken from screen 269 as is and parametrised by the spec the app gives (p.ad: shell/ads-logic.ts AD_SLOTS), so one
# family draws all sixteen; the app places it. With no p.ad (the flag off) it draws nothing. 263's AdSlot (render_ad) keeps its 100% width.
#   264 tables list, 265 while you wait, 266 after a game, 268 empty panel, 269 no tables, 270 no talks, 273 talk missed, 274 dead link,
#   275 hour limit, 276 waiting for a reply, 278 me bottom, 279 puzzle solved, 280 game lost, 281 watching, 282 rules, 283 sidebar (laptop).

AD_BOX_AT = 269
_AD_BOX_RX = r'<div class="rise" data-ad="[^"]*" style="[^"]*">(?:<span[^>]*>[^<]*</span>){3}</div>'

FAMILIES["ad-box"] = {
    "base": AD_BOX_AT,
    "props": "{ ad?: { id: string; title: string; place: string; size: string; height: string; width: string } }",
    "sub": [
        (r'^[\s\S]*?(' + _AD_BOX_RX + r')[\s\S]*$', r'<>⟪ad⟫\1⟪/⟫</>'),
        (r'data-ad="[^"]*"', 'data-ad="⟦p.ad.id⟧"'),
        (r'width:100%;height:\d+px;', 'width:⟦p.ad.width⟧;max-width:100%;height:⟦p.ad.height⟧;'),
        (r'>Ad slot<', '>⟦p.ad.title⟧<'),
        (r'(font:600 12\.5px Golos Text;color:#2a2926">)[^<]*<', r'\1⟦p.ad.place⟧<'),
        (r'(font:500 11\.5px Golos Text;color:#6f685d">)[^<]*<', r'\1⟦p.ad.size⟧<'),
    ],
}
