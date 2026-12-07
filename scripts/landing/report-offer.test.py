"""kind=offer on the report page shows its own text, not the general phrase (T-011.12).
Source: sosed.place/landing/report.html (xor.ad/sosed.place is a symlink to the sosed.place repo)."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "sosed.place" / "landing" / "report.html").read_text(encoding="utf-8")
GENERAL = "If a business refused a discount it published, complain from the offer."


class ReportOffer(unittest.TestCase):
    def test_offer_note_exists_with_own_text(self):
        m = re.search(r'<div[^>]*id="offerNote"[^>]*>(.*?)</div>', HTML, re.S)
        self.assertIsNotNone(m, "no element id=offerNote with the text for kind=offer")
        text = re.sub(r"<[^>]+>", " ", m.group(1))
        text = " ".join(text.split())
        self.assertGreater(len(text), 40, "offerNote is empty or too short")
        self.assertNotIn(GENERAL, text, "offerNote repeats the general phrase")
        self.assertIn("promised", text)

    def test_offer_note_hidden_until_kind_offer(self):
        self.assertRegex(HTML, r'id="offerNote"[^>]*\bhidden\b|\bhidden\b[^>]*id="offerNote"')
        self.assertIn('getElementById("offerNote")', HTML)
        self.assertRegex(HTML, r'\.hidden\s*=\s*\w+\.value\s*!==\s*"offer"')

    def test_prefilled_kind_offer_selects_it(self):
        self.assertIn('<option value="offer">', HTML)
        self.assertIn('asked.get("kind")', HTML)


if __name__ == "__main__":
    unittest.main()
