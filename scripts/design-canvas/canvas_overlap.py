#!/usr/bin/env python3
"""Пересечения досок холста внутри одной страницы (page) по canvas.json.

Запуск: python3 -I canvas_overlap.py [путь к canvas.json или каталогу project/]
По умолчанию docs/design/canvas/project/canvas.json рядом с репозиторием.
Печатает пары пересекающихся досок (страница, файл, прямоугольник), итог; rc=1 при пересечениях.
Касание краёв (общая граница) не пересечение.
"""
import json
import sys
from pathlib import Path

DEFAULT = Path(__file__).resolve().parents[2] / "docs/design/canvas/project/canvas.json"


def overlaps(boards):
    by_page = {}
    for path, b in boards.items():
        by_page.setdefault(b.get("page"), []).append((path, b))
    pairs = []
    for page, items in by_page.items():
        for i in range(len(items)):
            pa, a = items[i]
            for j in range(i + 1, len(items)):
                pb, b = items[j]
                if (a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"]
                        and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]):
                    pairs.append((page, pa, a, pb, b))
    return pairs


def main(argv):
    p = Path(argv[1]) if len(argv) > 1 else DEFAULT
    if p.is_dir():
        p = p / "canvas.json" if (p / "canvas.json").is_file() else p / "project" / "canvas.json"
    boards = json.loads(p.read_text(encoding="utf-8"))["boards"]
    pairs = overlaps(boards)
    for page, pa, a, pb, b in pairs:
        print(f"OVERLAP [{page}] {pa} ({a['x']},{a['y']},{a['w']}x{a['h']}) x "
              f"{pb} ({b['x']},{b['y']},{b['w']}x{b['h']})")
    print(f"canvas_overlap: {len(pairs)} пересечений в {len(boards)} досках")
    return 1 if pairs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
