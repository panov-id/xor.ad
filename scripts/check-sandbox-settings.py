#!/usr/bin/env python3
"""The Bash sandbox is not loosened (T-008 A5).

Reads the project, local and global Claude settings and fails when any of them:
- lists in sandbox.excludedCommands something outside the base set of T-022/T-023
  (flow itself and read-only docker commands);
- sets dangerouslyDisableSandbox (top level or in sandbox), sandbox.allowUnsandboxedCommands or
  sandbox.enableWeakerNestedSandbox to anything but absent or exactly false (the string "true", 1, "yes" are RED);
- has a sandbox that is not an object, or excludedCommands that is not a list of strings;
- is a broken symlink (RED, also for the global file);
- sets sandbox.enabled to false (the sandbox switched off);
- is the global file and does not set sandbox.enabled to true (the one place that switches it on).
The global file must exist and parse, so a missing, empty or unreadable global file is RED. A project
or local file that exists but is unreadable or empty (inside the Bash sandbox the project
.claude/settings.json is masked) is printed as UNVERIFIED, never as a silent skip; invalid JSON is RED.
Also RED: sandbox.enabled present but not exactly true.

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


def loosened(container, key, label, found):
    """RED unless the key is absent or exactly false (a string "true", 1, "yes" are all RED)."""
    if key in container and container[key] is not False:
        found.append(f"{label} is {container[key]!r}, not false")


def problems(data, is_global):
    sandbox = data.get("sandbox", {})
    if not isinstance(sandbox, dict):
        return [f"sandbox is not an object ({sandbox!r})"]
    found = []
    enabled = sandbox.get("enabled")
    if "enabled" in sandbox and enabled is not True:
        found.append(f"sandbox.enabled is {enabled!r}, not true")
    elif is_global and enabled is not True:
        found.append("global sandbox.enabled is not true")
    excluded = sandbox.get("excludedCommands", [])
    if not isinstance(excluded, list) or not all(isinstance(item, str) for item in excluded):
        found.append("excludedCommands is not a list of strings")
    else:
        extra = sorted(set(excluded) - BASE)
        if extra:
            found.append(f"excludedCommands beyond the base set: {extra}")
    loosened(data, "dangerouslyDisableSandbox", "dangerouslyDisableSandbox", found)
    loosened(sandbox, "dangerouslyDisableSandbox", "sandbox.dangerouslyDisableSandbox", found)
    loosened(sandbox, "allowUnsandboxedCommands", "sandbox.allowUnsandboxedCommands", found)
    loosened(sandbox, "enableWeakerNestedSandbox", "sandbox.enableWeakerNestedSandbox", found)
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
        if not GLOBAL.exists() and not GLOBAL.is_symlink():
            print(f"RED: {GLOBAL} is missing")
            failed += 1
    for path in paths:
        is_global = path == GLOBAL
        if path.is_symlink() and not path.exists():
            print(f"RED {path}: broken symlink")
            failed += 1
            continue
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
