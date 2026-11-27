#!/usr/bin/env python3
"""The Bash sandbox is not loosened (T-008 A5).

Reads the project, local and global Claude settings and fails when any of them:
- lists in sandbox.excludedCommands something outside the base set of T-022/T-023
  (flow itself and read-only docker commands);
- sets dangerouslyDisableSandbox or sandbox.allowUnsandboxedCommands to true.
The global file must exist, so a missing file never makes the check pass empty.

Usage: check-sandbox-settings.py [settings.json ...]   (default: the three real files)
"""
import json
import sys
from pathlib import Path

BASE = {
    "flow *", "python3 ~/.claude/flow/flow.py *",
    "docker ps", "docker ps *", "docker logs *", "docker images", "docker images *", "docker inspect *",
    "docker compose ps", "docker compose ps *", "docker compose logs *",
}
GLOBAL = Path.home() / ".claude/settings.json"
DEFAULT = [Path(".claude/settings.json"), Path(".claude/settings.local.json"), GLOBAL]


def problems(path):
    data = json.loads(path.read_text())
    sandbox = data.get("sandbox") or {}
    found = []
    extra = sorted(set(sandbox.get("excludedCommands") or []) - BASE)
    if extra:
        found.append(f"excludedCommands beyond the base set: {extra}")
    if data.get("dangerouslyDisableSandbox") is True or sandbox.get("dangerouslyDisableSandbox") is True:
        found.append("dangerouslyDisableSandbox is true")
    if sandbox.get("allowUnsandboxedCommands") is True:
        found.append("allowUnsandboxedCommands is true")
    return found


def main(arguments):
    paths = [Path(item) for item in arguments] or DEFAULT
    if not arguments and not GLOBAL.is_file():
        print(f"RED: {GLOBAL} is missing")
        return 1
    failed = 0
    for path in paths:
        if not path.is_file():
            print(f"skip {path}: no file")
            continue
        found = problems(path)
        print(f"{path}: " + ("; ".join(found) if found else "ok"))
        failed += bool(found)
    print("RED: sandbox loosened" if failed else "OK: sandbox not loosened")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
