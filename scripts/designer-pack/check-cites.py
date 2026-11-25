#!/usr/bin/env python3
"""Every `file:line` cite in screen-data-inventory.md must resolve to a file in the repo (searched under relay/node/src, app/src, depth/core) with that many lines. Exit 1 on a miss."""
import re,os,sys,glob
P=sys.argv[1] if len(sys.argv)>1 else "docs/newdesign4/screen-data-inventory.md"
roots=["relay/node/src/routes","relay/node/src/lib","relay/node/src","relay/node/src/chat","app/src/screens","app/src/screens/*","depth/core",""]
ok=bad=0
for f,l in re.findall(r"([\w./-]+\.(?:ts|tsx)):~?(\d+)",open(P).read()):
  c=[p for r in roots for p in glob.glob(os.path.join(r,f))]
  if not c: bad+=1;print("no file",f);continue
  if int(l)>sum(1 for _ in open(c[0])): bad+=1;print("past end",f,l);continue
  ok+=1
print(f"cites ok {ok}, bad {bad}");sys.exit(1 if bad else 0)
