#!/usr/bin/env python3
"""Cases for check-sandbox-settings.py (T-010.2).

Usage: check-sandbox-settings.cases.py [path/to/check-sandbox-settings.py]   (default: the sibling script;
a path lets a mutant copy be run against the cases). Prints "cases: N of N", rc 0 only if all as expected.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().with_name("check-sandbox-settings.py")
GOOD_GLOBAL = {"sandbox": {"enabled": True}}
GOOD = {"sandbox": {"enabled": True, "excludedCommands": ["flow *"]}}


def run(tmp, project, glob=GOOD_GLOBAL):
    """project: dict (written), None (absent) or 'broken-symlink'. Returns (rc, output)."""
    g = tmp / "global.json"
    g.write_text(json.dumps(glob))
    p = tmp / "project.json"
    if project == "broken-symlink":
        p.symlink_to(tmp / "nowhere.json")
    elif project is not None:
        p.write_text(json.dumps(project))
    r = subprocess.run([sys.executable, "-I", "-B", str(SCRIPT), "--global", str(g), str(p)],
                       capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def build():
    cases = [("reference OK", GOOD, 0)]
    for flag in ("dangerouslyDisableSandbox", "allowUnsandboxedCommands", "enableWeakerNestedSandbox"):
        cases.append((f'sandbox.{flag} "true"', {"sandbox": {"enabled": True, flag: "true"}}, 1))
    cases.append(('top-level dangerouslyDisableSandbox "true"', {"dangerouslyDisableSandbox": "true", **GOOD}, 1))
    cases.append(("flag 1", {"sandbox": {"enabled": True, "allowUnsandboxedCommands": 1}}, 1))
    cases.append(("flag false is fine", {"sandbox": {"enabled": True, "allowUnsandboxedCommands": False}}, 0))
    for value in ("x", False, [], "", 5):
        cases.append((f"sandbox = {value!r}", {"sandbox": value}, 1))
    for value in (True, 1, "flow *"):
        cases.append((f"excludedCommands = {value!r}", {"sandbox": {"enabled": True, "excludedCommands": value}}, 1))
    cases.append(("broken symlink", "broken-symlink", 1))
    return cases


def main():
    ok = 0
    cases = build()
    for name, project, want in cases:
        with tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR")) as t:
            rc, out = run(Path(t), project)
        good = rc == want and "Traceback" not in out
        ok += good
        print(("ok   " if good else "FAIL ") + name + ("" if good else f" (rc {rc}, want {want}): {out.strip()[-200:]}"))
    with tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR")) as t:
        tmp = Path(t)
        g = tmp / "global.json"
        g.symlink_to(tmp / "nowhere.json")
        r = subprocess.run([sys.executable, "-I", "-B", str(SCRIPT), "--global", str(g), str(g)],
                           capture_output=True, text=True)
        good = r.returncode == 1 and "Traceback" not in r.stdout + r.stderr
        ok += good
        print(("ok   " if good else "FAIL ") + "broken symlink global")
    total = len(cases) + 1
    print(f"cases: {ok} of {total}")
    return 0 if ok == total else 1


sys.exit(main())
