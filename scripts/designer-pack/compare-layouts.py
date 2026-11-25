#!/usr/bin/env python3
"""Compare a render of each cut layout with the archive PNG of the same screen (kit/png/<device>-kypros-day/NNN-id.png).
The render window is the device box (device at 0,0); both scaled to 240 px wide, grey; score = % of pixels that differ by more than 40 of 255. Usage: compare-layouts.py SHOTS OUT.csv [LIMIT=12]. Exit 1 if a render is missing or any score > LIMIT."""
import os,sys,csv
from PIL import Image,ImageChops,ImageStat
K="docs/newdesign4/kit/sosed-design-2026-10-29/png";D={"390":"phone","820":"tablet","1440":"laptop"}
sh,out=sys.argv[1:3];lim=float(sys.argv[3]) if len(sys.argv)>3 else 7;rows=[];miss=0
for d in sorted(os.listdir(K)):
  if not d.endswith("-kypros-day"):continue
  w=[k for k,v in D.items() if d.startswith(v)][0]
  for f in sorted(os.listdir(f"{K}/{d}")):
    r=f"{sh}/{f[:-4]}-{w}.png"
    if not os.path.exists(r): miss+=1;rows.append((f[:-4],w,"missing"));continue
    a=Image.open(f"{K}/{d}/{f}").convert("L");b=Image.open(r).convert("L")
    h=round(a.height*240/a.width);a=a.resize((240,h));b=b.resize((240,h))
    rows.append((f[:-4],w,round(100*sum(1 for v in ImageChops.difference(a,b).getdata() if v>40)/(240*h),1)))
csv.writer(open(out,"w")).writerows([("screen","width","score")]+rows)
bad=[r for r in rows if r[2]!="missing" and r[2]>lim]
print(f"compared {len(rows)-miss}, missing {miss}, over {lim}: {len(bad)}");[print(" ",*r) for r in sorted(bad,key=lambda r:-r[2])[:15]]
sys.exit(1 if miss or bad else 0)
