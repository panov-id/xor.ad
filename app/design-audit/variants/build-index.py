#!/usr/bin/env python3
"""T-082.4: writes index.html next to the frames v<N>-before-<w>.png / v<N>-after-<w>.png.
Usage: python3 build-index.py <dir with the png>   (the CSS of each variant is app/design-audit/variants/v<N>.css)"""
import html
import os
import sys

BLOCKS = [
    (1, "Выбор языка на заставке (F01/F02, splash-lang)", [390, 1440],
     "Старый k-fact: плитки не влезают по ширине на 390, на 1440 17 коротких названий растянуты на всю панель, у всех одна иконка, нет «Готово».",
     "Список в одну колонку шириной ≤480px по центру, строка 48px с именем языка, без иконок, выбранный подсвечен; на 390 лист снизу. Английской подписи в DOM нет — показано только имя."),
    (2, "Каркас регистрации (F03/F04, node-register-3-check)", [390, 1440],
     "Последний шаг регистрации живёт в другом каркасе: колонка формы 680px вместо 480px на register-1, на 390 нет узора фона.",
     "Колонка формы 480px, как на register-1, и фон с узором из токена --kit-scr-bg."),
    (3, "Лента (F06/F07, node-feed)", [390, 1440],
     "Колонка ленты висит на фоне без панели, в шапке два чёрных круга (поиск, «…»), фон без узора, подпись «no one here yet» прижата к шапке.",
     "Колонка в панели (фон и радиус как nd-panel), отступ 16px, круги шапки navy как остальные кнопки, узор фона из токена --kit-scr-bg."),
    (4, "Пустое место заставки (F12/F13, splash)", [820, 1920],
     "На 820 панель Welcome в полэкрана почти пустая, на 1920 бренд занимает 72% ширины, а форма — узкая полоса с дырой.",
     "Панель Welcome по высоте содержимого, карточка бренда берёт остальное, контейнер ≤1280px по центру."),
    (5, "Выбор места (F05, node-reg-place)", [390, 1440],
     "Четвёртый чип «How far» пустой и на 390 выходит за правый край.",
     "Пустой 4-й чип убран, три чипа 1km / 3km / 10km по 1fr."),
]


def main(d: str) -> None:
    out = ['<!doctype html><meta charset="utf-8"><title>T-082.4 варианты до → после</title>',
           '<style>body{font:15px/1.4 sans-serif;margin:24px;background:#eee;color:#111}h2{margin:36px 0 4px}p{margin:2px 0;max-width:1100px}'
           '.row{display:flex;gap:24px;align-items:flex-start;margin:10px 0 4px;flex-wrap:wrap}figure{margin:0}'
           'figure img{display:block;border:1px solid #888;max-height:520px;max-width:100%}figcaption{font-size:13px;margin-top:4px}'
           'code{background:#ddd;padding:0 4px}</style>',
           '<h1>Варианты «до → после» по топ-5 аудита</h1>',
           '<p>«После» — то же приложение, в которое перед кадром вставлен CSS из <code>app/design-audit/variants/v&lt;N&gt;.css</code> (код приложения не менялся).</p>']
    for n, title, widths, wrong, change in BLOCKS:
        out.append(f'<h2 id="v{n}">{n}. {html.escape(title)}</h2>')
        out.append(f'<p><b>Что не так:</b> {html.escape(wrong)}</p>')
        out.append(f'<p><b>Что меняем:</b> {html.escape(change)}</p>')
        for w in widths:
            figs = []
            for phase, label in (("before", "до"), ("after", "после")):
                f = f"v{n}-{phase}-{w}.png"
                if not os.path.exists(os.path.join(d, f)):
                    raise SystemExit(f"нет кадра {f}")
                figs.append(f'<figure><img src="{f}" loading="lazy"><figcaption>{label} · {w}px · {f}</figcaption></figure>')
            out.append('<div class="row">' + ''.join(figs) + '</div>')
    with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
