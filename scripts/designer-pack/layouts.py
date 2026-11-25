#!/usr/bin/env python3
"""Cut the archive's kypros-<device>.html into one HTML file per screen: layouts/<NNN>-<id>-<width>.html, with the sheet's own <head> styles.
Generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens. Usage: layouts.py OUT. Exit 1 unless every device gives 283 screens."""
import csv,os,re,sys
K="docs/newdesign4/kit/sosed-design-2026-10-29/screens";out=sys.argv[1];os.makedirs(out,exist_ok=True)
import glob
ids=[re.sub(r"^s\d+-","",os.path.basename(f)).replace("-phone.gen.tsx","") for f in sorted(glob.glob("app/src/nd4/raw/s*-phone.gen.tsx"))]
W={"phone":390,"tablet":820,"laptop":1440};bad=0;n=0
for dev,w in W.items():
  s=open(f"{K}/kypros-{dev}.html",encoding="utf-8").read()
  head=s[:s.find("<body")]
  css="\n".join(re.findall(r"<style[^>]*>(.*?)</style>",head,re.S));open(f"{out}/styles-{w}.css","w",encoding="utf-8").write(css)
  head=re.sub(r"<style[^>]*>.*?</style>",f'<link rel="stylesheet" href="styles-{w}.css">',head,count=1,flags=re.S);head=re.sub(r"<style[^>]*>.*?</style>","",head,flags=re.S)
  st=[m.start() for m in re.finditer(r'<div class="dev"',s)]+[len(s)]
  segs=[]
  for a,b in zip(st,st[1:]):
    seg=s[a:b];k=seg.rfind('<div class="item">');seg=seg[:k] if k>0 else seg
    seg=re.sub(r"</body>\s*</html>\s*$","",seg)
    extra=len(re.findall(r"</div>",seg))-len(re.findall(r"<div[\s>]",seg))
    while extra>0 and seg.rstrip().endswith("</div>"): seg=seg.rstrip()[:-6];extra-=1
    segs.append(seg)
  if len(segs)!=len(ids): print(dev,"screens",len(segs),"want",len(ids));bad+=1;continue
  for i,(sid,seg) in enumerate(zip(ids,segs),1):
    cap=re.findall(r'<div class="cap">\s*(\d+)',s[:st[i-1]]);cn=int(cap[-1]) if cap else -1
    if cn!=i: print(dev,"screen",i,sid,"archive caption says",cn);bad+=1
    open(f"{out}/{i:03d}-{sid}-{w}.html","w",encoding="utf-8").write(head+"<body style=\"margin:0\">\n"+seg+"\n</body></html>\n");n+=1
kb=sum(os.path.getsize(os.path.join(out,f)) for f in os.listdir(out))//1024
print(f"layouts {n}, devices bad {bad}, total {kb} KB");sys.exit(1 if bad or n!=3*len(ids) else 0)
