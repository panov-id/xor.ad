#!/usr/bin/env python3
"""Cases for the brief rules: python3 -I brief.cases.py REPO_ROOT. Runs brief-rules.py, designer-copy.py and quote-parity.py on the real brief
(must pass) and on mutants made in a temp dir (each must fail with its message). The repo's files are never changed."""
import re, subprocess, sys, tempfile
from pathlib import Path
HERE, ROOT = Path(__file__).parent, Path(sys.argv[1])
BR = {"RU": ROOT / "docs/newdesign4/BRIEF_REWORK_RU.md", "EN": ROOT / "docs/newdesign4/BRIEF_REWORK_EN.md"}
tmp = Path(tempfile.mkdtemp())
failed = total = 0
RAW = " ".join(p.read_text(errors="replace") for p in (ROOT / "app/src/nd4/raw").glob("*.gen.tsx"))


def py(script, *a):
    r = subprocess.run([sys.executable, "-I", "-B", str(HERE / script), *map(str, a)], capture_output=True, text=True, cwd=ROOT)
    return r.returncode, r.stdout + r.stderr


def case(name, ok, detail=""):
    global failed, total
    total += 1
    if not ok: failed += 1; print("FAIL", name, str(detail).strip()[:300])


def brief(lang, edit=None, name="b"):
    t = BR[lang].read_text()
    if edit: t2 = edit(t); assert t2 != t, "mutation changed nothing"; t = t2
    p = tmp / f"{name}_{lang}.md"; p.write_text(t); return p


def copies(ru, en):
    o = {}
    for k, p in (("RU", ru), ("EN", en)):
        rc, out = py("designer-copy.py", p, tmp / f"{p.stem}_{k}.md"); o[k] = (tmp / f"{p.stem}_{k}.md", rc, out)  # «_EN» in the out name makes the EN rules apply
    return o


def edit_line(pred, fn):
    def f(t):
        L = t.split("\n"); i = next(i for i, l in enumerate(L) if pred(l)); L[i] = fn(L[i]); return "\n".join(L)
    return f


# real brief: all three green
rc, out = py("brief-rules.py", BR["RU"], BR["EN"]); case("rule «layout is the reference»: real brief passes", rc == 0, out)
c = copies(BR["RU"], BR["EN"])
case("designer copy RU has no node/узел", c["RU"][1] == 0, c["RU"][2]); case("designer copy EN has no node/узел", c["EN"][1] == 0, c["EN"][2])
rc, out = py("quote-parity.py", c["EN"][0], c["RU"][0]); out1 = out; case("quote parity: real brief passes", rc == 0 and "missing in RU 0" in out, out)
m = re.search(r"sheet quotes (\d+)", out); case("quote parity looks at quotes (not an empty pass)", bool(m) and int(m[1]) > 30, out)

# mutant 1: layout departure with no reason: a new item in «Наши правки» with no ↳
NEW = {"RU": ("## Наши правки", "- Экран 12: сделать кнопку красной."), "EN": ("## Our edits", "- Screen 12: make the button red.")}
def add_item(lang):
    h, item = NEW[lang]
    return lambda t: re.sub(r"(## (?:Наши правки|Our edits)[^\n]*\n[^\n]*\n)", lambda m: m[1] + item + "\n", t, count=1)
for lang, other in (("RU", "EN"), ("EN", "RU")):
    ru = brief("RU", add_item("RU") if lang == "RU" else None, f"m1{lang}"); en = brief("EN", add_item("EN") if lang == "EN" else None, f"m1{lang}")
    rc, out = py("brief-rules.py", ru, en); case(f"mutant: departure with no reason in {lang} is refused", rc == 1 and "departure with no reason" in out and ("make the button red" in out or "красной" in out), out)
    print(f"  mutant departure/{lang}: rc={rc} | {[l for l in out.splitlines() if 'no reason' in l][0][-130:]}")
# mutant 1b: the rule sentence lost
ru = brief("RU", lambda t: t.replace("Вёрстка архива — образец", "Вёрстка архива — пример"), "m1b")
rc, out = py("brief-rules.py", ru, BR["EN"]); case("mutant: rule sentence reworded is refused", rc == 1 and "rule sentence missing" in out, out)
print(f"  mutant rule-sentence: rc={rc} | {out.strip().splitlines()[0][:150]}")

