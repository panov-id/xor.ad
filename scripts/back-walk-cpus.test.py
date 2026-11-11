#!/usr/bin/env python3
"""Every heavy container of scripts/back-walk.sh runs with --cpus (owner complaint 10.11: the walk ate the box).
The set is read from the script: each `docker run` (backslash-continued lines joined) that is not an alpine chown one-shot.
Usage: back-walk-cpus.test.py [path-to-back-walk.sh]. Prints "capped N of M"."""
import pathlib, re, sys

path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).with_name("back-walk.sh")
src = re.sub(r"\\\n", " ", path.read_text())
runs = [l.strip() for l in src.splitlines() if re.match(r"\s*docker run\b", l)]
heavy = [l for l in runs if not re.search(r"alpine:\S+ chown", l)]
uncapped = [l for l in heavy if not re.search(r"--cpus=\d", l)]
print(f"back-walk containers capped: {len(heavy) - len(uncapped)} of {len(heavy)}")
if len(heavy) < 3:
    sys.exit(f"FAIL: expected build, serve and browser containers, found {len(heavy)}: the parser no longer sees them")
if uncapped:
    sys.exit("FAIL: uncapped container in back-walk.sh: " + uncapped[0][:120])
print("OK")
