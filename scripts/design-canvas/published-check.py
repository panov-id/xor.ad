"""Compare a canvas artifact listing (list_files JSON) with local files and write PUBLISHED.txt.

usage: published-check.py <listing.json> <canvas-root/> <glob> [<glob> ...] [--out <file>]
Globs are relative to canvas-root; the list goes to --out, by default <canvas-root>/top/PUBLISHED.txt
(URL, artifact version, then "sha256  path" lines). Exit 1 if any file differs or is missing.
"""
import glob
import hashlib
import json
import sys

argv, out_path = sys.argv[1:], None
if '--out' in argv:
    i = argv.index('--out')
    if i + 1 >= len(argv):
        sys.exit('published-check: --out needs a file path')
    out_path = argv[i + 1]
    del argv[i:i + 2]
listing, root, patterns = argv[0], argv[1], argv[2:]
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
with open(out_path or root + 'top/PUBLISHED.txt', 'w') as out:
    out.write(url + '\nartifact ' + data['version'] + '\n' + '\n'.join(rows) + '\n')
sys.exit(1 if bad else 0)
