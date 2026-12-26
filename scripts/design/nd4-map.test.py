#!/usr/bin/env python3
"""Tests for nd4-map.py. Run: python3 -I scripts/design/nd4-map.test.py"""
import importlib.util, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("nd4map", os.path.join(HERE, "nd4-map.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

d = m.build()
text = m.render(d, "EN")
ru = m.render(d, "RU")
fails = []


def check(name, ok, info=""):
    if not ok:
        fails.append("FAIL %s %s" % (name, info))


# 283 rows in the screens table
rows = re.findall(r"^\| (\d+) \| [^|]+ \| (\d+) \| ", text.split("## Screens")[1], re.M)
check("283 rows", len(rows) == 283, "got %d" % len(rows))
check("rows 1..283 in order", [int(r[0]) for r in rows] == list(range(1, 284)))
# place-map family: 23..29, base 23
fam = {d["ids"][j][0]: [d["ids"][i][0] for i in mem] for j, mem in d["fam"].items()}
check("place-map = 23..29 base 23", fam.get(23) == list(range(23, 30)), str(fam.get(23)))
# colors: #2a2926 -> --text
check("#2a2926 -> --text", d["tok"].get("#2a2926") == "--text", str(d["tok"].get("#2a2926")))
check("#2a2926 row in table", "| #2a2926 | --text |" in text)
# ready used comes from the first lines of the generated files, read here on their own: whole apart from parts, nothing credited
whole, parts = set(), set()
for dirpath, _, fs in os.walk(os.path.join(m.ROOT, "app/src")):
    if os.sep + "nd4" + os.sep + "raw" in dirpath + os.sep:  # unwired drafts of the raw pass, as nd4-map.app_files skips them
        continue
    for f in fs:
        if f.endswith(".gen.tsx"):
            first = open(os.path.join(dirpath, f), encoding="utf-8").readline()
            if first.startswith("// generated from docs/newdesign4/") and " screen" in first:
                fam = re.search(r"\(family [\w-]+: ([\d, ]+)\)", first)
                if fam:
                    whole |= {int(x) for x in re.findall(r"\d+", fam[1])}
                else:
                    parts |= {int(x) for x in re.findall(r"\d+", re.sub(r"\([^)]*\)", "", first.split(".html", 1)[1].split(" by scripts")[0]))}
parts -= whole
num_of = [x[0] for x in d["ids"]]
got_whole = {num_of[i] for i, k in d["kind_of"].items() if k == "whole"}
got_parts = {num_of[i] for i, k in d["kind_of"].items() if k == "part"}
check("whole screens = the family numbers of the headers", got_whole == whole, str(sorted(got_whole ^ whole)))
check("parts = the other numbers of the headers", got_parts == parts, str(sorted(got_parts ^ parts)))
# every family member no header names stays uncredited (read from the families, not one example: 24 got its header on 11.11)
members = {num_of[i] for mem in d["fam"].values() for i in mem}
unnamed = members - whole - parts
credited = sorted(n for n in unnamed if d["kind_of"].get(num_of.index(n)) in ("whole", "part"))
check("a family member no header names is not credited", unnamed and not credited, "%d unnamed, credited %s" % (len(unnamed), credited))
check("a header without a family counts as a part (44, 263)", {44, 263} <= got_parts, str(sorted(got_parts)))
check("the header reader", m.read_header("// generated from docs/newdesign4/k/kypros-phone.html screens 51, 53 (the hand), 59 (the mode's icons) by scripts/design/x") == (set(), {51, 53, 59})
      and m.read_header("// generated from docs/newdesign4/k/kypros-phone.html screen 23 (family place-map: 23, 29) by scripts/design/x") == ({23, 29}, set())
      and m.read_header("// The splash, taken from docs/newdesign4 screen 01") is None)
check("i18n.ts names no screen", not [f for f in d["appf"].values() if f.endswith("i18n.ts")])
check("the intro gives whole and parts of 283", ("Ready used of 283: whole screens %d, parts of screens %d" % (len(whole), len(parts))) in text)
# EN/RU same numbers
nums = lambda s: re.findall(r"\d+", "\n".join(l for l in s.split("\n") if l.startswith("|")))
check("EN/RU same tables", nums(text) == nums(ru))
check("line 1", text.split("\n")[0] == m.HEAD and ru.split("\n")[0] == m.HEAD)
head = "// generated from docs/newdesign4/k/kypros-%s.html screen%s by scripts/design/x"
order = m.gen_headers([("a.gen.tsx", head % ("laptop", "s 23 (the menu)")), ("z.gen.tsx", head % ("phone", " 23 (family place-map: 23)")),
                       ("b.gen.tsx", head % ("laptop", " 23 (family place-map: 23)"))])
check("the whole phone family file wins over a part and another width", order.get(23) == ("whole", "z.gen.tsx"), str(order.get(23)))
# GOALS §7 session 1 (11.11): every rules screen (short and full, twelve games) is credited to rules.gen.tsx; the set is
# read from the rendered families, so a game whose rules header drops a screen fails here
fam_table = text.split("## Families", 1)[1].split("\n## ", 1)[0]
rules_rows = [l for l in fam_table.splitlines() if re.search(r"\| [a-z]+-(?:full-)?rules \|", l)]
check("every *-rules family has an app file", len(rules_rows) >= 12 and all("rules.gen.tsx" in l for l in rules_rows),
      f"{len(rules_rows)} rows, none: {[l.split('|')[4].strip() for l in rules_rows if 'rules.gen.tsx' not in l]}")
import subprocess
check("the committed MAP pair equals the render (--check)", subprocess.run([sys.executable, "-I", m.ROOT + "/scripts/design/nd4-map.py", "--check"], capture_output=True).returncode == 0)
if fails:
    print("\n".join(fails)); sys.exit(1)
print("OK")
