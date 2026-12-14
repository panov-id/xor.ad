"""Compare a canvas artifact listing (list_files JSON) with local files and write PUBLISHED.txt.

usage: published-check.py <listing.json> <canvas-root/> <glob> [<glob> ...]
Globs are relative to canvas-root; the list goes to <canvas-root>/top/PUBLISHED.txt
(URL, artifact version, then "sha256  path" lines). Exit 1 if any file differs or is missing.
"""
import glob
import hashlib
import json
import sys

listing, root, patterns = sys.argv[1], sys.argv[2], sys.argv[3:]
text = open(listing).read()
data = json.loads(text[text.index('{"authorship_notice"'):])
pub = {f['path']: f.get('sha256') for f in data['files']}
names = []
for pat in patterns:
    names += [p[len(root):] for p in sorted(glob.glob(root + pat))]
rows, bad = [], 0
for p in names:
    h = hashlib.sha256(open(root + p, 'rb').read()).hexdigest()
    if pub.get(p) != h:
        bad += 1
        print('MISMATCH', p)
    rows.append(h + '  ' + p)
print('artifact', data['version'], 'files', len(names), 'mismatch', bad)
url = open(root + 'URL.txt').read().strip()
with open(root + 'top/PUBLISHED.txt', 'w') as out:
    out.write(url + '\nartifact ' + data['version'] + '\n' + '\n'.join(rows) + '\n')
sys.exit(1 if bad else 0)
