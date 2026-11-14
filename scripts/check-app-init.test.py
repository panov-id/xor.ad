#!/usr/bin/env python3
"""Every container of scripts/check-app.sh runs with --init, and nd4-extract.py --check runs under timeout (13.11.2026:
without --init the command is PID 1, which ignores SIGTERM, so `timeout` and Ctrl-C left --check running and copies piled up).
The set is read from the script: each `docker run` anywhere in it (backslash-continued lines joined).
Usage: check-app-init.test.py [path-to-check-app.sh]. Prints "with --init N of M"."""
import pathlib, re, sys

path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).with_name("check-app.sh")
src = re.sub(r"\\\n", " ", path.read_text())
runs = [m.group(0) for m in re.finditer(r"docker run\b[^\n]*", src)]
bare = [r for r in runs if not re.search(r"\s--init\s", r)]
print(f"check-app containers with --init: {len(runs) - len(bare)} of {len(runs)}")
if len(runs) < 5:
    sys.exit(f"FAIL: expected the python, chown and node containers, found {len(runs)}: the parser no longer sees them")
if bare:
    sys.exit("FAIL: container without --init in check-app.sh (timeout cannot stop PID 1): " + bare[0][:120])
uncapped = [r for r in runs if not re.search(r"\s--cpus=[\d.]+\s", r)]
print(f"check-app containers with --cpus: {len(runs) - len(uncapped)} of {len(runs)}")
if uncapped:
    sys.exit("FAIL: container without --cpus in check-app.sh (one check took the whole box): " + uncapped[0][:120])
check = [r for r in runs if "nd4-extract.py --check" in r]
if not check or not all(re.search(r"\stimeout \d+ (nice -n \d+ )?python3", r) for r in check):
    sys.exit("FAIL: nd4-extract.py --check runs without timeout in check-app.sh")
print("OK")
