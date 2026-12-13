#!/usr/bin/env python3
"""Embeds scripts/design/geo-walk/<lat>_<lon>.json into the GEO_WALK constant of back-walk.mjs (the container mounts only that file).
   python3 geo-walk-embed.py           rewrite the block between the geo-walk:begin / geo-walk:end markers
   python3 geo-walk-embed.py --check   rc 1 if the block differs from the files (and rc 1 if a file differs from app/public/geo, when that is present)"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, "geo-walk")
WALK = os.path.join(HERE, "back-walk.mjs")
PUBLIC = os.path.join(HERE, "..", "..", "app", "public", "geo")
BLOCK = re.compile(r"(// geo-walk:begin\n)(.*?)(// geo-walk:end\n)", re.S)
NAME = re.compile(r"^-?\d+_-?\d+\.json$")


def block():
    keys = sorted(n for n in os.listdir(DIR) if NAME.match(n))
    lines = ["const GEO_WALK = {"]
    for n in keys:
        with open(os.path.join(DIR, n), "rb") as f:
            raw = f.read().decode("utf-8")
        lines.append("  %s: %s," % (json.dumps(n[:-5]), json.dumps(raw)))
    lines.append("};\n")
    return "\n".join(lines)


def main():
    src = open(WALK, encoding="utf-8").read()
    want = BLOCK.sub(lambda m: m.group(1) + block() + m.group(3), src, count=1)
    if "--check" in sys.argv:
        bad = []
        if want != src:
            bad.append("back-walk.mjs GEO_WALK differs from scripts/design/geo-walk/ (run geo-walk-embed.py)")
        if os.path.isdir(PUBLIC):
            for n in sorted(os.listdir(DIR)):
                if NAME.match(n):
                    p = os.path.join(PUBLIC, n)
                    if not os.path.exists(p) or open(p, "rb").read() != open(os.path.join(DIR, n), "rb").read():
                        bad.append("geo-walk/%s differs from app/public/geo" % n)
        for b in bad:
            print("geo-walk-embed: " + b, file=sys.stderr)
        return 1 if bad else 0
    open(WALK, "w", encoding="utf-8").write(want)
    return 0


if __name__ == "__main__":
    sys.exit(main())
