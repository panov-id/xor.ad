#!/usr/bin/env python3
"""Every long-running compose service is calm (owner 13.11.2026: «что блять тормозит сука в корне … починить чтобы не жрало ресурс»).
Root cause measured that day: healthchecks every 2 s in ~40 containers (each one a runc exec), and web-adv's
`wget https` left one zombie ssl_client per check under `npm run preview` (PID 1 does not reap): 2825, earlier ~18 000.
Rule checked on each service that has a healthcheck, read from the compose files themselves:
  - init: true                         a reaper as PID 1, so healthcheck children never pile up as zombies;
  - healthcheck interval >= 30s        steady state is cheap; start_interval keeps start-up fast.
Usage: compose-calm.test.py [compose.yml ...]  (default: docker-compose*.yml next to the repo root).
Prints "calm N of M"."""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted(root.glob("docker-compose*.yml"))


def seconds(v: str) -> float:
    total = 0.0
    for n, u in re.findall(r"([\d.]+)(ms|h|m|s)", v):
        total += float(n) * {"ms": 0.001, "s": 1, "m": 60, "h": 3600}[u]
    return total


def services(text: str):
    """(name, body) for each service under top-level `services:`: a line indented by exactly 2 opens one,
    the next such line or a top-level key closes it; comments and blank lines belong to the open one."""
    out, name, body, inside = [], None, [], False
    for line in text.splitlines():
        if re.match(r"^\S", line) and not line.startswith("#"):
            if name:
                out.append((name, "\n".join(body)))
            name, body = None, []
            inside = line.startswith("services:")
            continue
        m = re.match(r"^  ([A-Za-z0-9_.-]+):", line) if inside else None
        if m:
            if name:
                out.append((name, "\n".join(body)))
            name, body = m.group(1), []
        elif name:
            body.append(line)
    if name:
        out.append((name, "\n".join(body)))
    return out


bad, seen = [], 0
for f in files:
    for name, body in services(f.read_text()):
        hc = re.search(r"healthcheck:(.*?)(?=^    \S|\Z)", body, re.M | re.S)
        if not hc or re.search(r"disable:\s*true", hc.group(1)):
            continue
        seen += 1
        iv = re.search(r"\binterval:\s*([\w.]+)", hc.group(1))
        if not iv or seconds(iv.group(1)) < 30:
            bad.append(f"{f.name}:{name}: healthcheck interval {iv.group(1) if iv else 'default'} < 30s")
        if not re.search(r"^    init:\s*true\b", body, re.M):
            bad.append(f"{f.name}:{name}: no init: true (healthcheck children pile up as zombies)")
print(f"compose services with a healthcheck: calm {seen - len({b.split(':')[1] for b in bad})} of {seen}")
if seen == 0:
    sys.exit("FAIL: no service with a healthcheck found: the parser no longer sees them")
if bad:
    sys.exit("FAIL:\n  " + "\n  ".join(bad))
print("OK")
