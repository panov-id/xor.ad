#!/usr/bin/env bash
# Runs INSIDE the canvas-shots container (tests.compose.yml). The only data exit of `flow compose run` is stdout,
# so the /out result goes there as base64 tar.gz between markers; unpack with scripts/design-canvas/shots-unpack.py.
set -u
: > /out/.started
rc=0
node /work/shots.mjs "$@" || rc=$?
echo "=====CANVAS-SHOTS-TAR-BEGIN====="
tar -C /out -czf - . | base64 -w 0
echo
echo "=====CANVAS-SHOTS-TAR-END====="
png=$(find /out -maxdepth 1 -name '*.png' | wc -l)
echo "canvas-shots: rc=$rc png=$png"
exit "$rc"
