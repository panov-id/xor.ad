#!/usr/bin/env python3
"""Drop every selector that names a class prefix (e.g. fd-) from CSS files; a rule left with no selector goes whole.

Brace-aware (rules inside @media stay in their block; an @media left empty goes). Comments outside rules are kept.
Usage: css-drop-class.py <prefix-|name,name,...> <file.css>...   A word ending in «-» is a prefix (fd-), else exact class
names (splash,poster). Prints per file: rules dropped, selectors dropped, and how many mentions are left.
"""
import re, sys


def mask(css: str) -> str:
    """The same text, the same length, with comments and strings blanked: what braces, commas and brackets are read from."""
    return re.sub(r"/\*.*?\*/|\"[^\"\n]*\"|'[^'\n]*'", lambda m: "_" * len(m.group(0)), css, flags=re.S)


def split_list(sel: str):
    """A selector list cut at its own commas, not at those inside :is(a, b) or a string."""
    parts, depth, last = [], 0, 0
    for i, c in enumerate(mask(sel)):
        if c in "([": depth += 1
        elif c in ")]": depth -= 1
        elif c == "," and not depth: parts.append(sel[last:i]); last = i + 1
    return parts + [sel[last:]]


def dead(sel: str, pat) -> bool:
    """Can the selector match nothing once the class is gone: named outside brackets, or every branch of :is/:where/:has
    needs it. A class only inside :not() leaves the selector alive."""
    m = mask(sel)
    rest, i = "", 0
    for head in re.finditer(r":(not|is|where|has)\(", m):
        if head.start() < i: continue
        depth, k = 1, head.end()
        while k < len(m) and depth:
            depth += {"(": 1, ")": -1}.get(m[k], 0)
            k += 1
        if head.group(1) != "not" and all(dead(p, pat) for p in split_list(sel[head.end():k - 1])): return True
        rest += m[i:head.start()] + " "
        i = k
    return bool(pat.search(rest + m[i:]))


def split_top(css: str):
    """Yield (prelude, body, is_block) at this nesting level; plain text between rules comes as (text, None, False)."""
    i, n, m = 0, len(css), mask(css)
    while i < n:
        j = m.find("{", i)
        if j < 0: yield css[i:], None, False; return
        depth, k = 1, j + 1
        while k < n and depth:
            if m[k] == "{": depth += 1
            elif m[k] == "}": depth -= 1
            k += 1
        yield css[i:j], css[j + 1:k - 1], True
        i = k


def clean(css: str, pat, stats) -> str:
    out = []
    for pre, body, block in split_top(css):
        if not block: out.append(pre); continue
        lead = re.match(r"\s*(?:/\*.*?\*/\s*)*", pre, re.S).group(0)
        sel = pre[len(lead):]
        if sel.strip().startswith("@"):
            inner = clean(body, pat, stats)
            if inner.strip() == "" or not re.search(r"\{", inner) and "@media" in sel: stats[0] += 1; out.append(lead); continue
            out.append(f"{lead}{sel}{{{inner}}}"); continue
        parts = split_list(sel)
        keep = [p for p in parts if not dead(p, pat)]
        stats[1] += len(parts) - len(keep)
        if not keep: stats[0] += 1; out.append(lead.rstrip(" ") if lead.strip() == "" else lead); continue
        out.append(f"{lead}{','.join(keep)}{{{body}}}")
    return "".join(out)


def main() -> int:
    what = sys.argv[1]
    pat = re.compile(r"\." + re.escape(what) + r"[a-zA-Z0-9_-]" if what.endswith("-")
                     else r"\.(?:" + "|".join(map(re.escape, what.split(","))) + r")(?![a-zA-Z0-9_-])")
    for f in sys.argv[2:]:
        stats = [0, 0]
        t = open(f).read()
        new = re.sub(r"\n{3,}", "\n\n", clean(t, pat, stats))
        open(f, "w").write(new)
        print(f"{f}: {stats[0]} rules dropped, {stats[1]} selectors dropped, {len(pat.findall(new))} left")
    return 0


if __name__ == "__main__":
    sys.exit(main())
