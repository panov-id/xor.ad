# Самые длинные русские строки мест, 18 экранов архива

Источник: EN-строки экрана из `app/src/nd4/raw/sNNN-*-phone.gen.tsx`; для каждой ищется ключ с точно таким же EN в строках приложения (`strings()` из `scripts/designer-pack/pack.py`: i18n.ts, depth, web); для экранов мастера ещё `app/src/nd4/texts/wizard-*.{en,ru}.json` (ключ `wizard-N:<EN>`). Найден ключ: берётся его RU.

Правило: место = элемент экрана, здесь каждая найденная строка экрана — своё место (точного деления нет, место названо её EN); если на один EN есть несколько ключей, берётся самая длинная RU. Генерация: `scripts/design-canvas/ru-longest.py`.

## Легенда

- «наш текст: N» на кадре nr-NNN: сколько строк этого экрана не нашлось в приложении и написано нами.
- «наше: фокус» и «наше: фон кнопок …»: наши решения вместо архива (кольцо фокуса, фон ради контраста).
- Исключение (032): экран без строк приложения, предел длины берётся из кода.

## Строки приложения

| экран | место (EN) | ключ | RU | символов |
|---|---|---|---|---|
| 001 | The people on your street. | app.site.tagline | Люди с твоей улицы. | 19 |
| 001 | Terms | app.legal.terms | Условия | 7 |
| 001 | Privacy | app.legal.privacy | Приватность | 11 |
| 001 | English | web.lang.self | Русский | 7 |
| 001 | Continue | app.cabinet.continue | Продолжить | 10 |
| 001 | Language | app.cabinet.language | Язык | 4 |
| 002 | Who are you? | app.reg.who | Кто вы? | 7 |
| 002 | Neighbours see this only | app.reg.who_1 | Соседи увидят это, только | 25 |
| 002 | after you both like. | app.reg.who_2 | когда вы оба поставите лайк. | 28 |
| 002 | Name | app.cabinet.name | Название | 8 |
| 002 | Age | app.reg.age | Возраст | 7 |
| 002 | Terms | app.legal.terms | Условия | 7 |
| 002 | and | board.and |  и  | 3 |
| 002 | Privacy | app.legal.privacy | Приватность | 11 |
| 002 | Already have sosed? | app.reg.have | Уже есть sosed? | 15 |
| 002 | Paper code | app.reg.have_code | Бумажный код | 12 |
| 002 | Move from another device | app.reg.have_move | Переезд с другого устройства | 28 |
| 002 | Continue | app.cabinet.continue | Продолжить | 10 |
| 017 | Skip | app.intro.skip | Пропустить | 10 |
| 017 | 120 m | wizard-1:120 m | 120 м | 5 |
| 017 | Too many lemons — take some | wizard-1:Too many lemons — take some | Лимонов слишком много — берите | 30 |
| 017 | 350 m | wizard-1:350 m | 350 м | 5 |
| 017 | Swim at 7? | wizard-1:Swim at 7? | Купаться в 7? | 13 |
| 017 | here | app.my.here | здесь | 5 |
| 017 | Tavli tonight at the kafeneio? | wizard-1:Tavli tonight at the kafeneio? | Нарды вечером в кафенио? | 24 |
| 017 | Say it to your street | wizard-1:Say it to your street | Скажите своей улице | 19 |
| 017 | A short phrase for people nearby. | wizard-1:A short phrase for people nearby. | Короткая фраза для тех, кто рядом. | 34 |
| 017 | It lives a few hours, then fades. | wizard-1:It lives a few hours, then fades. | Она живёт несколько часов и гаснет. | 35 |
| 017 | Next | app.solo.next | Следующая | 9 |
| 018 | Skip | app.intro.skip | Пропустить | 10 |
| 018 | 350 m | wizard-1:350 m | 350 м | 5 |
| 018 | Swim at 7? Bring goggles. | wizard-2:Swim at 7? Bring goggles. | Купаться в 7? Возьмите очки. | 28 |
| 018 | You both liked · Eleni, 34 | wizard-2:You both liked · Eleni, 34 | Вы отметили друг друга · Элени, 34 | 34 |
| 018 | Hi! The kiosk by the steps? | wizard-2:Hi! The kiosk by the steps? | Привет! У киоска возле лестницы? | 32 |
| 018 | Yes, see you at 7 🙂 | wizard-2:Yes, see you at 7 🙂 | Да, до встречи в 7 🙂 | 20 |
| 018 | Like a phrase | wizard-2:Like a phrase | Отметьте фразу | 14 |
| 018 | When you both like, you can talk. | wizard-2:When you both like, you can talk. | Если отметили друг друга, можно поговорить. | 43 |
| 018 | Names show only then. | wizard-2:Names show only then. | Имена видны только тогда. | 25 |
| 018 | Next | app.solo.next | Следующая | 9 |
| 018 | Like | app.site.like | Отметь | 6 |
| 031 | All | app.feed.kind.all | Все | 3 |
| 031 | Neighbours | app.feed.kind.neighbours | Соседи | 6 |
| 031 | Activities | app.feed.kind.activities | Занятия | 7 |
| 031 | Things | app.feed.kind.things | Вещи | 4 |
| 031 | 350 m | wizard-1:350 m | 350 м | 5 |
| 031 | Swim at 7? Bring goggles. | wizard-2:Swim at 7? Bring goggles. | Купаться в 7? Возьмите очки. | 28 |
| 031 | 120 m | wizard-1:120 m | 120 м | 5 |
| 031 | Liked | web.likes.title | Лайкнутое | 9 |
| 031 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 032 | 350 m | wizard-1:350 m | 350 м | 5 |
| 079 | All | app.feed.kind.all | Все | 3 |
| 079 | Durak | wizard-3:Durak | Дурак | 5 |
| 079 | 450 m · 3 of 4 | wizard-3:450 m · 3 of 4 | 450 м · 3 из 4 | 14 |
| 079 | sit | app.nt.sit | сесть | 5 |
| 079 | Chess | wizard-3:Chess | Шахматы | 7 |
| 079 | 600 m · 1 of 2 | wizard-3:600 m · 1 of 2 | 600 м · 1 из 2 | 14 |
| 079 | New table | web.newTable.title | Новый стол | 10 |
| 079 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 080 | All | app.feed.kind.all | Все | 3 |
| 080 | New table | web.newTable.title | Новый стол | 10 |
| 080 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 080 | Durak | wizard-3:Durak | Дурак | 5 |
| 080 | Chess | wizard-3:Chess | Шахматы | 7 |
| 108 | you both liked · say hi | app.talks.offers_head | вы оба отметили · поздоровайтесь | 32 |
| 108 | talks | web.nav.inbox | разговоры | 9 |
| 108 | 120 m | wizard-1:120 m | 120 м | 5 |
| 108 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 109 | A talk opens when you both like a phrase. | app.talks.empty_line | Беседа открывается, когда фраза нравится вам обоим. | 51 |
| 109 | It fades together with the phrase. | app.talks.empty_line2 | Она гаснет вместе с фразой. | 27 |
| 109 | See phrases nearby | app.likes.empty_go | Смотреть фразы рядом | 20 |
| 109 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 125 | Look | app.theme.title | Вид | 3 |
| 125 | Step away | app.me.away | Отойти | 6 |
| 125 | Documents | web.legal.title | Документы | 9 |
| 125 | Restrictions | app.me.restrictions | Ограничения | 11 |
| 125 | here | app.my.here | здесь | 5 |
| 125 | Tavli tonight at the kafeneio? | wizard-1:Tavli tonight at the kafeneio? | Нарды вечером в кафенио? | 24 |
| 125 | Neighbours see your name and age only after you both like. | app.me.foot | Соседи видят ваше имя и возраст, только когда симпатия взаимна. | 63 |
| 125 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 126 | Look | app.theme.title | Вид | 3 |
| 126 | Step away | app.me.away | Отойти | 6 |
| 126 | Documents | web.legal.title | Документы | 9 |
| 126 | Restrictions | app.me.restrictions | Ограничения | 11 |
| 126 | here | app.my.here | здесь | 5 |
| 126 | Tavli tonight at the kafeneio? | wizard-1:Tavli tonight at the kafeneio? | Нарды вечером в кафенио? | 24 |
| 126 | Neighbours see your name and age only after you both like. | app.me.foot | Соседи видят ваше имя и возраст, только когда симпатия взаимна. | 63 |
| 126 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 148 | offers for the people nearby | app.cabinet.word_sub | предложения для людей рядом | 27 |
| 148 | Sign in | app.cabinet.sign_in | Вход | 4 |
| 148 | We e-mail you a sign-in link | app.cabinet.how | Пришлём ссылку для входа на почту | 33 |
| 148 | no passwords | app.cabinet.how_sub | без паролей | 11 |
| 148 | For cafés, bars, shops and studios | app.cabinet.who | Для кафе, баров, магазинов и студий | 35 |
| 148 | Send link | app.cabinet.send_link | Прислать ссылку | 15 |
| 149 | offers for the people nearby | app.cabinet.word_sub | предложения для людей рядом | 27 |
| 160 | All seats taken | app.start.head | Все места заняты | 16 |
| 160 | You | app.start.you | Вы | 2 |
| 160 | ready | app.start.ready | готов | 5 |
| 160 | getting ready | app.start.getting | собирается | 10 |
| 160 | Rules | app.legal.guidelines | Правила | 7 |
| 160 | Ready | app.start.go | Готов | 5 |
| 160 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 160 | Leave | app.spot_feed.leave | Выйти | 5 |
| 161 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 261 | All | app.feed.kind.all | Все | 3 |
| 261 | Neighbours | app.feed.kind.neighbours | Соседи | 6 |
| 261 | Activities | app.feed.kind.activities | Занятия | 7 |
| 261 | Things | app.feed.kind.things | Вещи | 4 |
| 261 | 350 m | wizard-1:350 m | 350 м | 5 |
| 261 | Swim at 7? Bring goggles. | wizard-2:Swim at 7? Bring goggles. | Купаться в 7? Возьмите очки. | 28 |
| 261 | Sponsored | app.ad.sponsored | Реклама | 7 |
| 261 | Fresh bread till 9 at Pane & Co, 300 m | app.ad.native_text | Свежий хлеб до девяти в Pane & Co, 300 м | 40 |
| 261 | native · same size as a phrase | app.ad.native_note | в ленте, размером с фразу | 25 |
| 261 | 120 m | wizard-1:120 m | 120 м | 5 |
| 261 | Liked | web.likes.title | Лайкнутое | 9 |
| 261 | How this screen works | app.tour.help | Как устроен этот экран | 22 |
| 262 | All | app.feed.kind.all | Все | 3 |
| 262 | Neighbours | app.feed.kind.neighbours | Соседи | 6 |
| 262 | Activities | app.feed.kind.activities | Занятия | 7 |
| 262 | Things | app.feed.kind.things | Вещи | 4 |
| 262 | Quiet around here | app.feed.quiet_title | Здесь тихо | 10 |
| 262 | Say the first phrase | app.feed.quiet_say | Сказать первую фразу | 20 |
| 262 | Ad slot | app.ad.slot | Место под рекламу | 17 |
| 262 | Liked | web.likes.title | Лайкнутое | 9 |
| 262 | How this screen works | app.tour.help | Как устроен этот экран | 22 |

