#!/usr/bin/env python3
"""The Bash sandbox is not loosened (T-008 A5).

Reads the project, local and global Claude settings and fails when any of them:
- lists in sandbox.excludedCommands something outside the base set of T-022/T-023
  (flow itself and read-only docker commands);
- sets dangerouslyDisableSandbox or sandbox.allowUnsandboxedCommands to true;
- sets sandbox.enabled to false (the sandbox switched off);
- is the global file and does not set sandbox.enabled to true (the one place that switches it on).
The global file must exist and parse, so a missing, empty or unreadable global file is RED. A project
or local file that exists but is unreadable or empty (inside the Bash sandbox the project
.claude/settings.json is masked) is printed as UNVERIFIED, never as a silent skip; invalid JSON is RED.
Also RED: sandbox.enabled present but not exactly true, sandbox.enableWeakerNestedSandbox true.

Usage: check-sandbox-settings.py [--global GLOBAL.json] [settings.json ...]   (default: the three real files;
--global marks which given file is the global one, for mutants)
"""
import json
import sys
from pathlib import Path

BASE = {
    "flow *", "python3 ~/.claude/flow/flow.py *",
    "docker ps", "docker ps *", "docker logs *", "docker images", "docker images *", "docker inspect *",
    "docker compose ps", "docker compose ps *", "docker compose logs *",
}
REPO = Path(__file__).resolve().parents[1]
GLOBAL = Path.home() / ".claude/settings.json"
DEFAULT = [REPO / ".claude/settings.json", REPO / ".claude/settings.local.json", GLOBAL]


def problems(data, is_global):
    sandbox = data.get("sandbox") or {}
    found = []
    enabled = sandbox.get("enabled")
    if "enabled" in sandbox and enabled is not True:
        found.append(f"sandbox.enabled is {enabled!r}, not true")
    elif is_global and enabled is not True:
        found.append("global sandbox.enabled is not true")
    extra = sorted(set(sandbox.get("excludedCommands") or []) - BASE)
    if extra:
        found.append(f"excludedCommands beyond the base set: {extra}")
    if data.get("dangerouslyDisableSandbox") is True or sandbox.get("dangerouslyDisableSandbox") is True:
        found.append("dangerouslyDisableSandbox is true")
    if sandbox.get("allowUnsandboxedCommands") is True:
        found.append("allowUnsandboxedCommands is true")
    if sandbox.get("enableWeakerNestedSandbox") is True:
        found.append("enableWeakerNestedSandbox is true")
    return found


def read(path):
    """(data, None) for a parsed object; (None, (verdict, reason)) otherwise — verdict RED or UNVERIFIED."""
    if not path.is_file():
        return None, ("UNVERIFIED", "not a regular file")
    try:
        text = path.read_text()
    except OSError as error:
        return None, ("UNVERIFIED", f"cannot read ({error.strerror})")
    if not text.strip():
        return None, ("UNVERIFIED", "empty")
    try:
        data = json.loads(text)
    except ValueError as error:
        return None, ("RED", f"not valid JSON ({error})")
    if not isinstance(data, dict):
        return None, ("RED", "not a JSON object")
    return data, None


def main(arguments):
    global GLOBAL
    if arguments[:1] == ["--global"] and len(arguments) > 1:
        GLOBAL = Path(arguments[1])
        arguments = arguments[1:]
    paths = [Path(item) for item in arguments] or DEFAULT
    failed = 0
    if GLOBAL in paths or not arguments:
        if not GLOBAL.exists():
            print(f"RED: {GLOBAL} is missing")
            failed += 1
    for path in paths:
        is_global = path == GLOBAL
        if not path.exists():
            if not is_global:
                print(f"skip {path}: no file")
            continue
        data, bad = read(path)
        if bad:
            verdict, reason = bad
            if is_global:
                verdict = "RED"
            hint = " — check it outside the Bash sandbox" if verdict == "UNVERIFIED" else ""
            print(f"{verdict} {path}: {reason}{hint}")
            failed += verdict == "RED"
            continue
        found = problems(data, is_global)
        print(f"{path}: " + ("; ".join(found) if found else "ok"))
        failed += bool(found)
    print("RED: sandbox loosened or unverifiable" if failed else "OK: sandbox not loosened")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
