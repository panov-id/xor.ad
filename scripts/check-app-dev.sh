#!/usr/bin/env bash
# Живая проверка выкладки приложения на dev (T-077): A1 без флага, A2 --root-is-landing, A3 --node.
#   bash check-app-dev.sh https://dev.sosed.panov.id [--root-is-landing | --node]
# Зависимости: bash, curl, grep, sed. Значение ключа API никогда не печатается.
set -u

ORIGIN="${1:-}"
MODE="${2:-app}"
NODE_URL="https://n1-dev.relay.panov.id"
STAND_KEY="ak_pub_webdev00000000001"      # app/src/config.ts:7 — запасной ключ сборки без секрета
# Лендинг: на живом dev <title>sosed — Good neighbors. Real moments. (2026-12-19), в репо sosed.place/landing/index.html:4 <title>sosed.place — хой, сосед…;
# общий префикс обоих — <title>sosed (маркер приложения — /app/tg-boot.js, он должен отсутствовать).
LANDING_MARK='<title>sosed'
# Публичный путь узла, которому нужен ключ и не нужна подпись:
# relay/node/src/routes/legal.ts:53 GET /legal/manifest; без ключа 401 (legal.ts:21-22).
# /health (health.ts) ключ не требует — для проверки ключа не годится.
NODE_PATH_CHECK="/legal/manifest"

[ -n "$ORIGIN" ] || { echo "usage: check-app-dev.sh <origin> [--root-is-landing | --node]" >&2; exit 2; }
ORIGIN="${ORIGIN%/}"
case "$MODE" in
  app|--root-is-landing|--node) ;;
  *) echo "usage: check-app-dev.sh <origin> [--root-is-landing | --node]" >&2; exit 2 ;;
esac

T="$(mktemp -d "${TMPDIR:-/tmp}/check-app-dev.XXXXXX")"
trap 'rm -rf "$T"' EXIT

fail() { echo "check-app-dev: FAIL $1 — $2"; exit 1; }

# get <url> <имя> [curl-аргументы…] → $T/<имя>.body, $T/<имя>.hdr; печатает код
get() {
  local url="$1" n="$2"; shift 2
  curl -sS -m 20 -o "$T/$n.body" -D "$T/$n.hdr" -w '%{http_code}' "$@" "$url" 2>"$T/$n.err" || echo "000"
}

# html приложения: /app/ и /app/feed; печатает путь первого модуля в $T/module
check_html() {
  local path code
  for path in /app/ /app/feed; do
    code="$(get "$ORIGIN$path" "h$$")"
    [ "$code" = 200 ] || fail "GET $path" "ожидалось 200, получено $code"
    grep -qF 'src="/app/tg-boot.js"' "$T/h$$.body" \
      || fail "GET $path" 'ожидалось src="/app/tg-boot.js" в html, не найдено'
    grep -oE '<script[^>]*type="module"[^>]*src="/app/assets/[^"]+\.js"|<script[^>]*src="/app/assets/[^"]+\.js"[^>]*type="module"' "$T/h$$.body" \
      | grep -oE '/app/assets/[^"]+\.js' | head -n1 > "$T/module"
    [ -s "$T/module" ] \
      || fail "GET $path" 'ожидалось <script type="module" src="/app/assets/….js"> в html, не найдено'
  done
}

# ассет: 200 и content-type javascript
check_asset() {
  local a="$1" code ct
  code="$(get "$ORIGIN$a" "a$$")"
  [ "$code" = 200 ] || fail "ассет $a" "ожидалось 200, получено $code"
  ct="$(grep -i '^content-type:' "$T/a$$.hdr" | tail -n1 | tr -d '\r' | tr 'A-Z' 'a-z')"
  case "$ct" in
    *javascript*) ;;
    *) fail "ассет $a content-type" "ожидалось javascript, получено ${ct:-пусто} (SPA-fallback отдаёт index вместо ассета?)" ;;
  esac
}

case "$MODE" in
  app)
    check_html
    check_asset "$(cat "$T/module")"
    echo "check-app-dev: OK app ($ORIGIN/app/, /app/feed, $(cat "$T/module"))"
    ;;

  --root-is-landing)
    code="$(get "$ORIGIN/" root)"
    [ "$code" = 200 ] || fail "GET /" "ожидалось 200, получено $code"
    grep -qF "$LANDING_MARK" "$T/root.body" || fail "GET /" "ожидалось «$LANDING_MARK» (лендинг), не найдено"
    ! grep -qF '/app/tg-boot.js' "$T/root.body" || fail "GET /" "ожидалось без /app/tg-boot.js, а корень отдаёт приложение"
    echo "check-app-dev: OK --root-is-landing"
    ;;

  --node)
    check_html
    # модуль и чанки, которые он (и они) импортируют: "./x.js" или "/app/assets/x.js"
    : > "$T/bundle"; : > "$T/seen"
    queue="$(cat "$T/module")"; n=0
    while [ -n "$queue" ] && [ "$n" -lt 40 ]; do
      cur="${queue%%$'\n'*}"
      if [ "$queue" = "$cur" ]; then queue=""; else queue="${queue#*$'\n'}"; fi
      grep -qxF "$cur" "$T/seen" && continue
      echo "$cur" >> "$T/seen"; n=$((n+1))
      code="$(get "$ORIGIN$cur" "c$n")"
      [ "$code" = 200 ] || fail "ассет $cur" "ожидалось 200, получено $code"
      cat "$T/c$n.body" >> "$T/bundle"
      more="$(grep -oE '"(\./|/app/assets/)[A-Za-z0-9_.-]+\.js"' "$T/c$n.body" | tr -d '"' \
        | sed -E 's#^\./#/app/assets/#' | sort -u)"
      [ -n "$more" ] && queue="${queue:+$queue$'\n'}$more"
    done

    grep -qF "$NODE_URL" "$T/bundle" || fail "бандл" "ожидался адрес $NODE_URL в /app/assets/*.js, не найден"
    grep -oE 'ak_pub_[A-Za-z0-9]+' "$T/bundle" | sort -u | grep -vxF "$STAND_KEY" > "$T/keys"
    if [ ! -s "$T/keys" ]; then
      grep -q 'ak_pub_' "$T/bundle" \
        && fail "бандл: стендовый ключ" "ожидался ключ из секрета, не равный стендовому; в бандле только стендовый ak_pub_webdev… (сборка без VITE_API_KEY)"
      fail "бандл" "ожидался ключ вида ak_pub_…, не найден"
    fi
    [ "$(wc -l < "$T/keys")" -eq 1 ] \
      || fail "бандл: ключ" "ожидался один нестендовый ключ, найдено $(wc -l < "$T/keys")"
    KEY="$(cat "$T/keys")"
    echo "ключ: найден, не стендовый, длина ${#KEY}"

    code="$(get "$NODE_URL$NODE_PATH_CHECK" node -H "Origin: $ORIGIN" -H "x-api-key: $KEY")"
    [ "$code" = 200 ] || fail "узел GET $NODE_PATH_CHECK с ключом из бандла" "ожидалось 200, получено $code"
    acao="$(grep -i '^access-control-allow-origin:' "$T/node.hdr" | tail -n1 | sed -E 's/^[^:]*:[[:space:]]*//' | tr -d '\r')"
    [ "$acao" = "$ORIGIN" ] || fail "узел access-control-allow-origin" "ожидалось $ORIGIN, получено ${acao:-пусто}"
    echo "check-app-dev: OK --node ($NODE_URL$NODE_PATH_CHECK → 200, ACAO=$acao)"
    ;;
esac
