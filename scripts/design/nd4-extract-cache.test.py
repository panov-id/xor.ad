#!/usr/bin/env python3
"""The memoized tag_decls / tag_skeleton of nd4-extract.py (13.11.2026: --check spent minutes re-parsing the same tags).
Checks: every tag of the phone archive gives the same answer cached and uncached (N of M), a cached call hits the cache,
and tag_decls hands out a fresh dict each call, so a caller that edits it cannot spoil the next one.
Usage: python3 -I scripts/design/nd4-extract-cache.test.py"""
import importlib.util
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("nd4x", here / "nd4-extract.py")
X = importlib.util.module_from_spec(spec)
spec.loader.exec_module(X)

failed = 0


def check(name, ok, detail=""):
    global failed
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f": {detail}"))
    failed += not ok


for fn in (X._tag_decls, X.tag_skeleton):
    check(f"{fn.__name__} is memoized", hasattr(fn, "cache_info"), "no lru_cache on it")

all_tags = sorted({t for b in X.blocks(X.BASE_FILE) for t in X.tags(b) if t.startswith("<")})
same = sum(1 for t in all_tags
           if dict(X._tag_decls.__wrapped__(t)) == X.tag_decls(t) and X.tag_skeleton.__wrapped__(t) == X.tag_skeleton(t))
check(f"cached = uncached on archive tags ({same} of {len(all_tags)})", same == len(all_tags) and len(all_tags) > 100,
      f"{len(all_tags) - same} differ")

t = next(t for t in all_tags if X.tag_decls(t))
hits = X._tag_decls.cache_info().hits
a = X.tag_decls(t)
check("second call hits the cache", X._tag_decls.cache_info().hits > hits)
a["poison"] = "x"
check("tag_decls returns a fresh dict (an edit does not leak)", "poison" not in X.tag_decls(t))

# color_table on disk: a stored table reads back equal, and a changed archive file misses the cache.
import tempfile
X.CACHE_DIR = pathlib.Path(tempfile.mkdtemp())
calls = []
real = X.color_table
X.color_table = lambda nums, device="phone": calls.append(1) or {"#fff": {("t", "day"): "#000", ("t", "night"): "#111"}}
first = X.color_table_cached([1], "phone")
again = X.color_table_cached([1], "phone")
check("disk cache: second call reads the file, table equal", len(calls) == 1 and first == again, f"calls {len(calls)}")
X.color_table_cached([1, 2], "phone")
check("disk cache: other screens miss the cache", len(calls) == 2, f"calls {len(calls)}")
f = X.SCREENS / "kypros-phone.html"
orig_read = pathlib.Path.read_bytes
pathlib.Path.read_bytes = lambda p: orig_read(p) + (b"x" if p == f else b"")
X.color_table_cached([1], "phone")
pathlib.Path.read_bytes = orig_read
check("disk cache: a changed archive file misses the cache", len(calls) == 3, f"calls {len(calls)}")
X.color_table = real

# walk_places on disk: what comes back from the file equals a fresh walk (screens 1-3 of every width, N of M places).
for device in X.ALL_DEVICES:
    X._walked.clear()
    fresh = X._walk_places([1, 2, 3], device)
    X.walk_places([1, 2, 3], device)
    X._walked.clear()
    back = X.walk_places([1, 2, 3], device)
    same = sum(1 for a, b in zip(fresh, back) if a == b)
    check(f"walk cache {device}: read back = fresh ({same} of {len(fresh)} places)",
          same == len(fresh) == len(back) and len(fresh) > 0 and any(X.CACHE_DIR.glob(f"walk-{device}-*.json")),
          f"{len(back)} back")

print(f"{'FAIL' if failed else 'OK'}: {failed} failed")
sys.exit(1 if failed else 0)
