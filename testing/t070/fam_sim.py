import csv, re, glob, sys
R = "/home/eugene-panov/Projects/panov-id/xor.ad"
fam = {}
for p in glob.glob(R + "/app/src/nd4/**/*.tsx", recursive=True):
    with open(p, encoding="utf-8") as f:
        head = f.readline()
    m = re.search(r"screen (\d+) \(family [\w-]+: ([\d, ]+)\)", head)
    if m:
        fam.setdefault(m.group(1), set()).update(x.strip() for x in m.group(2).split(","))
n2id = {}; id2n = {}
for r in csv.DictReader(open(R + "/docs/newdesign4/inventory.csv", encoding="utf-8")):
    n2id[r["n"].strip()] = r["id"]; id2n[r["id"]] = r["n"].strip()
last = {}
for line in open(sys.argv[1], encoding="utf-8"):
    c = line.rstrip("\n").split("\t")
    if len(c) < 5:
        continue
    last[(c[1], c[2])] = c
left = []
for (sid, w), c in sorted(last.items()):
    if c[4].startswith("hand:"):
        continue
    marks = [m for m in c[4].split(",") if m]
    own = id2n.get(sid)
    if any(m == own or own in fam.get(m, ()) for m in marks):
        continue
    left.append((sid, w, c[3], c[4], own))
for x in left:
    print(*x)
print(len(left), "left")
