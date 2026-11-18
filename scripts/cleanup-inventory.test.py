#!/usr/bin/env python3
"""Test for cleanup-inventory.py on a throwaway git repo: row count equals all files,
an orphan file has refs=0, a referenced file has refs>0, ignored dirs and untracked appear."""
import importlib.util
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("inv", os.path.join(HERE, "cleanup-inventory.py"))
inv = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inv)


def sh(root, *a):
    subprocess.run(["git", "-C", root, *a], check=True, capture_output=True)


with tempfile.TemporaryDirectory() as r:
    sh(r, "init", "-q")
    files = {"main.py": "import helper\n", "helper.py": "x = 1\n", "orphan.md": "orphan.md names only itself\n",
             ".gitignore": "build/\n"}
    for name, body in files.items():
        with open(os.path.join(r, name), "w") as f:
            f.write(body)
    sh(r, "add", "-A")
    with open(os.path.join(r, "new.txt"), "w") as f:
        f.write("see main.py\n")
    os.makedirs(os.path.join(r, "build"))
    with open(os.path.join(r, "build", "a.bin"), "wb") as f:
        f.write(b"0" * 10)

    rows = {p: (s, b, n) for p, s, b, n, _ in inv.build(r)}
    fails = []
    if len(rows) != 6:
        fails.append(f"rows {len(rows)} != 6: {sorted(rows)}")
    if rows.get("orphan.md", (0, 0, -1))[2] != 0:
        fails.append(f"orphan.md refs {rows.get('orphan.md')} should be 0")
    if rows.get("helper.py", (0, 0, 0))[2] < 1:
        fails.append(f"helper.py refs {rows.get('helper.py')} should be >= 1")
    if rows.get("build", ("", 0, 0))[:2] != ("ignored", 10):
        fails.append(f"build should be ignored, 10 bytes: {rows.get('build')}")
    if rows.get("new.txt", ("",))[0] != "untracked":
        fails.append(f"new.txt should be untracked: {rows.get('new.txt')}")
    if fails:
        print("FAIL\n" + "\n".join(fails))
        sys.exit(1)
    print("cleanup-inventory: 5 of 5 cases OK")
