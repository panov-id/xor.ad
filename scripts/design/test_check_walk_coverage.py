import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

CHECK = Path(__file__).resolve().parent / "check-walk-coverage.py"
REAL = Path(__file__).resolve().parents[2]
WIDTHS = (390, 820, 1440, 1920)

ROUTER = '''export const ROUTES: Record<At, string> = {
  splash: "/",
  feed: "/feed",
  "spot-gone": "/",
};
'''
SCREEN = '''export const A = () => <main data-screen="a" data-state={mine ? "mine" : "open"} />;
export const B = () => <main data-screen="b" data-state={page?.state ?? "loading"} />;
export const C = () => <main data-screen="c" data-state="lang" />;
'''
# id, at, states
MAP = [
    ("splash", "splash", "C.tsx:lang"),
    ("feed", "feed", ""),
    ("gone", "spot-gone", ""),
    ("a-mine", "", "A.tsx:mine"),
    ("a-open", "", "A.tsx:open"),
    ("b", "", "B.tsx:loading;B.tsx:*"),
]


def csv_text(rows):
    return "id,route,component,source,file_line,at,states\n" + "".join("%s,/,X,own,x:1,%s,%s\n" % r for r in rows)


class T(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.root = Path(self.td.name) / "repo"
        (self.root / "docs/design").mkdir(parents=True)
        (self.root / "app/src/screens").mkdir(parents=True)
        (self.root / "app/src/router.ts").write_text(ROUTER, encoding="utf-8")
        for name in ("A", "B", "C"):
            (self.root / "app/src/screens" / (name + ".tsx")).write_text(
                "\n".join(l for l in SCREEN.splitlines() if "export const %s " % name in l) + "\n", encoding="utf-8")
        (self.root / "app/src/screens/D.test.tsx").write_text('<i data-state="only-in-test" />\n', encoding="utf-8")
        self.write_map(MAP)
        self.frames = Path(self.td.name) / "walk"
        self.frames.mkdir()
        for r in MAP:
            for w in WIDTHS:   # one id with the node- prefix, as a frame of a node screen
                (self.frames / ("%s%s-%d.png" % ("node-" if r[0] == "feed" else "", r[0], w))).write_bytes(b"\x89PNG")

    def tearDown(self):
        self.td.cleanup()

    def write_map(self, rows):
        (self.root / "docs/design/app-screen-map.csv").write_text(csv_text(rows), encoding="utf-8")

    def run_check(self, root=None, frames=None):
        p = subprocess.run([sys.executable, str(CHECK), str(frames or self.frames), "--root", str(root or self.root)], capture_output=True, text=True)
        return p.returncode, p.stdout + p.stderr

    def red(self, needle, **kw):
        rc, out = self.run_check(**kw)
        self.assertEqual(rc, 1, out)
        self.assertIn(needle, out)

    def test_green_on_the_full_set(self):
        rc, out = self.run_check()
        self.assertEqual(rc, 0, out)
        self.assertIn("green", out)

    def test_red_when_a_frame_is_gone(self):
        (self.frames / "node-feed-1440.png").unlink()
        self.red("id feed: frames 390,820,1920")

    def test_red_when_an_id_has_no_frames(self):
        for w in WIDTHS:
            (self.frames / ("a-open-%d.png" % w)).unlink()
        self.red("id a-open: frames none")

    def test_red_when_a_route_leaves_the_map(self):
        self.write_map([r for r in MAP if r[0] != "gone"])
        self.red("route spot-gone")

    def test_red_when_a_state_leaves_the_map(self):
        self.write_map([r if r[0] != "a-mine" else ("a-mine", "", "") for r in MAP])
        self.red("data-state A.tsx:mine")

    def test_red_when_a_dynamic_state_is_not_mapped(self):
        self.write_map([r if r[0] != "b" else ("b", "", "B.tsx:loading") for r in MAP])
        self.red("data-state B.tsx:*")

    def test_red_when_the_code_gets_a_state_the_map_lacks(self):
        (self.root / "app/src/screens/E.tsx").write_text('<main data-state="new-one" />\n', encoding="utf-8")
        self.red("data-state E.tsx:new-one")

    def test_red_when_the_map_names_a_dead_state_or_route(self):
        self.write_map(MAP + [("ghost", "nowhere", "Z.tsx:x")])
        for w in WIDTHS:
            (self.frames / ("ghost-%d.png" % w)).write_bytes(b"\x89PNG")
        rc, out = self.run_check()
        self.assertEqual(rc, 1, out)
        self.assertIn("nowhere is not a key of ROUTES", out)
        self.assertIn("Z.tsx:x is not a data-state", out)

    def test_a_test_file_is_not_a_screen(self):
        rc, out = self.run_check()
        self.assertNotIn("only-in-test", out)

    def test_reads_the_real_router(self):
        sys.path.insert(0, str(CHECK.parent))
        import importlib.util
        spec = importlib.util.spec_from_file_location("cwc", CHECK)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        keys = mod.routes_keys(REAL)
        self.assertGreaterEqual(len(keys), 30, keys)
        self.assertIn("spot-poster", keys)
        tokens = mod.state_tokens(REAL)
        self.assertIn("Splash.tsx:lang", tokens)
        self.assertIn("Chat.tsx:*", tokens)
        self.assertIn("LostOpen.tsx:mine", tokens)


if __name__ == "__main__":
    unittest.main()
