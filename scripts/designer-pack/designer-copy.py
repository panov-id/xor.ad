"""Designer copy of the brief: no source lines, no «Found along the way», no internal debt,
process or paths. usage: designer-copy.py <brief.md> <out.md>  (EN rules when «_EN» is in the out name)
The one implementation: pack.py imports copy(text, lang) from here. The copy ends before the first «Found along the way» heading:
the work log, our debts and the score table that follows it stay with us."""
import re, sys
DROP = ("  ↳ ", "Each line says", "Каждая строка говорит", "- Every open [QUESTION]",
        "- Каждый открытый [ВОПРОС]", "Filled in session", "Заполняется в сессии",
        "_The developer picked", "_Сейчас порог 1000 разработчик",
        "- A line starting with `↳`", "- Строка, начатая с `↳`")  # «how to read ↳»: the copy has no ↳ lines, so the point is empty for the designer
NODE = r"\bnodes?\b|\bузе?л"
# dangling internal traces (found 29.11): a pointer to «Found along the way», an inline «code:», a ↳ mention, an internal file name
TRACE = r"Найдено по ходу|Found along|(?<![\w-])(?:код|code): |↳|\.(?:tsx?|mjs|py|ya?ml|sh|csv|edges)\b|report\.html"


def copy(text, lang):
    """The designer copy of a brief (lang «RU» or «EN»). Raises ValueError when the brief has no «Found along the way» heading to cut at."""
    L = text.split("\n")
    out, ours, cut = [], False, False
    for l in L:
        if re.match(r"## (Found along the way|Найдено по ходу)", l): cut = True; break
        if l.startswith(("Above 15, 19 pairs. Ours to fix", "Выше 15, 19 пар. Чиним мы")): ours = True; continue
        if ours and l.startswith(("Out of the count", "Вне счёта", "Disputed, out of the count", "Спорные, вне счёта")): ours = False
        if ours or l.startswith(DROP): continue
        # a pointer to our «Found along the way» section (not in the copy): the whole «(see «Found…», item «…»)» to the end of the line, brackets included
        l = re.sub(r"\s*\((?:см\.|see) «(?:Найдено по ходу работы|Found along the way)»,.*\)\s*$", "", l)
        # an inline source («(код: …)», «: код: …)», EN «code: …»): its place is the ↳ line, in the copy it is cut
        l = re.sub(r"\s*\((?:код|code): [^()]*\)", "", l)
        l = re.sub(r"[:,;]?\s*(?<![\w-])(?:код|code): [^()]*(?=\))", "", l)
        l = re.sub(r"\s*(?<![\w-])(?:код|code): [^\s;()]*[^\s;().,]", "", l)  # bare «код: path:1»
        l = re.sub(r"^(Pair|Пара): `[^`]+`\. ", "", l)
        l = re.sub(r"\s*\((?:owner|владелец) 20\.11 «[^»]*»\)", "", l)
        l = re.sub(r"\s*\((?:today|now|сейчас) [^()]*\)", "", l)  # an internal aside «(сейчас …)» / «(now …)», both languages alike; a fact the designer needs is written without brackets
        l = re.sub(r"\s*\((?:scripts/)[^)]*\)", "", l)
        l = re.sub(r"\s*(\((?:[^()]*?)(?:our debt|наш долг)[^()]*\)|[;.]?[^.;()]*(?:our debt|наш долг)[^.;()]*(?:, [^.;]*)?(?=[.;]|$))", "", l)
        if lang == "EN":
            l = re.sub(r"\s*«[^«»]*«[^«»]*»[^«»]*»", lambda m: "" if re.search("[А-Яа-яЁё]", m.group()) else m.group(), l)
            l = re.sub(r"\s*«[^«»]*[А-Яа-яЁё][^«»]*»", "", l) if re.search(r"\((?:owner|the owner) [\d.]+ «", l) else l
        l = re.sub(r";\s*(?:owner|владелец) 20\.11 «[^»]*»\)", ")", l)
        l = re.sub(r"\s*\((?:the )?(?:owner|владелец|владельца) [\d.]+(?:[a-z])?(?: «(?:[^«»]|«[^«»]*»)*»)?\)", "", l)
        l = re.sub(r",? ?(?:the )?(?:owner|владелец) [\d.]+(?: «(?:[^«»]|«[^«»]*»)*»)?(?=[;)])", "", l)
        # what the cuts leave behind: «(; x)», «(, x)», «(x; )», «()»
        l = re.sub(r"\(\s*[;,]\s*", "(", l); l = re.sub(r"\s*[;,]\s*\)", ")", l); l = re.sub(r"\s*\(\s*\)", "", l)
        l = l.replace(" (from our open questions)", "").replace(" (из наших открытых вопросов)", "")
        out.append(l)
    if not cut:
        raise ValueError("no «Found along the way» / «Найдено по ходу» heading to cut at")
    return "\n".join(out).rstrip() + "\n"


def leftovers(out):
    """(node/узел words outside ↳ lines, internal traces) left in the copy, as (line number, line) lists."""
    # the server is «the node» only to us: any form of node/nodes/узел/узла/узлу/узлом left in the copy is a leak (found 29.11: «узел» slipped past «узл»)
    return ([(i + 1, l) for i, l in enumerate(out) if not l.lstrip().startswith("↳") and re.search(NODE, l, re.I)],
            [(i + 1, l) for i, l in enumerate(out) if re.search(TRACE, l)])


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    L = open(src).read().split("\n")
    res = copy("\n".join(L), "EN" if "_EN" in dst else "RU")
    open(dst, "w").write(res)
    out = res.split("\n")
    txt = "\n".join(out)
    print(dst, len(L), "->", len(out), "| left:", {k: len(re.findall(k, txt)) for k in
          ("↳", r"\.ts:", r"\.md:", "scripts/", "docs/", "our debt|наш долг", "BACKEND_GAPS", NODE)})
    hits, t2 = leftovers(out)
    for n, l in hits: print(f"{dst}:{n} internal word «{re.search(NODE + r'\w*', l, re.I).group()}»: {l.strip()[:80]}")
    for n, l in t2: print(f"{dst}:{n} internal trace «{re.search(TRACE, l).group()}»: {l.strip()[:80]}")
    sys.exit(1 if hits or t2 else 0)
