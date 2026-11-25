#!/usr/bin/env python3
"""Shrink screen shots for the designer pack: <id>-<width>.png -> WebP q60, width 390->240, 820->320, 1440->480. Usage: shots.py SRC DST. Exit 1 if a width is unknown or nothing was made."""
import os,sys
from PIL import Image
W={"390":240,"820":320,"1440":480}
src,dst=sys.argv[1:3];os.makedirs(dst,exist_ok=True);n=bad=0
for f in sorted(os.listdir(src)):
  if not f.endswith(".png"):continue
  w=f[:-4].rsplit("-",1)[-1]
  if w not in W:print("unknown width",f);bad+=1;continue
  im=Image.open(os.path.join(src,f)).convert("RGB");t=W[w]
  im.resize((t,round(im.height*t/im.width)),Image.LANCZOS).save(os.path.join(dst,f[:-4]+".webp"),"WEBP",quality=60);n+=1
kb=sum(os.path.getsize(os.path.join(dst,x)) for x in os.listdir(dst))//1024
print(f"shots {n}, unknown {bad}, total {kb} KB");sys.exit(1 if bad or not n else 0)