# mutant 2: sheet quote broken. RU side: the quote is gone from the RU line -> red. EN side: a broken EN quote is no longer a sheet string,
# so quote-parity does not see it at all (count falls by one, exit 0): the case pins that count so the blind spot is visible, not silent.
QUOTES = [q for q in re.findall(r"«([^»]+)»", c["EN"][0].read_text()) if all(">" + x.strip() + "<" in RAW for x in q.split(" / "))]
case("quote parity has quotes to break", len(QUOTES) > 0, len(QUOTES))
q0 = QUOTES[0]
ru = brief("RU", lambda t: t.replace("«" + q0 + "»", "«" + q0 + " x»"), "m2")
cc = copies(ru, BR["EN"])
rc, out = py("quote-parity.py", cc["EN"][0], cc["RU"][0]); case("mutant: RU quote differs from EN is refused", rc == 1 and "lacks" in out and q0 in out, out)
print(f"  mutant quote RU: rc={rc} | {out.strip().splitlines()[0][:150]}")
en = brief("EN", lambda t: t.replace("«" + q0 + "»", "«" + q0 + " x»"), "m2")
cc = copies(BR["RU"], en)
rc, out = py("quote-parity.py", cc["EN"][0], cc["RU"][0]); n0 = int(re.search(r"sheet quotes (\d+)", out1)[1]); n1 = int(re.search(r"sheet quotes (\d+)", out)[1])
case("broken EN quote drops out of the sheet-quote count (blind spot pinned)", n1 == n0 - 1, f"{n0} -> {n1}")
print(f"  mutant quote EN: rc={rc} | {out.strip()} (was {n0}: not caught by parity, only by the count)")

# mutant 3: internal words in the designer copy, each form, RU and EN
for lang, words in (("RU", ("узел", "узла", "узлу", "узлом", "Узел")), ("EN", ("node", "nodes", "Node"))):
    for w in words:
        mk = lambda t, w=w: t.replace("\n## ", f"\nСервер — это {w}.\n\n## " if lang == "RU" else f"\nThe server is a {w}.\n\n## ", 1)
        ru = brief("RU", mk if lang == "RU" else None, f"m3{lang}{w}"); en = brief("EN", mk if lang == "EN" else None, f"m3{lang}{w}")
        cc = copies(ru, en); rc, out = cc[lang][1], cc[lang][2]
        case(f"mutant: «{w}» in the {lang} copy is refused", rc == 1 and f"internal word «{w}»" in out, out)
        if w in ("узел", "node"): print(f"  mutant word/{lang}: rc={rc} | {[l for l in out.splitlines() if 'internal word' in l][:1]}")
# a «node» on a ↳ line is ours and is dropped from the copy: must NOT trip
ru = brief("RU", lambda t: t.replace("\n## ", "\n  ↳ код: relay/node/src/x.ts узел\n\n## ", 1), "m3arrow")
cc = copies(ru, BR["EN"]); case("↳ line with node/узел is dropped, copy stays clean", cc["RU"][1] == 0, cc["RU"][2])

# T-003.2.1: dangling traces in the designer copy, and quotes outside ↳ lines
KW = {"RU": ("код", "Найдено по ходу работы", "пункт"), "EN": ("code", "Found along the way", "item")}
for lang in ("RU", "EN"):
    cp_ = c[lang][0].read_text()
    for pat, what in ((r"Найдено по ходу|Found along", "pointer to «Found along the way»"), (r"(?<![\w-])(?:код|code):", "inline code:"), ("↳", "↳")):
        case(f"designer copy {lang}: no {what}", not re.search(pat, cp_), re.findall(pat, cp_)[:3])
    case(f"designer copy {lang}: no internal file names", not re.search(r"report\.html|\.tsx?\b|\.mjs\b", cp_))
    k, fw, it = KW[lang]
    head = r"## (?:Открытые вопросы|Open questions)"
    place = lambda l: l.startswith(("- Место, экран 22", "- Place, screen 22"))
    q249 = lambda l: l.startswith("- 249:")
    muts = {  # name -> (edit of one line, what brief-rules must say)
        f"inline «{k}: app/src/x.ts:1» in an item": (place, lambda l: l[:-1] + f" {k}: app/src/x.ts:1.", "inline source"),
        f"dangling pointer «(…«{fw}», {it} «x»)»": (place, lambda l: l + f" (см. «{fw}», {it} «x»)" if lang == "RU" else l + f" (see «{fw}», {it} «x»)", "does not exist"),
        "quote «My fleet · 9 left» in a question": (q249, lambda l: l.replace("My fleet · 3 left", "My fleet · 9 left"), "My fleet · 9 left"),
    }
    for name, (pred, fn, msg) in muts.items():
        ru = brief("RU", edit_line(pred, fn) if lang == "RU" else None, "m5" + name[:3] + lang); en = brief("EN", edit_line(pred, fn) if lang == "EN" else None, "m5" + name[:3] + lang)
        rc, out = py("brief-rules.py", ru, en); case(f"mutant: {name} in {lang} is refused", rc == 1 and msg in out and str(ru if lang == "RU" else en) in out, out)
        print(f"  mutant {name}/{lang}: rc={rc} | {[l for l in out.splitlines() if msg in l][:1] and [l for l in out.splitlines() if msg in l][0][-150:]}")
        if "inline" in name:  # the copy cuts it anyway
            cc = copies(ru, en); case(f"inline {k}: in the {lang} copy is cut", cc[lang][1] == 0 and "app/src/x.ts" not in cc[lang][0].read_text(), cc[lang][2])
