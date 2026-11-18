# Уборка xor.ad — список на одобрение (14.11.2026)

Опись: `scripts/cleanup-inventory.py`, 4663 строки (4596 в git, 2 не в git, 65 игнорируемых).
Две волны линз, покрытие 4663 из 4663 (сводка `merge.py`). Удаление — волна 3, ниже.
Удаление файлов из git обратимо через историю; удаление игнорируемого и worktree — нет.

**Волна 3, 14.11 (слово владельца «да удаляй все старое нафиг»): сделано §2, §3, §4, §5 (кроме 7 файлов, которые называет код), §6 частично, §8 (`testing/redesign` без брифа, `output`), три бумаги Hetzner.**
Оставлено: `web/src/brands/*/scenes/port.svg` (импортирует `web/src`), `app/src/screens/pin-door.tsx` (не подключён, но его читает `pin-flow.test.ts`: разобрать),
`deploy/build-panel.sh`, `deploy/bunny-*` (3), `scripts/add-signed-operation-refs.py`, `scripts/fix-openapi-flow-descriptions.py` и его тест, `docs/reviews/crypto-attack-2026-11-02_EN.md`.
`social/` в sosed.place удалён командой владельца (`!`); в его `.gitignore` осталась строка про `social/`, там же 6 чужих незакоммиченных правок.
Не сделано: дубли шрифтов (§5); worktree (§8).

## §1 Никогда не удалять
- `docs/dpa-2026-09-21.pdf` (договор Hetzner с адресом владельца, вне git; подписи в файле нет). Три остальных PDF Hetzner удалены 14.11.
- Секреты и состояние: `deploy/.env.deploy`, `relay/wizard/secrets.env`, `relay/wizard/inventory.toml`, `deploy/.sosed-resend-domain.json`.
- `docs/legal-archive`, `relay/node/legal`, `relay/node/db`, `docs/newdesign4` (с `kit`, 252 МБ).
- `app/src/nd4/raw` (849 файлов): неподключённые экраны архива, очередь работы (`scripts/design/nd4-map.py:62`).

## §2 Старые дизайн-папки (решено владельцем 14.11)
`docs/newdesign` (152), `docs/newdesign3` (4, 91 МБ), `docs/newsdesign` (33, 31 МБ), `docs/newdesing2` (игнорируется, на диске).
Сначала убрать зависимости, иначе упадут тесты:
- `scripts/run-app-unit-tests.sh:12` монтирует `docs/newdesign/proto`;
- `scripts/design/frontend-tokens.py:13`, `proto-extract*.py`, `proto-pairs*`, `crowd.mjs`, `nd4-inventory.py:19`, `newdesign-inventory.py:142`;
- `docs/GOALS_RU.md:16` ссылается на прототип (блок цели 26.10).

## §3 Старые листы panel/design (358 файлов, 6 МБ)
`adaptive-*`, `screen-*`, `sheets*`, `*-mockup.svg`, `web/design/comic` и их проверки: `build-design-sheets.py`,
`check-design-sheets.sh`, `check-design-text.sh`, `design-kit-share.py`, `adaptive-sheets.py`, `brand-sheets.sh`,
`check-adaptive.*`, `check-screens-drawn.sh`, `check-strict.py`, `compare-web.mjs`, `shoot-web.sh`, `sosed-sheets.py`,
`neighbro-sheets.py`, `web-design-map.tsv` и их тесты. Перед удалением убрать их из `check-all.sh` и прогнать.

## §4 Документы-история (около 280 файлов, 122 МБ)
Датированные `docs/reviews`, `reports`, `measurements`, PDF-отчёты `docs/report-2026-*.pdf`,
`APP_MAP`, `APP_FIX_PLAN`, `PLAN_SOSED_PROTO`, `NEWDESIGN_PLAN`, `marketing-plan`, PDF «Инфраструктура» (22.07).

## §5 Разовые скрипты (40) и дубли
- Отработавшие: `deploy/golive-*`, `bunny-api-cutover`, `bunny-seo-index-redirect`, `setup-*-email.sh` с `*-records.json`,
  `fix-improvmx-mxpref`, `migrate-tenants-*`, `backfill-pageviews-remote`, `fix-rules-quota-claim*`,
  `fix-openapi-flow-descriptions` с тестом, `relay/moderation-bench/check_*.py`. Каждый перед удалением сверить с живой средой.
- `check-pg-resilience.sh` и `break-*.sh` остаются, если их перезапускают.
- Дубли: `deploy/build-panel.sh` (= `scripts/build-panel.sh`), `relay/wizard/set_relay_secret.py`, 8 шрифтов = `fonts/comic-*.ttf`
  (сначала перевести ссылки), `docs/newsdesign/neighbro-5-static-tablet-desktop.zip` (sha256 совпадает).

## §6 Мёртвый код (проверено поиском)
`app/src/screens/tables/icons.ts`, `app/src/screens/me/EditAge.tsx`, `app/src/screens/pin-door.tsx` (с частью `pin-flow.test.ts`).
`app/src/brands/sosed/index.ts` живой: псевдоним `@brand`, `app/tsconfig.json:22`.

## §7 Старый веб-клиент web/src (172 файла) — вывести отдельной задачей
Его поднимает `docker-compose.web.yml`, на него ходят e2e обоих брендов. Порядок: перевести e2e на `app/`,
затем убрать `web/src`, `web/Dockerfile` и сервис. Что ещё импортирует `web/src` — НЕ ПРОВЕРЕНО, проверить поиском до плана.

## §8 Диск вне git (необратимо)
Второе чтение сняло с удаления (единственные копии, не пересобираются):
- `testing/redesign/2026-10-15/brief`: бриф, концепт, шрифты (651 файл, 96 МБ). Остальные 707 МБ `testing/redesign`
  (debug-снимки, прогоны `app-2026-10-16/17`) пересобираемы;
- `output`: A3-постеры, генератора нет;
- `relay/moderation-bench/evaluation.json` (читают `summarize.py:52`, `check_truncation.py:14`);
- `docs/reviews/CROWD_INTERACTION_PLAN_RU.md` (читает `scripts/flow/crowd-plan.test.mjs:39`);
- `docs/newdesing2` содержит `sosed-limassol-A3-*.pdf` (87 МБ, единственная копия): по решению 14.11 удаляется, A3-PDF — подтвердить.
Пересобираемое: `testing/screenshots` 0,4 ГБ, `testing/walk-svg` 0,3 ГБ, `panel/node_modules` 0,3 ГБ, `relay/local/data`, `docs/map.sqlite`. Worktree: 19 без потерь — удалить; 25 с работой, которой нет в release, и 7 частично —
разбор по каждому (НЕ ПРОВЕРЕНО: оценка линзы, прерванной защитой модели).
4 сироты без git (`par-W3`, `par-W3b`, `wd5-before`, `wd5-before.log`) — решение владельца.

## §9 Память проекта
58 заметок в историю (`handoffs-archive.md`), 4 починить ссылки, `probes-2026-09-25` удалить; 64 дефекта графа (`scripts/ontology.py --check`).

## §10 Безопасность
`relay/wizard/Dockerfile:10` `COPY . .` без `.dockerignore`; `.gitignore` без дампов, логов, HAR; проверить `deploy/.env.deploy.example:61`.