## Пользовательский текст

Тексты пишут люди, в приложении их нет. Здесь наш текст: предел приложения и образец ровно в предел (реальная русская фраза, повторённая до N символов).

| экран | место | предел | файл:строка | образец | символов |
|---|---|---|---|---|---|
| 031 | фраза соседа | 128 | relay/node/src/routes/feed.ts:48 | Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимо | 128 |
| 032 | фраза соседа | 128 | relay/node/src/routes/feed.ts:48 | Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимо | 128 |
| 002 | имя | 24 | depth/core/register.ts:12 | Лимонов слишком много —  | 24 |

## Исключения

Экраны без совпадений в строках приложения; у каждого есть строка предела выше.

| экран | причина |
|---|---|

## Наш текст / нет в приложении

Строки архива без русской пары в приложении. Их длину на кадрах держат правила переноса wrap-*; переводить ли их в приложение — решение владельца.

| экран | EN | RU | источник |
|---|---|---|---|
| 001 | sosed | — | наш текст |
| 001 | v 1.0.3 | — | наш текст |
| 001 | Share sosed | — | наш текст |
| 002 | Eleni | — | наш текст |
| 002 | I agree to the | — | наш текст |
| 017 | 3 likes | — | наш текст |
| 017 | fades | — | наш текст |
| 017 | 2 likes | — | наш текст |
| 018 | 1 likes | — | наш текст |
| 018 | fades | — | наш текст |
| 031 | Molos | — | наш текст |
| 031 | · 1 km | — | наш текст |
| 031 | 450 m | — | наш текст |
| 031 | Tavli tonight? | — | наш текст |
| 031 | 600 m | — | наш текст |
| 031 | Free stroller, good shape. Pick it up today. | — | наш текст |
| 031 | 300 m | — | наш текст |
| 031 | Lost a grey cat near Molos. Answers to Mitsos. | — | наш текст |
| 031 | Too many lemons from our tree. Take some, they’re on the bench by the door. | — | наш текст |
| 031 | 80 m | — | наш текст |
| 031 | Water’s off till 3? Anyone know why? | — | наш текст |
| 031 | 200 m | — | наш текст |
| 031 | Bakery still warm | — | наш текст |
| 031 | 150 m | — | наш текст |
| 031 | Walk the dog at 8? | — | наш текст |
| 031 | 2 likes | — | наш текст |
| 031 | fades | — | наш текст |
| 031 | 3 likes | — | наш текст |
| 031 | 6 likes | — | наш текст |
| 031 | you liked | — | наш текст |
| 031 | 1 likes | — | наш текст |
| 031 | 4 likes | — | наш текст |
| 032 | 600 m | — | наш текст |
| 032 | Free stroller, good shape. Pick it up today. | — | наш текст |
| 032 | 300 m | — | наш текст |
| 032 | Lost a grey cat near Molos. Answers to Mitsos. | — | наш текст |
| 032 | 150 m | — | наш текст |
| 032 | Walk the dog at 8? | — | наш текст |
| 032 | 700 m | — | наш текст |
| 032 | Chess on the seafront at 6 | — | наш текст |
| 032 | 900 m | — | наш текст |
| 032 | Yoga on the beach, sunrise, all levels | — | наш текст |
| 032 | 80 m | — | наш текст |
| 032 | Water’s off till 3? Anyone know why? | — | наш текст |
| 032 | 200 m | — | наш текст |
| 032 | Bakery still warm | — | наш текст |
| 032 | 90 m | — | наш текст |
| 032 | Who has a ladder? Need it for ten minutes. | — | наш текст |
| 032 | 250 m | — | наш текст |
| 032 | Found keys with a blue tag at the kiosk. | — | наш текст |
| 032 | Spare tomato seedlings, free | — | наш текст |
| 032 | Molos | — | наш текст |
| 032 | · 1 km | — | наш текст |
| 032 | fades | — | наш текст |
| 032 | 6 likes | — | наш текст |
| 032 | 2 likes | — | наш текст |
| 032 | 3 likes | — | наш текст |
| 032 | 1 likes | — | наш текст |
| 032 | 4 likes | — | наш текст |
| 032 | you liked | — | наш текст |
| 079 | Molos | — | наш текст |
| 079 | · 1 km | — | наш текст |
| 079 | Mine | — | наш текст |
| 079 | Tavli with Nikos | — | наш текст |
| 079 | your move · 4 min left | — | наш текст |
| 079 | open nearby | — | наш текст |
| 079 | Dominoes | — | наш текст |
| 079 | 800 m · 1 of 2 | — | наш текст |
| 079 | start a game | — | наш текст |
| 079 | Tavli | — | наш текст |
| 079 | Checkers | — | наш текст |
| 079 | Dots | — | наш текст |
| 079 | New Tavli table | — | наш текст |
| 079 | New Durak table | — | наш текст |
| 079 | New Chess table | — | наш текст |
| 079 | New Checkers table | — | наш текст |
| 079 | All games | — | наш текст |
| 080 | Molos | — | наш текст |
| 080 | · 1 km | — | наш текст |
| 080 | Mine | — | наш текст |
| 080 | Tavli with Nikos | — | наш текст |
| 080 | your move · 4 min left | — | наш текст |
| 080 | waiting for neighbours | — | наш текст |
| 080 | Durak · your table | — | наш текст |
| 080 | waiting · 2 of 4 · seen within 1 km | — | наш текст |
| 080 | 1 h 40 min | — | наш текст |
| 080 | Chess · your table | — | наш текст |
| 080 | waiting · 1 of 2 | — | наш текст |
| 080 | 25 min | — | наш текст |
| 080 | Tavli | — | наш текст |
| 080 | Checkers | — | наш текст |
| 080 | Dots | — | наш текст |
| 080 | Dominoes | — | наш текст |
| 108 | Eleni | — | наш текст |
| 108 | Andreas | — | наш текст |
| 108 | Maria | — | наш текст |
| 108 | Nikos, 44 | — | наш текст |
| 108 | Your move, neighbour | — | наш текст |
| 108 | Sofia, 52 | — | наш текст |
| 108 | 200 m | — | наш текст |
| 108 | Thank you for the lemons! | — | наш текст |
| 108 | Petros, 36 | — | наш текст |
| 108 | 600 m | — | наш текст |
| 108 | The stroller is yours, come by at 6 | — | наш текст |
| 108 | Kostas, 47 | — | наш текст |
| 108 | 300 m | — | наш текст |
| 108 | Mitsos is home, thanks all! | — | наш текст |
| 108 | fades | — | наш текст |
| 109 | No talks yet | — | наш текст |
| 125 | Eleni, 34 | — | наш текст |
| 125 | Molos · on sosed since May | — | наш текст |
| 125 | Who I see | Кого я вижу | похоже на ключ app.me.hub_visibility (EN иной: Visibility) |
| 125 | Cyprus | — | наш текст |
| 125 | Security | Безопасность | похоже на ключ app.me.hub_security (EN иной: Safety) |
| 125 | Terms v3 | — | наш текст |
| 125 | you now | — | наш текст |
| 125 | Tavli · your table | — | наш текст |
| 125 | waiting · 1 of 2 | — | наш текст |
| 125 | Edit profile | — | наш текст |
| 125 | 2 likes | — | наш текст |
| 125 | fades | — | наш текст |
| 126 | Eleni, 34 | — | наш текст |
| 126 | Molos · on sosed since May | — | наш текст |
| 126 | You can’t post phrases till Friday | — | наш текст |
| 126 | A phrase broke the rules. See why | Посмотреть почему | похоже на ключ app.me.restriction_why (EN иной: See why) |
| 126 | Who I see | Кого я вижу | похоже на ключ app.me.hub_visibility (EN иной: Visibility) |
| 126 | Cyprus | — | наш текст |
| 126 | Security | Безопасность | похоже на ключ app.me.hub_security (EN иной: Safety) |
| 126 | Terms v3 | — | наш текст |
| 126 | 1 active | — | наш текст |
| 126 | you now | — | наш текст |
| 126 | Tavli · your table | — | наш текст |
| 126 | waiting · 1 of 2 | — | наш текст |
| 126 | Edit profile | — | наш текст |
| 126 | 2 likes | — | наш текст |
| 126 | fades | — | наш текст |
| 148 | sosed for venues | — | наш текст |
| 148 | kalinda.cafe@gmail.com | — | наш текст |
| 148 | The link works on any device for 15 minutes. | Ссылка работает на любом устройстве 15 минут. | похоже на ключ app.cabinet.link_note (EN иной: The link works on any device for {n} minutes.) |
| 149 | sosed for venues | — | наш текст |
| 149 | Check your inbox | Проверьте почту | похоже на ключ app.cabinet.sent_title (EN иной: Check your mail) |
| 149 | We sent a link to kalinda.cafe@gmail.com. | — | наш текст |
| 149 | It works for 15 minutes. | — | наш текст |
| 149 | Send again in 0:45 | — | наш текст |
| 160 | Dots · table | — | наш текст |
| 160 | Nikos, 44 | — | наш текст |
| 160 | You start | — | наш текст |
| 160 | chosen at random | — | наш текст |
| 160 | Dots · 5×5 | — | наш текст |
| 160 | 1 min a move | — | наш текст |
| 160 | Starts by itself in 10 s | — | наш текст |
| 161 | Dots rules | — | наш текст |
| 161 | Draw lines | — | наш текст |
| 161 | Take turns joining two dots next to each other. | — | наш текст |
| 161 | Close a box | — | наш текст |
| 161 | The fourth side of a box makes it yours. | — | наш текст |
| 161 | Go again | — | наш текст |
| 161 | Closing a box gives you one more line. | — | наш текст |
| 161 | Win | — | наш текст |
| 161 | Most boxes when the grid is full. | — | наш текст |
| 161 | Full rules with pictures | — | наш текст |
| 261 | Molos | — | наш текст |
| 261 | · 1 km | — | наш текст |
| 261 | 450 m | — | наш текст |
| 261 | Tavli tonight? | — | наш текст |
| 261 | ad slot | — | наш текст |
| 261 | 600 m | — | наш текст |
| 261 | Free stroller, good shape. Pick it up today. | — | наш текст |
| 261 | 300 m | — | наш текст |
| 261 | Lost a grey cat near Molos. Answers to Mitsos. | — | наш текст |
| 261 | Too many lemons from our tree. Take some, they’re on the bench by the door. | — | наш текст |
| 261 | 80 m | — | наш текст |
| 261 | Water’s off till 3? Anyone know why? | — | наш текст |
| 261 | 200 m | — | наш текст |
| 261 | Bakery still warm | — | наш текст |
| 261 | 150 m | — | наш текст |
| 261 | Walk the dog at 8? | — | наш текст |
| 261 | 2 likes | — | наш текст |
| 261 | fades | — | наш текст |
| 261 | 3 likes | — | наш текст |
| 261 | 6 likes | — | наш текст |
| 261 | you liked | — | наш текст |
| 261 | 1 likes | — | наш текст |
| 261 | 4 likes | — | наш текст |
| 262 | Molos | — | наш текст |
| 262 | · 1 km | — | наш текст |
| 262 | No phrases within 1 km right now. | — | наш текст |
| 262 | Yours can be the first one. | — | наш текст |
| 262 | Look further · 3 km | — | наш текст |
| 262 | quiet feed | — | наш текст |
