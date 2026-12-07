#!/usr/bin/env python3
"""Local screenshots of design-canvas sheets with Firefox headless and the real fonts.

Usage: shots-firefox.py <out-abs> <sheet> [<sheet> ...]   (name with or without .dc.html)

Why not docker / Chrome: docker.sock is closed in the sandbox, and Chrome cannot
start there (socket() not permitted). Firefox headless works.

The sheets are copied to <out>/site (originals untouched); in each shot copy the
Google Fonts <link> is removed (no network, the page hangs) and the local
app/tokens/nd4-fonts.gen.css + nd4-fonts/ are linked, plus a final-frame style.
Exit: 0 all shot, 1 some sheet failed, 2 fonts not found / bad usage.
"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = "/home/eugene-panov/Projects/panov-id/xor.ad"
PROJECT = ROOT + "/docs/design/canvas/project"
SUPPORT = ROOT + "/testing/screenshots/t028-runtime/support.js"
FONT_CSS = ROOT + "/app/tokens/nd4-fonts.gen.css"
FONT_DIR = ROOT + "/app/tokens/nd4-fonts"
# .skel keeps its transform: kit-sheet scales .mini > .sheet with it.
FINAL = (".rise{animation:none!important;opacity:1!important;transform:none!important}"
         ".skel{animation:none!important;opacity:1!important}"
         "*,*::before,*::after{transition-duration:0s!important;animation-delay:0s!important}")
LINK_RE = re.compile(r'<link[^>]*href="https://fonts\.googleapis\.com[^>]*>', re.I)


def main(argv):
    if len(argv) < 3 or not os.path.isabs(argv[1]):
        print("usage: shots-firefox.py <out-abs> <sheet> [<sheet> ...]", file=sys.stderr)
        return 2
    out, sheets = argv[1], argv[2:]
    if not (os.path.isfile(FONT_CSS) and os.path.isdir(FONT_DIR)):
        print("fonts not found: " + FONT_CSS + " / " + FONT_DIR, file=sys.stderr)
        return 2
    with open(FONT_CSS, encoding="utf-8") as f:
        if "Golos Text" not in f.read():
            print('no "Golos Text" in ' + FONT_CSS, file=sys.stderr)
            return 2
    boards = json.load(open(PROJECT + "/canvas.json", encoding="utf-8")).get("boards", {})

    site = out + "/site"
    shutil.rmtree(site, ignore_errors=True)
    os.makedirs(out, exist_ok=True)
    shutil.copytree(PROJECT, site)
    shutil.copy(SUPPORT, site + "/support.js")
    # Fonts are inlined as data: URIs: with file:// urls Firefox headless shoots
    # before the woff2 arrive and the text comes out invisible (checked 06.12).
    def inline(m):
        path = os.path.join(FONT_DIR, os.path.basename(m.group(1)))
        with open(path, "rb") as fh:
            return 'url("data:font/woff2;base64,%s")' % base64.b64encode(fh.read()).decode()
    css = re.sub(r'url\("\./nd4-fonts/([^"]+)"\)', inline, open(FONT_CSS, encoding="utf-8").read())
    open(site + "/nd4-fonts.gen.css", "w", encoding="utf-8").write(css)
    env = dict(os.environ,
               XDG_CONFIG_HOME=out + "/xdg-config", XDG_CACHE_HOME=out + "/xdg-cache")
    os.makedirs(env["XDG_CONFIG_HOME"], exist_ok=True)
    os.makedirs(env["XDG_CACHE_HOME"], exist_ok=True)

    bad = 0
    for raw in sheets:
        name = raw[:-8] if raw.endswith(".dc.html") else raw
        def fail(why, size="?"):
            print("%s %s FAIL %s" % (name, size, why))
        meta = boards.get(name + ".dc.html")
        src = site + "/" + name + ".dc.html"
        if not meta or not os.path.isfile(src):
            fail("no such sheet"); bad += 1; continue
        w, h = int(meta["w"]), int(meta["h"])
        size = "%dx%d" % (w, h)
        html = open(src, encoding="utf-8").read()
        html = LINK_RE.sub("", html)
        inject = '<link rel="stylesheet" href="./nd4-fonts.gen.css"><style>' + FINAL + "</style>"
        if "</head>" not in html:
            fail("no </head>", size); bad += 1; continue
        html = html.replace("</head>", inject + "</head>", 1)
        open(src, "w", encoding="utf-8").write(html)
        prof = out + "/ff-" + name
        shutil.rmtree(prof, ignore_errors=True)
        os.makedirs(prof)
        png = out + "/" + name + ".png"
        if os.path.exists(png):
            os.remove(png)
        cmd = ["firefox", "--headless", "--no-remote", "--profile", prof,
               "--window-size=%d,%d" % (w, h), "--screenshot", png, "file://" + src]
        try:
            r = subprocess.run(cmd, env=env, timeout=90, capture_output=True, text=True)
        except subprocess.TimeoutExpired:
            fail("timeout 90s", size); bad += 1; continue
        if r.returncode != 0:
            fail("rc=%d %s" % (r.returncode, r.stderr.strip()[-120:]), size); bad += 1
        elif not os.path.isfile(png):
            fail("no png", size); bad += 1
        else:
            print("%s %s OK" % (name, size))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
