"""Designer copy of the brief: no source lines, no «Found along the way», no internal debt,
process or paths. usage: designer-copy.py <brief.md> <out.md>"""
import re, sys
L = open(sys.argv[1]).read().split("\n")
DROP = ("  ↳ ", "Each line says", "Каждая строка говорит", "- Every open [QUESTION]",
        "- Каждый открытый [ВОПРОС]", "Filled in session", "Заполняется в сессии",
        "_The developer picked", "_Сейчас порог 1000 разработчик")
out, skip, ours = [], False, False
for l in L:
    if re.match(r"## (Found along the way|Найдено по ходу)", l): skip = True; continue
    if skip and l.startswith("## "): skip = False
    if l.startswith(("Above 15, 19 pairs. Ours to fix", "Выше 15, 19 пар. Чиним мы")): ours = True; continue
    if ours and l.startswith(("Out of the count", "Вне счёта", "Disputed, out of the count", "Спорные, вне счёта")): ours = False
    if skip or ours or l.startswith(DROP): continue
    l = re.sub(r"^(Pair|Пара): `[^`]+`\. ", "", l)
    l = re.sub(r"\s*\((?:owner|владелец) 20\.11 «[^»]*»\)", "", l)
    l = re.sub(r"\s*\((?:today|сейчас) [^()]*\)", "", l)
    l = re.sub(r"\s*\((?:scripts/)[^)]*\)", "", l)
    l = re.sub(r"\s*(\((?:[^()]*?)(?:our debt|наш долг)[^()]*\)|[;.]?[^.;()]*(?:our debt|наш долг)[^.;()]*(?:, [^.;]*)?(?=[.;]|$))", "", l)
    if "_EN" in sys.argv[2]:
        l = re.sub(r"\s*«[^«»]*«[^«»]*»[^«»]*»", lambda m: "" if re.search("[А-Яа-яЁё]", m.group()) else m.group(), l)
        l = re.sub(r"\s*«[^«»]*[А-Яа-яЁё][^«»]*»", "", l) if re.search(r"\((?:owner|the owner) [\d.]+ «", l) else l
    l = re.sub(r";\s*(?:owner|владелец) 20\.11 «[^»]*»\)", ")", l)
    l = re.sub(r"\s*\((?:the )?(?:owner|владелец|владельца) [\d.]+(?:[a-z])?(?: «(?:[^«»]|«[^«»]*»)*»)?\)", "", l)
    l = re.sub(r",? ?(?:the )?(?:owner|владелец) [\d.]+(?: «(?:[^«»]|«[^«»]*»)*»)?(?=[;)])", "", l)
    l = l.replace(" (from our open questions)", "").replace(" (из наших открытых вопросов)", "")
    out.append(l)
open(sys.argv[2], "w").write("\n".join(out))
txt = "\n".join(out)
print(sys.argv[2], len(L), "->", len(out), "| left:", {k: len(re.findall(k, txt)) for k in
      ("↳", r"\.ts:", r"\.md:", "scripts/", "docs/", "our debt|наш долг", "BACKEND_GAPS", r"\bnode\b|узл")})
