#!/usr/bin/env python3
"""Unpack canvas-shots / app-shots output: shots-unpack.py <output file> <absolute destination dir> [CANVAS-SHOTS|APP-SHOTS|APP-WALK-LOST|ND4-PAIRS]."""
import base64, hashlib, io, os, re, sys, tarfile

BEGIN = END = ""


def main(argv):
    global BEGIN, END
    kind = argv[3] if len(argv) == 4 else "CANVAS-SHOTS"
    if len(argv) not in (3, 4) or not os.path.isabs(argv[2]) or kind not in ("CANVAS-SHOTS", "APP-SHOTS", "APP-WALK-LOST", "ND4-PAIRS"):
        print("usage: shots-unpack.py <output file> <absolute destination dir> [CANVAS-SHOTS|APP-SHOTS|APP-WALK-LOST|ND4-PAIRS]", file=sys.stderr)
        return 2
    BEGIN, END = f"====={kind}-TAR-BEGIN=====", f"====={kind}-TAR-END====="
    lines = open(argv[1], encoding="utf-8", errors="replace").read().splitlines()
    b = max((i for i, l in enumerate(lines) if l.strip() == BEGIN), default=None)
    if b is None:
        print("shots-unpack: no BEGIN marker in " + argv[1], file=sys.stderr)
        return 1
    e = next((i for i in range(b + 1, len(lines)) if lines[i].strip() == END), None)
    if e is None:
        print("shots-unpack: no END marker after the last BEGIN", file=sys.stderr)
        return 1
    try:
        # only lines that are base64 are the archive: a log line of the container's other stream may sit between the markers
        # (T-082.7.6: «walk-lost: walk.mjs rc=1» inside the block); text with a space, a colon or a dash is never base64
        b64 = re.compile(r"[A-Za-z0-9+/=]+")
        raw = base64.b64decode("".join(s for s in (l.strip() for l in lines[b + 1:e]) if b64.fullmatch(s)), validate=True)
        tf = tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz")
        members = tf.getmembers()
    except Exception as ex:
        print(f"shots-unpack: bad archive: {ex}", file=sys.stderr)
        return 1
    files = []
    for m in members:
        n = m.name[2:] if m.name.startswith("./") else m.name
        if n in ("", "."):
            continue  # the root dir entry of `tar -C /out .`
        if not m.isfile() or "/" in n or ".." in n or n.startswith("-"):
            print(f"shots-unpack: refused member {m.name!r}", file=sys.stderr)
            return 2
        files.append((n, m))
    dest = argv[2]
    os.makedirs(dest, exist_ok=True)
    for f in os.listdir(dest):
        if f.endswith((".png", ".geo.json")) or f in (".started", "shots.sha256"):
            os.unlink(os.path.join(dest, f))
    for n, m in files:
        p = os.path.join(dest, n)
        with open(p, "wb") as fh:
            fh.write(tf.extractfile(m).read())
        os.utime(p, (m.mtime, m.mtime))
    pngs = sorted(n for n, _ in files if n.endswith(".png"))
    sums = os.path.join(dest, "shots.sha256")
    with open(sums, "w") as fh:
        for n in pngs:
            p = os.path.join(dest, n)
            fh.write(f"{hashlib.sha256(open(p, 'rb').read()).hexdigest()}  {p}\n")
    started = "есть" if any(n == ".started" for n, _ in files) else "нет"
    print(f"распаковано {len(pngs)} png, .started {started}, сумма: {sums}")
    return 0


sys.exit(main(sys.argv))
