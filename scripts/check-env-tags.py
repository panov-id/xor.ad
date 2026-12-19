#!/usr/bin/env python3
"""T-076 A2: dev and staging carry the release/1.0.0 image and a moderator; prod is untouched.

Usage: check-env-tags.py <environments.toml> [--expect sha-xxxxxxx]

- env.prod must equal env.prod in HEAD:relay/wizard/environments.toml (this task never moves prod);
- env.dev and env.staging image_tag must equal the expected tag (the GHCR image built from release/1.0.0
  merged into dev) and must not be one of the tags they carried before;
- env.dev and env.staging must set moderator_url.
Exit 0 when all hold, 1 with one line per failure otherwise.
"""
import subprocess
import sys
import tomllib
from pathlib import Path

EXPECTED = "sha-7c90106"  # relay.yml build of dev at 7c901062 (first green relay CI after T-081, 19.12)
OLD = {"sha-622a848", "v2026.8.14-gc3d10fb", "sha-78eb1fb"}
REPO_PATH = "relay/wizard/environments.toml"


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 2
    path = Path(argv[0]).resolve()
    expected = EXPECTED
    if "--expect" in argv:
        expected = argv[argv.index("--expect") + 1]
    current = tomllib.loads(path.read_text())
    repo = subprocess.run(["git", "-C", str(path.parent), "rev-parse", "--show-toplevel"],
                          capture_output=True, text=True, check=True).stdout.strip()
    head = tomllib.loads(subprocess.run(["git", "-C", repo, "show", f"HEAD:{REPO_PATH}"],
                                        capture_output=True, text=True, check=True).stdout)
    fails = []
    if current["env"].get("prod") != head["env"].get("prod"):
        fails.append("env.prod differs from HEAD — this task must not touch prod")
    for env in ("dev", "staging"):
        block = current["env"].get(env, {})
        tag = block.get("image_tag", "")
        if tag in OLD:
            fails.append(f"env.{env}.image_tag = {tag} — still the old image")
        elif tag != expected:
            fails.append(f"env.{env}.image_tag = {tag!r}, expected {expected}")
        if not block.get("moderator_url"):
            fails.append(f"env.{env}.moderator_url is not set")
    for line in fails:
        print("FAIL", line)
    if fails:
        return 1
    print(f"OK dev and staging = {expected} with moderator_url; prod as in HEAD")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
