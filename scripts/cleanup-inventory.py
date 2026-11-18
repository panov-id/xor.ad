#!/usr/bin/env python3
"""Cleanup inventory: every file of the repo with size, git state and who refers to it.

Rows: tracked files, untracked files, ignored entries (collapsed to directories by git).
A file is "referenced" when its basename, stem or path occurs in any tracked or untracked
text file other than itself. Output: TSV to stdout or --out; --summary prints totals to stderr.

Usage: scripts/cleanup-inventory.py [--root DIR] [--out FILE] [--summary]
"""
import argparse
import os
import re
import subprocess
import sys

TEXT_EXT = {".py", ".sh", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".yml", ".yaml",
            ".md", ".txt", ".css", ".html", ".sql", ".toml", ".conf", ".svg", ".edg", ".edges", ""}
MAX_TEXT = 2_000_000


def git(root, *args):
    out = subprocess.run(["git", "-C", root, *args], capture_output=True, check=True).stdout
    return [p for p in out.decode("utf-8", "surrogateescape").split("\0") if p]


def size_of(path):
    if os.path.isfile(path):
        return os.path.getsize(path)
    total = 0
    for d, _, fs in os.walk(path):
        for f in fs:
            try:
                total += os.path.getsize(os.path.join(d, f))
            except OSError:
                pass
    return total


def build(root):
    tracked = git(root, "ls-files", "-z")
    untracked = git(root, "ls-files", "-z", "--others", "--exclude-standard")
    ignored = git(root, "ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--directory")
    rows = [(p, "tracked") for p in tracked] + [(p, "untracked") for p in untracked] + \
           [(p.rstrip("/"), "ignored") for p in ignored]

    tokens = {}
    for p in tracked + untracked:
        full = os.path.join(root, p)
        if os.path.splitext(p)[1].lower() not in TEXT_EXT or not os.path.isfile(full):
            continue
        if os.path.getsize(full) > MAX_TEXT:
            continue
        try:
            with open(full, encoding="utf-8", errors="ignore") as f:
                text = f.read()
        except OSError:
            continue
        for t in set(re.findall(r"[\w.\-/]+", text)):
            for part in {t, os.path.basename(t)}:
                tokens.setdefault(part, set()).add(p)

    out = []
    for p, state in rows:
        base = os.path.basename(p)
        stem = os.path.splitext(base)[0]
        refs = (tokens.get(base, set()) | tokens.get(p, set()) | tokens.get(stem, set())) - {p}
        out.append((p, state, size_of(os.path.join(root, p)), len(refs), sorted(refs)[0] if refs else ""))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--out")
    ap.add_argument("--summary", action="store_true")
    a = ap.parse_args()
    rows = build(a.root)
    lines = ["path\tstate\tbytes\trefs\tfirst_ref"] + ["\t".join(map(str, r)) for r in rows]
    if a.out:
        with open(a.out, "w") as f:
            f.write("\n".join(lines) + "\n")
    else:
        sys.stdout.write("\n".join(lines) + "\n")
    if a.summary:
        by = {}
        for _, s, b, n, _ in rows:
            c = by.setdefault(s, [0, 0, 0])
            c[0] += 1
            c[1] += b
            c[2] += (n == 0)
        for s, (cnt, b, orphan) in sorted(by.items()):
            print(f"{s}: {cnt} rows, {b / 1e9:.2f} GB, {orphan} with no reference", file=sys.stderr)
        print(f"total: {len(rows)} rows", file=sys.stderr)


if __name__ == "__main__":
    main()
