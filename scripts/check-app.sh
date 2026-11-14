#!/usr/bin/env bash
# The new shell (app/): token file fresh, types, build — in containers (rule 12).
# node_modules come from a volume keyed by the lock file, filled once.
#
#   scripts/check-app.sh     exit 0 green, 1 a check failed, 2 spoiled run
set -uo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node_image="node:24.21.0-alpine"
py_image="python:3.13-alpine"
fail=0
# Every container runs with --init and --cpus=2 (13.11.2026; --cpus: one check took a whole box for minutes): without it the command is PID 1, which ignores SIGTERM,
# so `timeout` and Ctrl-C left nd4-extract.py --check running for good and copies piled up.
step(){ echo "== $1"; }

step "app-tokens.py --check"
docker run --rm --init --cpus=2 --user "$(id -u):$(id -g)" -v "$root":/repo:ro -w /repo "$py_image" \
  python3 -I scripts/design/app-tokens.py --check || fail=1

step "app-i18n-keys.py (no key twice in a language, every called key there)"
docker run --rm --init --cpus=2 --network none --user "$(id -u):$(id -g)" -v "$root":/repo:ro -w /repo "$py_image" \
  python3 -I scripts/design/app-i18n-keys.py /repo || fail=1

step "nd4-extract.py --check (screens generated from docs/newdesign4 are fresh)"
# color_table is kept between runs in a volume, keyed by the script and archive hashes (13.11.2026: minutes per run)
docker volume create nd4-extract-cache >/dev/null
docker run --rm --init --cpus=2 -v nd4-extract-cache:/m alpine:3 chown "$(id -u):$(id -g)" /m
docker run --rm --init --cpus=2 --network none --user "$(id -u):$(id -g)" -e ND4_CACHE=/cache -v nd4-extract-cache:/cache -v "$root":/repo:ro -w /repo "$py_image" \
  timeout 600 nice -n 10 python3 -I scripts/design/nd4-extract.py --check || { echo "nd4-extract.py --check failed or ran over 600 s"; fail=1; }

step "no raw px in app/src (sizes live in app/tokens)"
# a file made from the owner's material carries the material's own sizes (rule 40): only the exact paths the generator
# owns (nd4-extract.py --list) are exempt, and the generator must reproduce them (--check above) (panel 31.10, security 2)
owned="$(docker run --rm --init --cpus=2 --network none --user "$(id -u):$(id -g)" -v "$root":/repo:ro -w /repo "$py_image" python3 -I scripts/design/nd4-extract.py --list)" || fail=1
if grep -rEn '[0-9]px' "$root/app/src" --include='*.css' --include='*.ts' --include='*.tsx' | sed "s#^$root/##" \
   | grep -vF -f <(printf '%s:\n' $owned); then
  echo "raw px outside app/tokens: add a token to app/tokens/layout.css"; fail=1
fi

if [ ! -f "$root/app/package-lock.json" ]; then
  echo "check-app: SPOILED — app/package-lock.json missing"; echo "check-app: RED (spoiled run)"; exit 2
fi
lock="$(sha1sum "$root/app/package-lock.json" | cut -c1-12)"
vol="app-node-modules-$lock"
docker volume create "$vol" >/dev/null
# the volume is created root-owned; hand it to the runner once
docker run --rm --init --cpus=2 -v "$vol":/m alpine:3 chown "$(id -u):$(id -g)" /m
depth_vol="depth-node-modules-$(sha1sum "$root/depth/package-lock.json" | cut -c1-12)"   # depth/core's own deps (hash-wasm): a clean checkout has none
docker volume create "$depth_vol" >/dev/null
docker run --rm --init --cpus=2 -v "$depth_vol":/m alpine:3 chown "$(id -u):$(id -g)" /m

# depth/core imports hash-wasm from depth/node_modules: a volume keyed by depth's lock (a worktree has no
# depth/node_modules on the disk, and the host's must not be what makes this green).
depth_vol="depth-node-modules-$(sha1sum "$root/depth/package-lock.json" | cut -c1-12)"
docker volume create "$depth_vol" >/dev/null
docker run --rm --init --cpus=2 -v "$depth_vol":/m alpine:3 chown "$(id -u):$(id -g)" /m

step "tsc --noEmit + vite build"
out="$(mktemp -d)"; trap 'rm -rf "$out"' EXIT
chmod 777 "$out"
timeout 600 docker run --rm --init --cpus=2 --user "$(id -u):$(id -g)" -e HOME=/tmp -e npm_config_cache=/tmp/npm \
  -v "$root":/repo -v "$vol":/repo/app/node_modules -v "$depth_vol":/repo/depth/node_modules -v "$out":/out \
  -w /repo/app "$node_image" sh -c '
    [ -f ../depth/node_modules/.lock-ok ] || { (cd ../depth && npm ci --no-audit --no-fund >/dev/null 2>&1) && touch ../depth/node_modules/.lock-ok; } || { echo "SPOILED: npm ci in depth failed"; exit 3; }
    [ -f node_modules/.lock-ok ] || { npm ci --no-audit --no-fund >/dev/null 2>&1 && touch node_modules/.lock-ok; } || { echo "SPOILED: npm ci failed"; exit 3; }
    [ -f ../depth/node_modules/.lock-ok ] || { (cd ../depth && npm ci --no-audit --no-fund >/dev/null 2>&1) && touch ../depth/node_modules/.lock-ok; } || { echo "SPOILED: npm ci in depth failed"; exit 3; }
    npx tsc --noEmit -p . || exit 1
    npx vite build --outDir /out/dist --emptyOutDir || exit 1
    if grep -rEl "fonts\.(googleapis|gstatic)" /out/dist; then echo "external font URL in dist"; exit 1; fi
  '
rc=$?
[ "$rc" -eq 3 ] && { echo "check-app: RED (spoiled run)"; exit 2; }
[ "$rc" -ne 0 ] && fail=1

if [ "$fail" -ne 0 ]; then echo "check-app: RED"; exit 1; fi
echo "check-app: GREEN (tokens fresh, tsc 0 errors, vite build ok, no external font URLs)"
