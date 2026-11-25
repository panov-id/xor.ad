#!/usr/bin/env python3
"""Every EN-copy quote that is a sheet string (>text< in app/src/nd4/raw) must appear verbatim on the same RU-copy line. Exit 1 on a miss."""
import re,glob,sys
if len(sys.argv)<3: print("usage: quote-parity.py <designer-copy EN> <designer-copy RU>",file=sys.stderr);sys.exit(2)
en,ru=sys.argv[1:3]
raw=" ".join(open(f,errors="replace").read() for f in glob.glob("app/src/nd4/raw/*.gen.tsx"))
E,R=open(en).read().split("\n"),open(ru).read().split("\n");miss=0;seen=0
for i,(e,r) in enumerate(zip(E,R)):
  for q in re.findall(r"«([^»]+)»",e):
    if all(">"+x.strip()+"<" in raw for x in q.split(" / ")):
      seen+=1
      if "«"+q+"»" not in r: miss+=1;print(f"RU:{i+1} lacks «{q}»")
print(f"sheet quotes {seen}, missing in RU {miss}");sys.exit(1 if miss else 0)