# an internal file name left in an item is refused by the copy
for lang in ("RU", "EN"):
    mk = lambda t: t.replace("\n## ", "\nСтраница report.html.\n\n## " if lang == "RU" else "\nThe page report.html.\n\n## ", 1)
    ru = brief("RU", mk if lang == "RU" else None, "m6" + lang); en = brief("EN", mk if lang == "EN" else None, "m6" + lang)
    cc = copies(ru, en); case(f"mutant: «report.html» in the {lang} copy is refused", cc[lang][1] == 1 and "internal trace" in cc[lang][2], cc[lang][2])

# T-003.6.3: no stumps left by the cuts, and the «(сейчас …)» / «(now …)» cut is symmetric
STUMP = re.compile(r"\(\s*[;,]|[;,]\s*\)|\(\s*\)")
for lang in ("RU", "EN"):
    cp_ = c[lang][0].read_text()
    case(f"designer copy {lang}: no «(;» «(,» «;)» «()» stumps", not STUMP.search(cp_), STUMP.findall(cp_)[:3])
    case(f"designer copy {lang}: no «(;» (grep)", "(;" not in cp_ and "()" not in cp_)
    stumpmut = lambda t: re.sub(r"(\n- \*\*(?:Владелец|Owner) 29\.11\.\*\*[^\n]*)", lambda m: m[1] + " (" + ("владелец" if lang == "RU" else "owner") + " 1.1; x)", t, count=1)
    ru = brief("RU", stumpmut if lang == "RU" else None, "m7" + lang); en = brief("EN", stumpmut if lang == "EN" else None, "m7" + lang)
    cc = copies(ru, en); mt = cc[lang][0].read_text()
    case(f"mutant: «(owner 1.1; x)» in {lang}: the copy keeps «(x)» and no stump", " (x)" in mt and not STUMP.search(mt), STUMP.findall(mt)[:3])
    print(f"  mutant stump/{lang}: «(x)» kept={' (x)' in mt}, stumps={STUMP.findall(mt)}")
# symmetry: the aside cut «(сейчас …)» (RU) and «(now …)» / «(today …)» (EN) must be written in the same places. The cut removes them, so the
# count is taken on the briefs themselves: equal numbers, and the copy of each language holds none of the asides.
ASIDE = {"RU": r"\((?:сейчас|today) ", "EN": r"\((?:now|today) "}
def asides(ru, en): return len(re.findall(ASIDE["RU"], ru.read_text())), len(re.findall(ASIDE["EN"], en.read_text()))
n_ru, n_en = asides(BR["RU"], BR["EN"]); case("asides «(сейчас …)» in RU = «(now/today …)» in EN", n_ru == n_en, (n_ru, n_en))
for lang in ("RU", "EN"):
    case(f"designer copy {lang}: no «(сейчас/now/today …)» aside left", not re.search(r"\((?:сейчас|now|today) ", c[lang][0].read_text()))
ru = brief("RU", edit_line(lambda l: l.startswith("- Планшет:"), lambda l: l + " (сейчас x)"), "m8")
n_ru, n_en = asides(ru, BR["EN"]); case("mutant: an aside only in RU breaks the symmetry", n_ru != n_en, (n_ru, n_en))
print(f"  mutant aside only in RU: RU {n_ru} vs EN {n_en}")
en = brief("EN", edit_line(lambda l: l.startswith("- Tablet:"), lambda l: l + " (now x)"), "m8")
cc = copies(BR["RU"], en); case("mutant: «(now x)» is cut from the EN copy like «(сейчас x)» from RU", "(now x)" not in cc["EN"][0].read_text() and cc["EN"][1] == 0, cc["EN"][2])
n_ru, n_en = asides(BR["RU"], en); case("mutant: an aside only in EN breaks the symmetry", n_ru != n_en, (n_ru, n_en))

print(f"{total - failed} of {total} passed"); sys.exit(1 if failed else 0)
