#!/usr/bin/env python3
"""
Edge-nodes wizard — brings up and manages the decentralized VPS pool.

Model: BOXES host one or more env STACKS (multi-stand). dev+staging share the same
boxes (private, IP-whitelisted); prod uses its own boxes (public). Per box: one
node container per env + a shared Caddy (TLS via DNS-01/Bunny, routes by
hostname "<box>-<env>.<dns_zone>").

Runs in the launchpad Docker image (run.sh) — nothing on the host. Commands:
  status                 show the pool
  provision  [--node id] create the box VM via the provider API (mode=provision)
  dns        [--node id] A records "<box>-<env>" -> box IP for each env
  configure  [--node id] harden ssh + whitelist firewall + deploy all env stacks
  deploy     [--node id] re-sync + rebuild the stacks (rolling)
  pool       [--node id] CUTOVER: add public-env nodes to the geo-steered record
  up         [--node id] provision -> dns -> configure

Secrets from the wizard env (run.sh passes secrets.env). The list is the whole
list on purpose: it used to name half of them, and the half it left out included
the one whose absence makes a prod deploy fail with the wrong explanation.

  storage    BUNNY_STORAGE_ZONE, BUNNY_STORAGE_KEY, BUNNY_STORAGE_HOST?
  mail       RESEND_API_KEY, RESEND_KEYS?, WELCOME_FROM?, PANEL_SENDER?
  dsa        DSA_ESCALATION_EMAILS (personal addresses for watchdog С1)
  dns        BUNNY_API_KEY
  provider   HETZNER_TOKEN (or the provider in use)
  ssh        SSH_PUBLIC_KEY
  node       SESSION_SECRET_DEV / _STAGING / _PROD (one per environment,
             never shared), VAULT_SHARE_KEY_DEV / _STAGING / _PROD (likewise,
             and losing one loses every local history in that environment),
             POSTGRES_PASSWORD, ORIGIN_TOKEN, METRICS_TOKEN,
             PROTOCOL_SUNSET_AT? (unix time the protocol's major version ends;
             unset — no sunset), BACKUP_AGE_ALERT_HOURS? (watchdog С7, default 26)
  images     GHCR_USER, GHCR_TOKEN
  prod gate  GITHUB_TOKEN — read access to the release repo. Without it the
             release check cannot tell "no such release" from "private repo,
             not allowed to look", and prod refuses for the wrong reason.

Idempotent.
"""
from __future__ import annotations

import argparse
import os
import re
import shlex
import uuid
import sys
import tomllib
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent
NODE_DIR = ROOT / "node"
CADDY_DIR = ROOT / "caddy"
INVENTORY = HERE / "inventory.toml"
ENVIRONMENTS = HERE / "environments.toml"
REMOTE_ROOT = "/opt/relay"
CONFIRM_PROD = False  # set from --confirm-prod; gates deploys to public (prod) boxes


# --- inventory --------------------------------------------------------------

def load_inventory(path: Path) -> dict:
    if not path.exists():
        sys.exit(f"no {path.name} — copy inventory.example.toml and fill it in")
    with path.open("rb") as fh:
        inv = tomllib.load(fh)

    # Environment composition — the image tag above all — is tracked in
    # environments.toml, so "which build is on dev" is answerable from history
    # rather than only from the machine that last rolled it. inventory.toml stays
    # out of git and keeps what a public repository must not carry: the boxes'
    # addresses and the IP allowlists. It wins on any key it repeats, so a local
    # experiment is still possible without editing a tracked file.
    if ENVIRONMENTS.exists():
        with ENVIRONMENTS.open("rb") as fh:
            shared = tomllib.load(fh).get("env", {})
        for name, local in inv.get("env", {}).items():
            shared.setdefault(name, {}).update(local)
        inv["env"] = shared
    return inv


def boxes(inv: dict, only: str | None) -> list[dict]:
    return [b for b in inv.get("box", []) if only in (None, b["id"])]


def dns_zone(inv: dict) -> str:
    return inv.get("pool", {}).get("dns_zone", "pool.panov.id")


def host_for(inv: dict, box: dict, env: str) -> str:
    return f"{box['id']}-{env}.{dns_zone(inv)}"


def box_public(inv: dict, box: dict) -> bool:
    return any(inv["env"][e].get("access") == "public" for e in box["envs"])


def _guard_prod(inv: dict, box: dict) -> None:
    """A public (prod) box needs --confirm-prod AND each public env must run a
    PUBLISHED GitHub Release (vX.Y.Z). Publishing the release is the approval."""
    if not box_public(inv, box):
        return
    if not CONFIRM_PROD:
        raise RuntimeError(f"{box['id']} hosts a PUBLIC (prod) env — pass --confirm-prod to deploy")
    import github
    repo = inv.get("pool", {}).get("release_repo", "panov-id/xor.ad")
    for env in box["envs"]:
        if inv["env"][env].get("access") != "public":
            continue
        tag = inv["env"][env].get("image_tag", "")
        if not re.match(r"^v\d+\.\d+\.\d+", tag):
            raise RuntimeError(f"{box['id']}/{env}: image_tag '{tag}' is not a release version "
                               f"(vX.Y.Z) — bump it to the release before deploying prod")
        try:
            published = github.is_published_release(repo, tag)
        except github.CannotCheck as e:
            # Not "the release is missing" — "we could not look". Saying the
            # former sends whoever is deploying to publish something that is
            # already published, at the worst possible moment to be misdirected.
            raise RuntimeError(f"{box['id']}/{env}: cannot verify {tag} — {e}")
        if not published:
            raise RuntimeError(f"{box['id']}/{env}: {tag} is not a published GitHub Release of "
                               f"{repo} — publish the release first (that's the approval)")


# Which of a box's environments this run acts on. `box["envs"]` stays the box's
# full composition on purpose: the compose file and the Caddyfile are rendered
# from it, and rendering them from a filtered list would delete the other
# environment's service and `up -d` would then stop it. So the filter narrows the
# actions — whose env file is rewritten, whose database is migrated, whose
# container is restarted — and never the file's contents.
SELECTED_ENVS: list[str] | None = None


def acting_envs(box: dict) -> list[str]:
    if SELECTED_ENVS is None:
        return list(box["envs"])
    chosen = [env for env in box["envs"] if env in SELECTED_ENVS]
    # An --env the box does not host used to return nothing, and nothing is not
    # "no environments" downstream: the services list comes out empty, and
    # `docker compose up -d` with no services recreates every container on the
    # box — printed as "(all)". So a typo (`--env dv`, or `--env prod` against
    # n1) did the widest possible thing while asking for the narrowest, and ran
    # no migrations at all. Refusing is the only safe reading of a name that
    # matches nothing. Found by a review panel 2026-09-08.
    if not chosen:
        raise SystemExit(
            f"[error] --env {','.join(SELECTED_ENVS)} matches nothing on this box "
            f"(it hosts: {', '.join(box['envs'])})"
        )
    return chosen


def env_file(inv: dict, box: dict, env: str) -> str:
    e = inv["env"][env]
    vals = {
        "NODE_ENV_NAME": env,
        "NODE_ID": f"{box['id']}-{env}",
        "NODE_REGION": box.get("region", "unknown"),
        "NODE_ROLE": "relay",
        # The tag this environment is pinned to, handed to the process so it can
        # say which build it is. A container keeps the environment it started
        # with, so when a roll fails before the container is recreated, /health
        # goes on reporting the old tag — which is the only honest answer and the
        # one the deploy probe needs. Added 2026-08-31, after a deploy printed
        # "the new build is live" over a node still running the previous image.
        "RELAY_IMAGE_TAG": e.get("image_tag", "dev"),
        "PORT": "8080",
        # Since 17.11.2026 a node with no model publishes nothing: the model's
        # address is per environment (environments.toml moderator_url).
        "MODERATOR_URL": e.get("moderator_url", ""),
        "ALLOWED_ORIGINS": ",".join(e.get("allowed_origins", [])),
        "BUNNY_STORAGE_HOST": os.environ.get("BUNNY_STORAGE_HOST", "storage.bunnycdn.com"),
        "BUNNY_STORAGE_ZONE": os.environ.get("BUNNY_STORAGE_ZONE", ""),
        "BUNNY_STORAGE_KEY": os.environ.get("BUNNY_STORAGE_KEY", ""),
        "RESEND_API_KEY": os.environ.get("RESEND_API_KEY", ""),
        "RESEND_KEYS": os.environ.get("RESEND_KEYS", ""),  # {brand: apiKey} per-brand accounts
        "WELCOME_FROM": os.environ.get("WELCOME_FROM", ""),
        # Watchdog С1's escalation: personal addresses, comma-separated. Empty
        # means an unanswered notice past 48 hours warns nobody, and the node
        # says so in its log every ten minutes (lib/dsa_watchdog.ts).
        "DSA_ESCALATION_EMAILS": os.environ.get("DSA_ESCALATION_EMAILS", ""),
        # Protocol §3: when the current major version stops being served, as unix
        # time; empty is no sunset. Named in the protocol and read by the node,
        # and missing from this map until 2026-09-24 (open.tsv
        # node.env.undocumented) — an operator setting it had nowhere to put it.
        "PROTOCOL_SUNSET_AT": os.environ.get("PROTOCOL_SUNSET_AT", ""),
        # Watchdog С7 (lib/backup_watch.ts): hours before a late backup is told.
        "BACKUP_AGE_ALERT_HOURS": os.environ.get("BACKUP_AGE_ALERT_HOURS", "26"),
        # Panel control plane: shared signing secret + per-env panel URL for the
        # magic-link email; PANEL_SENDER is the (panov.id-verified) from address.
        # Per environment, never shared. One secret across dev, staging and
        # prod meant a token minted by the dev node verified on prod byte for
        # byte — and dev is the environment with the weaker way in.
        "SESSION_SECRET": require_secret(f"SESSION_SECRET_{env.upper()}", env),
        # The key the node seals vault shares under (chat spec §8.2). Required,
        # not optional, and that is a change of 2026-09-21: it was not in this
        # map at all, so a deployed node had no key and answered every
        # registration with "this node cannot store a vault share right now" —
        # a whole step of the product refusing itself, quietly, on a box that
        # looked healthy.
        #
        # Per environment and never shared, for the same reason as the session
        # secret. Rotated only through VAULT_SHARE_KEY_PREVIOUS below: a value
        # changed without it means every share sealed under the old one stops
        # opening. Generate it with relay/wizard/fill-secrets.sh.
        "VAULT_SHARE_KEY": require_secret(f"VAULT_SHARE_KEY_{env.upper()}", env),
        # The key being retired (owner /go 07.11.2026): set only while a
        # rotation runs; rows under it still open and move under the new key.
        "VAULT_SHARE_KEY_PREVIOUS": os.environ.get(f"VAULT_SHARE_KEY_PREVIOUS_{env.upper()}", ""),
        "PANEL_URL": e.get("panel_url", ""),
        "PANEL_SENDER": os.environ.get("PANEL_SENDER", ""),
        # Whether a public request must name its tenant with a key. Per env, in
        # the inventory, because it is a property of how far that environment's
        # landings have been rolled out — not of the image or of the secrets.
        "REQUIRE_API_KEY": "true" if e.get("require_api_key") else "false",
        # The shared secret the CDN adds by an edge rule. Its presence is what
        # makes an X-Real-IP header worth believing, and later what Caddy will
        # require. Empty on an environment that is not behind the CDN, which is
        # every environment until the prod switch — and empty means the node
        # never trusts a header, which is the safe default rather than a gap.
        "ORIGIN_TOKEN": os.environ.get("ORIGIN_TOKEN", ""),
        # What it takes to read GET /metrics. Empty means the endpoint answers
        # 404 to everybody — the default, because nothing scrapes it today and
        # open it handed the brand names and per-tenant request volumes to
        # anyone who knew the path.
        "METRICS_TOKEN": os.environ.get("METRICS_TOKEN", ""),
    }
    if uses_database(inv, box):
        # Reached by service name on the compose network; the password is the
        # box's, generated once and kept in the wizard's secrets.
        vals["DATABASE_URL"] = (
            f"postgres://relay:{os.environ.get('POSTGRES_PASSWORD', '')}@postgres:5432/relay_{env}"
        )
    if e.get("mail") == "mailpit":
        vals.update({"MAIL_TRANSPORT": "smtp", "MAIL_SMTP_HOST": "mailpit", "MAIL_SMTP_PORT": "1025"})
    else:
        vals["MAIL_TRANSPORT"] = "resend"
    if os.environ.get("BRANDS"):  # extra/override brands (e.g. an Asia brand); default = sosed+neighbro
        vals["BRANDS"] = os.environ["BRANDS"]
    return "".join(f"{k}={v}\n" for k, v in vals.items())


def uses_database(inv: dict, box: dict) -> bool:
    """Does any environment on this box keep control state in Postgres?"""
    return any(inv["env"][e].get("database", True) for e in box["envs"])


def assert_one_box_per_database(inv: dict) -> None:
    """A database beside the node is one database per environment — while the
    environment has one box.

    A second box would bring up a second Postgres and the state would drift
    apart without erroring: a key minted on one node would not exist on the
    other, a quota would be counted twice at half each. That is worth refusing
    rather than discovering from a support ticket.
    """
    for env, settings in inv["env"].items():
        if not settings.get("database", True):
            continue
        # Only boxes that actually get deployed count. The inventory also carries
        # planned ones — a row with no ssh_host is an intention, and refusing a
        # deploy over an intention would be refusing over nothing.
        boxes = [
            box["id"] for box in inv.get("box", [])
            if env in box["envs"] and (box.get("ssh_host") or box.get("mode") == "provision")
        ]
        if len(boxes) > 1:
            raise SystemExit(
                f"env '{env}' runs on {len(boxes)} boxes ({', '.join(boxes)}) and each would "
                f"bring up its own Postgres, so their control state would drift apart.\n"
                f"Pick one: give '{env}' a single database reachable over the network "
                f"(TLS + firewall), or set database = false for it and keep control state in "
                f"object storage as before."
            )


def uses_mailpit(inv: dict, box: dict) -> bool:
    return any(inv["env"][e].get("mail") == "mailpit" for e in box["envs"])


def is_public_box(inv: dict, box: dict) -> bool:
    return any(inv["env"][e].get("access") == "public" for e in box["envs"])


def aux_hosts(inv: dict, box: dict) -> list[str]:
    # logs viewer (Dozzle) and mail catcher (Mailpit, if any env uses it), only on a
    # box whose 443 is whitelisted. A public box opens 443 to everyone and Caddy
    # routes by name, so logs-<box> there was every node and postgres log, and the
    # docker socket behind Dozzle, for anyone who resolved the name (panel 07.11.2026).
    # On a public box the logs are read over ssh: `docker logs`.
    if is_public_box(inv, box):
        return []
    hosts = [f"logs-{box['id']}.{dns_zone(inv)}"]
    if uses_mailpit(inv, box):
        hosts.append(f"mail-{box['id']}.{dns_zone(inv)}")
    return hosts


# Docker's default json-file driver keeps every line forever: nothing rotates it,
# and the only thing that eventually stops it is the disk. The log viewer on the
# box reads the same files, so an unbounded log is not extra safety — it is the
# node and the viewer sharing one way to die. Fifty megabytes across three files
# per service is roughly a day of ordinary traffic and survives a burst of
# errors, which is the window someone woken at night actually reads.
#
# Written into every service rather than into a daemon-wide default: the daemon
# config is not ours to own on a shared box, and a compose file that states its
# own limits is one a person can read without logging in.
LOG_POLICY = (
    '    logging:\n'
    '      driver: json-file\n'
    '      options: {max-size: "50m", max-file: "3"}\n'
)


# The size limits above say nothing about age, and the privacy policy keeps
# server logs 30 days (limits.tsv logs.retention): at a slow trickle a rotated
# file held lines far older (logs.container.rotation, verifier 2026-09-24).
# Once a day the rotated files whose last write is past 30 days go — their
# every line is older. The active file is left alone: cutting it under the
# daemon is the daemon's business, and a quiet box can still hold older lines
# there; that part stays open. Decided by quorum 2026-09-25 (a timer of our own,
# four of five; journald's retention is the daemon's, not ours on a shared box).
LOG_RETENTION_DAYS = 30
LOG_TRIM_SCRIPT = (
    "#!/bin/sh\n"
    "# Written by the wizard: rotated container logs past the policy's days.\n"
    # The directory can be named, so the test runs the script on one of its own.
    f"find \"${{DOCKER_CONTAINERS:-/var/lib/docker/containers}}\" -type f -name '*-json.log.*' "
    # -mmin, not -mtime: -mtime +30 waits for a 31st full day (verifier, 2026-09-25).
    f"-mmin +{LOG_RETENTION_DAYS * 1440} -print -delete\n"
)
LOG_TRIM_SERVICE = (
    "[Unit]\nDescription=Delete rotated container logs past the privacy policy's days\n\n"
    "[Service]\nType=oneshot\nExecStart=/opt/relay/trim-container-logs.sh\n"
)
LOG_TRIM_TIMER = (
    "[Unit]\nDescription=Daily trim of rotated container logs\n\n"
    "[Timer]\nOnCalendar=*-*-* 04:10:00 UTC\nRandomizedDelaySec=900\n"
    "Persistent=true\n\n[Install]\nWantedBy=timers.target\n"
)


# A node with a moderator model must sit in the model's own (internal) network,
# next to the default one, or http://moderator:11434 does not resolve. The network
# is created by relay/moderator/docker-compose.yml, so the model comes up first.
NODE_NETWORKS = "    networks: [default, moderator]\n"
MODERATOR_NETWORKS = "networks:\n  default: {}\n  moderator:\n    external: true\n    name: moderator\n"


def render_compose(inv: dict, box: dict) -> str:
    pool = inv.get("pool", {})
    node_repo = pool.get("node_repo", "ghcr.io/panov-id/edge-node")
    caddy_repo = pool.get("caddy_repo", "ghcr.io/panov-id/edge-caddy")
    caddy_tag = pool.get("caddy_tag", "dev")
    caddy_image = f"{caddy_repo}:{caddy_tag}"
    nodes = "".join(
        f"""  node-{env}:
    image: {node_repo}:{inv["env"][env].get("image_tag", "dev")}
    restart: unless-stopped
    env_file: [{env}.env]
    expose: ["8080"]
{NODE_NETWORKS if inv["env"][env].get("moderator_url") else ""}{LOG_POLICY}""" for env in box["envs"])
    modelled = any(inv["env"][env].get("moderator_url") for env in box["envs"])
    extra = ""
    # Control state lives beside the node it serves: keys, brands, quotas, the
    # queue. Reachable on the compose network only — the port is never published,
    # so the database has no surface outside this box. One instance per box, with
    # a database per environment inside it, because dev and staging share a box
    # and must not share rows.
    if uses_database(inv, box):
        extra += ('  postgres:\n    image: postgres:16-alpine\n'
                  '    restart: unless-stopped\n'
                  '    env_file: [postgres.env]\n' + LOG_POLICY +
                  '    volumes:\n'
                  '      - pgdata:/var/lib/postgresql/data\n'
                  '      - ./init-databases.sql:/docker-entrypoint-initdb.d/10-databases.sql:ro\n'
                  '    healthcheck:\n'
                  '      test: ["CMD-SHELL", "pg_isready -U relay"]\n'
                  '      interval: 5s\n      timeout: 3s\n      retries: 20\n'
                  '    expose: ["5432"]\n')
    if uses_mailpit(inv, box):
        extra += ('  mailpit:\n    image: axllent/mailpit:latest\n'
                  '    restart: unless-stopped\n    expose: ["1025", "8025"]\n' + LOG_POLICY)
    extra += ('  dozzle:\n    image: amir20/dozzle:latest\n    restart: unless-stopped\n'
              '    volumes: ["/var/run/docker.sock:/var/run/docker.sock:ro"]\n    expose: ["8080"]\n' + LOG_POLICY)
    deps = ", ".join([f"node-{e}" for e in box["envs"]]
                     + (["mailpit"] if uses_mailpit(inv, box) else []) + ["dozzle"])
    return f"""services:
{nodes}{extra}  caddy:
    image: {caddy_image}
    restart: unless-stopped
    depends_on: [{deps}]
    ports: ["443:443"]
    env_file: [caddy.env]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
{LOG_POLICY}
volumes:
  caddy_data:
  caddy_config:{"" if not uses_database(inv, box) else chr(10) + "  pgdata:"}
{MODERATOR_NETWORKS if modelled else ""}"""


def render_caddyfile(inv: dict, box: dict) -> str:
    out = "{\n\tauto_https disable_redirects\n}\n\n"
    for env in box["envs"]:
        host = host_for(inv, box, env)
        # Serve the box's own hostname, plus (for a public/prod env) the geo-steered
        # pool hostname the landings actually call (api.<face> / api.relay.panov.id).
        hosts = [host]
        pool_host = inv["env"][env].get("pool_hostname")
        if inv["env"][env].get("access") == "public" and pool_host:
            hosts.append(pool_host)
        for h in hosts:
            # The pool hostname is the one the CDN fronts, and everything reaching
            # it should have come through the CDN — which adds X-Origin-Token by an
            # edge rule. Anything without the token went around, and around is
            # where a flood would come from. Refused here rather than in the
            # application, so it never costs a request.
            #
            # Only the pool hostname. The box's own name stays open on purpose:
            # it is how a person checks the node when the CDN is the suspect, and
            # the per-address limit applies there just the same.
            guard = ""
            if h == pool_host and os.environ.get("ORIGIN_TOKEN"):
                guard = ('\t@viaCdn header X-Origin-Token {env.ORIGIN_TOKEN}\n'
                         '\thandle @viaCdn {\n'
                         f'\t\treverse_proxy node-{env}:8080\n'
                         '\t}\n'
                         '\thandle {\n'
                         '\t\trespond "not through the front door" 403\n'
                         '\t}\n')
            out += (f"{h} {{\n"
                    f"\ttls {{\n\t\tdns bunny {{env.BUNNY_API_KEY}}\n\t}}\n"
                    f"\tencode zstd gzip\n"
                    + (guard if guard else f"\treverse_proxy node-{env}:8080\n")
                    + "}\n\n")
    for host in aux_hosts(inv, box):
        target = "dozzle:8080" if host.startswith("logs-") else "mailpit:8025"
        out += (f"{host} {{\n"
                f"\ttls {{\n\t\tdns bunny {{env.BUNNY_API_KEY}}\n\t}}\n"
                f"\treverse_proxy {target}\n"
                f"}}\n\n")
    return out


# --- ssh helpers ------------------------------------------------------------

def ssh_connect(box: dict):
    host = box.get("ssh_host")
    if not host:
        raise RuntimeError(f"{box['id']}: no ssh_host (provision first, or set it in inventory)")
    import paramiko  # lazy — status/dns work without it
    # Prefer the unprivileged deploy user; fall back to root to bootstrap a fresh
    # box (before the deploy user exists / before harden locks root login).
    preferred = box.get("ssh_user", "deploy")
    candidates = [preferred] + (["root"] if preferred != "root" else [])
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    last: Exception | None = None
    for user in candidates:
        try:
            client.connect(hostname=host, username=user, allow_agent=True,
                           look_for_keys=True, timeout=20)
            return client, user
        except paramiko.AuthenticationException as e:
            last = e
    raise last or RuntimeError(f"{box['id']}: ssh auth failed for {candidates}")


def sh(client, cmd: str, sudo: bool = False, check: bool = True) -> int:
    wrapped = ("sudo -n " if sudo else "") + "bash -lc " + shlex.quote(cmd)
    _stdin, stdout, stderr = client.exec_command(wrapped)
    out = stdout.read().decode(errors="replace")
    code = stdout.channel.recv_exit_status()
    err = stderr.read().decode(errors="replace")
    for line in (out + err).splitlines():
        if line.strip():
            print(f"        {line}")
    if code != 0 and check:
        raise RuntimeError(f"remote command failed ({code}): {cmd[:70]}")
    return code


def sh_out(client, cmd: str) -> str:
    _stdin, stdout, _stderr = client.exec_command("bash -lc " + shlex.quote(cmd))
    return stdout.read().decode(errors="replace").strip()


def sh_out_sudo(client, cmd: str, sudo: bool) -> str:
    """sh_out with the sudo prefix sh() applies. Reading a root-owned file needs it."""
    wrapped = ("sudo -n " if sudo else "") + "bash -lc " + shlex.quote(cmd)
    _stdin, stdout, _stderr = client.exec_command(wrapped)
    return stdout.read().decode(errors="replace").strip()


def _sftp_mkdirs(sftp, remote: str) -> None:
    cur = ""
    for part in remote.strip("/").split("/"):
        cur += "/" + part
        try:
            sftp.stat(cur)
        except IOError:
            sftp.mkdir(cur)


def _sftp_put_tree(sftp, local: Path, remote: str) -> None:
    _sftp_mkdirs(sftp, remote)
    for item in sorted(local.rglob("*")):
        rpath = remote + "/" + item.relative_to(local).as_posix()
        if item.is_dir():
            try:
                sftp.stat(rpath)
            except IOError:
                sftp.mkdir(rpath)
        else:
            sftp.put(str(item), rpath)


def _write_remote(sftp, path: str, content: str, mode: int | None = None) -> None:
    # The mode is set on the empty file, before the content lands. Writing first
    # and fixing permissions afterwards leaves a window in which the secrets are
    # world-readable, and that window is all anyone needs.
    #
    # Not applied to everything: a compose file, a Caddyfile and a systemd unit
    # are read by other users and 0600 would break them. Only the files carrying
    # secrets ask for it, and each call site says so. This script already knew
    # how — authorized_keys gets 600 and the sudoers drop-in 440 — and the
    # environment files were simply missed.
    with sftp.file(path, "w") as fh:
        if mode is not None:
            sftp.chmod(path, mode)
        fh.write(content)


def require_secret(name: str, env: str) -> str:
    """A secret with no value deploys a node that fails silently later."""
    value = os.environ.get(name, "")
    if not value:
        # The wording used to name the session secret specifically, which was
        # true when it was the only caller and misleading from the moment it
        # was not (2026-09-21).
        raise SystemExit(
            f"{name} is not set — {env} would deploy a node missing a secret it cannot work without"
        )
    return value


def _verify_health(client, host: str, sudo: bool) -> None:
    """Answering, and then able to work — they are different questions.

    `/health` is liveness and returns 200 unconditionally, so asking it after a
    deploy asks a light that cannot turn red: a node whose migration failed or
    whose Postgres never started answers ok, and the roll is announced as
    successful. `/ready` answers 503 in exactly that case, so it is what decides
    here. A node older than the route answers 404 — not a failure of this deploy,
    and said so rather than passed over in silence.
    """
    for _ in range(6):
        if sh(client, f"curl -fsS -m 5 https://{host}/health", sudo=sudo, check=False) == 0:
            print(f"      {host}/health ok ✓")
            break
        sh(client, "sleep 5", check=False)
    else:
        print(f"      [warn] {host}/health not green yet (DNS-01 cert may still be issuing)")
        return

    text = sh_out(
        client,
        f"curl -sS -m 5 -o /dev/null -w '%{{http_code}}' https://{host}/ready",
    ).strip()
    if text == "200":
        print(f"      {host}/ready 200 ✓ — it can work, not just answer")
    elif text == "404":
        print(f"      {host}/ready 404 — this build predates readiness, nothing to check")
    else:
        raise SystemExit(
            f"[error] {host}/ready answered {text or 'nothing'} — the node answers "
            f"but cannot work (database?). The deploy is not green."
        )


# --- box operations ---------------------------------------------------------

def ensure_deploy_user(client, sudo: bool) -> None:
    """Create an unprivileged sudo user `deploy` with the pool SSH key so the
    wizard can reconnect after harden_ssh disables root login. Idempotent."""
    pub = os.environ.get("SSH_PUBLIC_KEY", "").strip()
    if not pub:
        print("      [warn] SSH_PUBLIC_KEY unset — skipping deploy user (root will stay locked!)")
        return
    script = (
        "id -u deploy >/dev/null 2>&1 || useradd -m -s /bin/bash deploy; "
        "install -d -m 700 -o deploy -g deploy /home/deploy/.ssh; "
        f"printf '%s\\n' {shlex.quote(pub)} > /home/deploy/.ssh/authorized_keys; "
        "chown deploy:deploy /home/deploy/.ssh/authorized_keys; "
        "chmod 600 /home/deploy/.ssh/authorized_keys; "
        "usermod -aG sudo deploy; "
        "printf 'deploy ALL=(ALL) NOPASSWD:ALL\\n' > /etc/sudoers.d/90-deploy; "
        "chmod 440 /etc/sudoers.d/90-deploy"
    )
    sh(client, script, sudo=sudo)


def harden_ssh(client, sudo: bool) -> None:
    conf = ("PasswordAuthentication no\nPermitRootLogin no\nPubkeyAuthentication yes\n"
            "KbdInteractiveAuthentication no\n")
    sftp = client.open_sftp()
    try:
        sh(client, "mkdir -p /etc/ssh/sshd_config.d", sudo=sudo)
        if sudo:
            # write via a temp file we own, then move with sudo
            _write_remote(sftp, "/tmp/60-edge.conf", conf)
            sh(client, "mv /tmp/60-edge.conf /etc/ssh/sshd_config.d/60-edge.conf", sudo=True)
        else:
            _write_remote(sftp, "/etc/ssh/sshd_config.d/60-edge.conf", conf)
    finally:
        sftp.close()
    sh(client, "systemctl reload ssh 2>/dev/null || systemctl reload sshd", sudo=sudo, check=False)


def firewall(client, inv: dict, box: dict, sudo: bool) -> None:
    ssh_wl = list(inv.get("pool", {}).get("ssh_whitelist", []))
    # never lock ourselves out: allow 22 from the IP we're connected from
    src = sh_out(client, "echo $SSH_CONNECTION | awk '{print $1}'")
    if src and src not in ssh_wl:
        ssh_wl.append(src)
    public = any(inv["env"][e].get("access") == "public" for e in box["envs"])
    allow443 = sorted({ip for e in box["envs"] if inv["env"][e].get("access") != "public"
                       for ip in inv["env"][e].get("whitelist_ips", [])})

    rules = ["ufw default deny incoming", "ufw default allow outgoing"]
    for ip in ssh_wl:
        rules.append(f"ufw allow from {ip} to any port 22 proto tcp")
    if public:
        rules.append("ufw allow 443/tcp")
    else:
        for ip in allow443:
            rules.append(f"ufw allow from {ip} to any port 443 proto tcp")

    # This used to be one `&&` chain beginning with `ufw --force reset`, run over
    # the ssh channel — and it had two ways to leave a public box with no
    # firewall at all, neither of which any check would have noticed.
    #
    # The chain started by DISABLING the firewall (that is what reset does) and
    # only re-enabled it at the very end. Drop the connection in between — a
    # laptop lid, a flaky link, a Ctrl-C — and the box stays open, quietly, until
    # somebody runs configure again. And `&&` meant one rejected rule (a typo in
    # a whitelist address is enough) ended the chain before `ufw --force enable`
    # was ever reached, with exactly the same result.
    #
    # So: a script on the box, detached from the ssh session, that always reaches
    # `enable` — the trap runs it even when a rule fails, so a bad address costs
    # that one rule rather than the whole firewall. Losing the connection now
    # costs the *report*, not the boundary.
    # A token this run and no other. The check below used to look only for a
    # non-empty state file, which every box has after its first configure — so on
    # the second run it read YESTERDAY's "Status: active" and called the run a
    # success no matter what happened. Found by a review panel on 2026-09-08.
    run_id = uuid.uuid4().hex

    script = "\n".join([
        "#!/bin/bash",
        "# Written by the wizard. The firewall must end up enabled whatever else",
        "# happens in here, which is what the trap is for.",
        "umask 077",
        # A firewall that came up with no way in is worse than one that came up
        # late: recovery is a provider console, not ssh. So the trap enables only
        # when a rule for 22 actually landed, and otherwise says so — the wizard
        # reads this same file and refuses either way.
        "report() { { echo \"run=" + run_id + "\"; ufw status verbose; } "
        "> /var/log/relay-firewall.state 2>&1; }",
        "trap 'if ufw show added 2>/dev/null | grep -q \"port 22\"; then ufw --force enable; "
        "else echo \"REFUSED: no rule for port 22 — not enabling\" >&2; fi; report' EXIT",
        "set -x",
        "ufw --force reset",
        *rules,
        "",
    ])
    # Not through /tmp. It is world-writable, the file was written 0644, and in
    # the no-sudo branch it was executed as root straight from there — a local
    # account that creates the path first owns it and rewrites what root runs.
    target = f"{REMOTE_ROOT}/relay-firewall.sh"
    sh(client, f"mkdir -p {REMOTE_ROOT} && chmod 700 {REMOTE_ROOT}", sudo=sudo)
    sftp = client.open_sftp()
    try:
        _write_remote(sftp, target, script, mode=0o700)
    finally:
        sftp.close()
    # setsid + nohup: the script outlives this channel. `wait` afterwards is a
    # separate command, so a lost connection loses the wait and not the work.
    sh(client, f"setsid nohup bash {target} > /var/log/relay-firewall.log 2>&1 < /dev/null &",
       sudo=sudo)
    # Wait for THIS run's report, not for any file that happens to be there.
    state = sh_out_sudo(client, "for i in $(seq 1 30); do "
                                f"grep -q 'run={run_id}' /var/log/relay-firewall.state "
                                "2>/dev/null && break; sleep 1; done; "
                                "cat /var/log/relay-firewall.state 2>/dev/null", sudo)
    if f"run={run_id}" not in state:
        # Two different things, and they used to be reported as one. This is
        # "ufw did not answer in time", which may well mean it is still working.
        raise RuntimeError(
            "the firewall script did not report within 30s on this box. It may still "
            "be running, or it may have died — check `ufw status verbose` and "
            f"/var/log/relay-firewall.log there before assuming either. Last report:\n"
            f"{state or '(nothing)'}"
        )
    if "Status: active" not in state:
        # And this is "ufw answered, and it is down".
        raise RuntimeError(
            "the firewall did not come back up on this box — it is reachable and "
            f"unprotected right now. See /var/log/relay-firewall.log there. "
            f"What ufw reports:\n{state}"
        )
    print(f"      firewall: ssh<-{ssh_wl}  443<-{'ANY' if public else allow443}  (active)")


def _sync_and_up(client, inv: dict, box: dict, sudo: bool, user: str) -> None:
    print(f"      sync stacks -> {REMOTE_ROOT}")
    sh(client, f"mkdir -p {REMOTE_ROOT}", sudo=sudo)
    if sudo:
        sh(client, f"chown -R {user} {REMOTE_ROOT}", sudo=True)
    sftp = client.open_sftp()
    try:
        # Images are pulled from the registry, so only the generated compose bits
        # go on the box — no source trees.
        _sftp_mkdirs(sftp, f"{REMOTE_ROOT}/compose")
        _write_remote(sftp, f"{REMOTE_ROOT}/compose/docker-compose.yml", render_compose(inv, box))
        _write_remote(sftp, f"{REMOTE_ROOT}/compose/Caddyfile", render_caddyfile(inv, box))
        _write_remote(sftp, f"{REMOTE_ROOT}/trim-container-logs.sh", LOG_TRIM_SCRIPT)
        _write_remote(sftp, "/tmp/relay-logs-trim.service", LOG_TRIM_SERVICE)
        _write_remote(sftp, "/tmp/relay-logs-trim.timer", LOG_TRIM_TIMER)
        _write_remote(sftp, f"{REMOTE_ROOT}/compose/caddy.env",
                      f"BUNNY_API_KEY={os.environ.get('BUNNY_API_KEY', '')}\n"
                      # Caddy compares the header against this; empty means the
                      # guard is not rendered at all, which is the right default
                      # for a node that is not behind the CDN.
                      f"ORIGIN_TOKEN={os.environ.get('ORIGIN_TOKEN', '')}\n",
                      mode=0o600)
        for env in acting_envs(box):
            _write_remote(sftp, f"{REMOTE_ROOT}/compose/{env}.env", env_file(inv, box, env),
                          mode=0o600)
        if uses_database(inv, box):
            # A backup that only happens when somebody remembers is not a backup,
            # so the box runs it: script, its own env file, and a nightly timer.
            local_backup = Path(__file__).parent / "backup-postgres.sh"
            _write_remote(sftp, f"{REMOTE_ROOT}/backup-postgres.sh", local_backup.read_text())
            databases = " ".join(f"relay_{env}" for env in box["envs"])
            _write_remote(sftp, f"{REMOTE_ROOT}/compose/backup.env",
                          f"BUNNY_STORAGE_ZONE={os.environ.get('BUNNY_STORAGE_ZONE', '')}\n"
                          f"BUNNY_STORAGE_KEY={os.environ.get('BUNNY_STORAGE_KEY', '')}\n"
                          f"BUNNY_STORAGE_HOST={os.environ.get('BUNNY_STORAGE_HOST', 'storage.bunnycdn.com')}\n"
                          # A zone and key of their own for the dumps, when they
                          # exist. Sharing the working zone means one leaked key
                          # or one mistaken prune takes the data and the backups
                          # together — a second copy rather than a backup. Empty
                          # until the zone is created, and the script says so
                          # every night it runs without one.
                          f"BACKUP_STORAGE_ZONE={os.environ.get('BACKUP_STORAGE_ZONE', '')}\n"
                          f"BACKUP_STORAGE_KEY={os.environ.get('BACKUP_STORAGE_KEY', '')}\n"
                          f"BACKUP_STORAGE_HOST={os.environ.get('BACKUP_STORAGE_HOST', '')}\n"
                          # The public half of the backup key, base64 of a PEM on
                          # one line. With it the dump is encrypted before it
                          # leaves the node and the box cannot read it back —
                          # which is the property worth having, since whoever
                          # takes the box would otherwise take the backups too.
                          # The private half is made by
                          # relay/wizard/new-backup-key.sh and must never appear
                          # here. Empty means the dump goes out in the clear and
                          # the script says so every night (added 2026-09-21,
                          # after the Hetzner DPA put encryption of backups at
                          # rest on us).
                          f"BACKUP_PUBLIC_KEY={os.environ.get('BACKUP_PUBLIC_KEY', '')}\n"
                          f"POSTGRES_PASSWORD={os.environ.get('POSTGRES_PASSWORD', '')}\n"
                          # Quoted: the file is sourced by bash, and a bare
                          # "relay_dev relay_staging" would run the second word.
                          f'DATABASES="{databases}"\n', mode=0o600)
            _write_remote(sftp, "/tmp/relay-backup.service",
                          "[Unit]\nDescription=Dump relay control state into Bunny Storage\n\n"
                          "[Service]\nType=oneshot\nExecStart=/opt/relay/backup-postgres.sh\n")
            _write_remote(sftp, "/tmp/relay-backup.timer",
                          "[Unit]\nDescription=Nightly relay control-state backup\n\n"
                          # A fixed hour plus jitter: boxes in one pool should not
                          # all upload at the same second.
                          "[Timer]\nOnCalendar=*-*-* 03:20:00 UTC\nRandomizedDelaySec=900\n"
                          "Persistent=true\n\n[Install]\nWantedBy=timers.target\n")

            # The image creates POSTGRES_DB on first start only, so the per-env
            # databases are created by an init script instead — it runs once, on
            # an empty volume, and CREATE … IF NOT EXISTS is not a thing in
            # Postgres, hence the DO block.
            _write_remote(sftp, f"{REMOTE_ROOT}/compose/postgres.env",
                          f"POSTGRES_USER=relay\n"
                          f"POSTGRES_PASSWORD={os.environ.get('POSTGRES_PASSWORD', '')}\n"
                          f"POSTGRES_DB=relay\n", mode=0o600)
            databases = "\n".join(
                f"SELECT 'CREATE DATABASE relay_{env}' WHERE NOT EXISTS "
                f"(SELECT FROM pg_database WHERE datname = 'relay_{env}')\\gexec"
                for env in box["envs"]
            )
            _write_remote(sftp, f"{REMOTE_ROOT}/compose/init-databases.sql", databases + "\n")
    finally:
        sftp.close()
    # If the ghcr packages are private, log in on the box so `pull` can fetch them
    # (GHCR_TOKEN needs read:packages). If the packages are public, skip this.
    ghcr_token = os.environ.get("GHCR_TOKEN")
    if ghcr_token:
        user = os.environ.get("GHCR_USER", "panov-id")
        print("      ghcr login (private images)")
        sh(client, f"echo {shlex.quote(ghcr_token)} | docker login ghcr.io -u {shlex.quote(user)} "
                   "--password-stdin", sudo=sudo)

    if uses_database(inv, box):
        print("      backup timer")
        sh(client, "chmod 0755 /opt/relay/backup-postgres.sh "
                   "&& mv /tmp/relay-backup.service /tmp/relay-backup.timer /etc/systemd/system/ "
                   "&& systemctl daemon-reload && systemctl enable --now relay-backup.timer",
           sudo=sudo)

        # Schema first, then the node that expects it. Run from the node image so
        # the migration is the one that shipped with this version, and inside the
        # compose network because the database has no other door.
        #
        # The database has to be up and answering before that: on a box's first
        # deploy the volume is empty and Postgres spends a moment initialising,
        # and a migration against a database that is not listening yet just fails
        # and leaves the node running on storage — which is survivable, and still
        # not what anyone asked for. --wait blocks until the healthcheck passes.
        # The image is pulled before anything runs out of it. Migrations go through
        # `docker compose run node-<env>`, so with the pull left until after them
        # they were applied by whatever image already sat on the box — the previous
        # release — and the new code then came up against a schema it did not have.
        # A review panel found this on 2026-09-01, with db/013 and db/014 fresh:
        # every Article 16 notice would have answered 503 until the wizard ran twice.
        pulled = " ".join(f"node-{env}" for env in acting_envs(box))
        print(f"      docker compose pull ({pulled or 'all'})")
        sh(client, f"cd {REMOTE_ROOT}/compose && docker compose pull {pulled}", sudo=sudo)

        print("      waiting for postgres")
        sh(client, f"cd {REMOTE_ROOT}/compose && docker compose up -d --wait postgres", sudo=sudo)
        for env in acting_envs(box):
            # The database has to exist before it can be migrated, and the init
            # script that creates them runs only once, on an empty volume. So an
            # environment added to a box that is already serving has no database
            # of its own — the migration then failed with "database does not
            # exist", that failure was swallowed, and the node came up anyway.
            #
            # Created here instead, idempotently: Postgres has no CREATE DATABASE
            # IF NOT EXISTS, so the existence check comes first and the create is
            # only issued when it is missing.
            print(f"      ensure {env} database exists")
            sh(client,
               f"cd {REMOTE_ROOT}/compose && docker compose exec -T postgres "
               f"psql -U relay -d relay -tAc "
               f"\"SELECT 1 FROM pg_database WHERE datname = 'relay_{env}'\" | grep -q 1 "
               f"|| docker compose exec -T postgres createdb -U relay relay_{env}",
               sudo=sudo)

            print(f"      migrate {env} database")
            # Not check=False. A failed migration used to scroll past and the
            # next line brought the node up regardless — and it came up green,
            # because the database is optional to the node and /health answers
            # from storage. What that leaves is an environment running without
            # the schema its code expects, discovered on the first attempt to
            # mint a key or open the Article 16 queue.
            sh(client, f"cd {REMOTE_ROOT}/compose && docker compose run --rm --entrypoint deno "
                       f"node-{env} run --allow-env --allow-net --allow-read tools/migrate_db.ts",
               sudo=sudo)

    # Named services when a subset was asked for: `up -d` on the whole file would
    # also recreate the other environment if anything of its configuration had
    # changed, and "deploy dev" must not be a way to restart staging.
    print("      container-log trim timer")
    sh(client, f"chmod 0755 {REMOTE_ROOT}/trim-container-logs.sh "
               "&& mv /tmp/relay-logs-trim.service /tmp/relay-logs-trim.timer /etc/systemd/system/ "
               "&& systemctl daemon-reload && systemctl enable --now relay-logs-trim.timer",
       sudo=sudo)
    services = " ".join(f"node-{env}" for env in acting_envs(box))
    print(f"      docker compose up -d ({services or 'all'})")
    sh(client, f"cd {REMOTE_ROOT}/compose && docker compose up -d {services}", sudo=sudo)
    # The Caddyfile is a bind-mounted file: `up -d` does not restart caddy when only
    # its content changed, so reload it explicitly (graceful; restart as fallback).
    print("      reload caddy (pick up Caddyfile changes)")
    sh(client, f"cd {REMOTE_ROOT}/compose && docker compose exec -T caddy "
               "caddy reload --config /etc/caddy/Caddyfile || docker compose restart caddy",
               sudo=sudo, check=False)
    for env in acting_envs(box):
        _verify_health(client, host_for(inv, box, env), sudo)


def provision(box: dict, inv: dict) -> None:
    if box.get("mode") != "provision":
        print(f"  · {box['id']}: manual box (mode=configure) — skip provision")
        return
    from providers import provision_server
    print(f"  · {box['id']}: provision {box['provider']}/{box.get('location', '?')} "
          f"({box.get('server_type') or box.get('plan') or 'default'})")
    srv = {**box, "hostname": f"{box['id']}.{dns_zone(inv)}"}
    ip = provision_server(srv)
    box["ssh_host"] = ip
    box.setdefault("ssh_user", "root")
    print(f"  · {box['id']}: ready at {ip}")


def dns(box: dict, inv: dict) -> None:
    import bunny
    ip = box.get("ssh_host")
    if not ip:
        raise RuntimeError(f"{box['id']}: no ip yet (run provision first, or set ssh_host)")
    zone = bunny.find_zone(f"x.{dns_zone(inv)}")
    hosts = [host_for(inv, box, e) for e in box["envs"]] + aux_hosts(inv, box)
    for host in hosts:
        name = bunny.subdomain(host, zone["Domain"])
        action = bunny.set_a(zone, name, ip)
        print(f"  · {box['id']}: dns {host} -> {ip} ({action})")


def configure(box: dict, inv: dict) -> None:
    _guard_prod(inv, box)
    print(f"  · {box['id']}: configure {box.get('ssh_host', '<no ssh_host>')}  envs={box['envs']}")
    client, user = ssh_connect(box)
    sudo = user != "root"
    try:
        print(f"      connected as {user}; ensure deploy user (sudo, key)")
        ensure_deploy_user(client, sudo)
        print("      harden ssh (key-only, no root)")
        harden_ssh(client, sudo)
        print("      firewall (default-deny + whitelist)")
        firewall(client, inv, box, sudo)
        print("      docker: install (if missing) + enable")
        sh(client, "export DEBIAN_FRONTEND=noninteractive; apt-get update -y && "
                   "apt-get install -y ca-certificates curl ufw fail2ban unattended-upgrades", sudo=sudo)
        sh(client, "systemctl enable --now fail2ban unattended-upgrades", sudo=sudo, check=False)
        sh(client, "command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh", sudo=sudo)
        sh(client, "systemctl enable --now docker", sudo=sudo)
        _sync_and_up(client, inv, box, sudo, user)
        print(f"  · {box['id']}: configured ✓")
    finally:
        client.close()


def deploy(box: dict, inv: dict) -> None:
    _guard_prod(inv, box)
    print(f"  · {box['id']}: deploy {box.get('ssh_host', '<no ssh_host>')}")
    client, user = ssh_connect(box)
    sudo = user != "root"
    try:
        _sync_and_up(client, inv, box, sudo, user)
        print(f"  · {box['id']}: deployed ✓")
    finally:
        client.close()


def pool(box: dict, inv: dict) -> None:
    import bunny
    ip = box.get("ssh_host")
    if not ip:
        raise RuntimeError(f"{box['id']}: no ip (run provision first, or set ssh_host)")
    public_envs = [e for e in box["envs"] if inv["env"][e].get("access") == "public"]
    if not public_envs:
        print(f"  · {box['id']}: no public env on this box — skip pool (cutover is prod-only)")
        return
    # This is the cutover: it puts a box into the record real traffic follows.
    # It was the one production action with no confirmation, while `deploy` —
    # which changes less — has had one all along. The release gate does not apply
    # (no image is involved), the confirmation does.
    if not CONFIRM_PROD:
        raise RuntimeError(
            f"{box['id']}: pool steers LIVE traffic to {ip} — pass --confirm-prod"
        )
    for env in public_envs:
        ph = inv["env"][env].get("pool_hostname")
        if not ph:
            continue
        zone = bunny.find_zone(ph)
        name = bunny.subdomain(ph, zone["Domain"])
        action = bunny.pool_add(zone, name, ip, box.get("lat"), box.get("lon"))
        print(f"  · {box['id']}: pool {ph} += {ip} ({action})")


def status(inv: dict) -> None:
    bs = inv.get("box", [])
    print(f"pool: {len(bs)} box(es), dns_zone={dns_zone(inv)}")
    for b in bs:
        print(f"  {b['id']:4} {b['provider']:10} {b.get('region',''):14} "
              f"{b.get('mode','?'):9} envs={','.join(b.get('envs', []))}")


def seed_admin(box: dict, inv: dict, env: str, email: str) -> None:
    """Create the first platform administrator of an environment.

    A fresh environment has nobody in it and no way to get anybody in: the panel
    user route needs a session, a session needs a magic link, and a magic link is
    only sent to somebody who is already a member. Until this existed the way out
    was writing the object into storage by hand, which means a new environment
    could not be brought up from the documentation alone.

    The node does the writing, not the wizard: it already knows its storage
    transport, its environment name and how a user object is keyed, and teaching
    the wizard any of that would move the same problem rather than solve it. The
    refusal to seed a non-empty environment lives there too (tools/seed_admin.ts)
    — this command cannot add a second administrator even if asked twice.
    """
    if env not in box["envs"]:
        return
    # Deploying prod needs a published release; seeding does not touch the image,
    # so requiring one here would be a gate that means nothing. The confirmation
    # still applies: this is a door into a live panel.
    if box_public(inv, box) and not CONFIRM_PROD:
        raise RuntimeError(f"{box['id']} hosts a PUBLIC (prod) env — pass --confirm-prod")
    print(f"  · {box['id']}/{env}: seed admin {email}")
    client, user = ssh_connect(box)
    sudo = user != "root"
    try:
        sh(client,
           f"cd {REMOTE_ROOT}/compose && docker compose run --rm --entrypoint deno "
           f"node-{env} run --allow-env --allow-net --allow-read --allow-write "
           f"tools/seed_admin.ts {shlex.quote(email)}",
           sudo=sudo)
    finally:
        client.close()


# --- cli --------------------------------------------------------------------

def run_each(inv: dict, only: str | None, fn) -> int:
    """Run over the boxes and return how many failed.

    A failure on one box still must not abort the others — a pool is a pool. But
    the process used to exit 0 regardless, so every caller believed a run that
    had failed: on 2026-08-31 a deploy whose image pull was denied ended with
    "dev is on sha-eeca165" printed by the calling script. Continuing is right;
    lying about it afterwards is not, so the count travels back and main() exits
    with it.
    """
    bs = boxes(inv, only)
    if not bs:
        print("no matching boxes")
    failed = 0
    for b in bs:
        try:
            fn(b)
        except Exception as e:  # one box's failure must not abort the run
            failed += 1
            print(f"  · {b['id']}: ERROR {e}")
    return failed


def main() -> None:
    p = argparse.ArgumentParser(prog="wizard", description="relay pool wizard")
    p.add_argument("--inventory", type=Path, default=INVENTORY)
    p.add_argument("--node", "--box", dest="box", help="limit to a box id")
    p.add_argument("--env", dest="envs", action="append",
                   help="limit to an environment on that box (repeatable). Without it every "
                        "environment the box hosts is acted on — which is how deploying dev "
                        "also restarted staging, since n1 hosts both.")
    p.add_argument("--confirm-prod", action="store_true",
                   help="required to deploy a box that hosts a public (prod) env")
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("status", "provision", "configure", "dns", "pool", "deploy", "up"):
        sub.add_parser(name)
    seed = sub.add_parser("seed-admin", help="create the first panel administrator of an env")
    seed.add_argument("--env", required=True, help="environment name, as in inventory")
    seed.add_argument("email", help="the address that will receive the sign-in link")

    args = p.parse_args()
    global CONFIRM_PROD, SELECTED_ENVS
    CONFIRM_PROD = args.confirm_prod
    SELECTED_ENVS = args.envs
    inv = load_inventory(args.inventory)
    if SELECTED_ENVS:
        # A name that matches nothing would act on nothing and say it succeeded,
        # which is the shape of "deployed" that means "did not deploy".
        known = {env for box in inv.get("box", []) for env in box["envs"]}
        unknown = [env for env in SELECTED_ENVS if env not in known]
        if unknown:
            sys.exit(f"no such environment on any box: {', '.join(unknown)} "
                     f"(known: {', '.join(sorted(known))})")
    assert_one_box_per_database(inv)

    failures = 0
    if args.cmd == "status":
        status(inv)
    elif args.cmd == "provision":
        failures += run_each(inv, args.box, lambda b: provision(b, inv))
    elif args.cmd == "configure":
        failures += run_each(inv, args.box, lambda b: configure(b, inv))
    elif args.cmd == "dns":
        failures += run_each(inv, args.box, lambda b: dns(b, inv))
    elif args.cmd == "pool":
        failures += run_each(inv, args.box, lambda b: pool(b, inv))
    elif args.cmd == "deploy":
        failures += run_each(inv, args.box, lambda b: deploy(b, inv))
    elif args.cmd == "seed-admin":
        failures += run_each(inv, args.box, lambda b: seed_admin(b, inv, args.env, args.email))
    elif args.cmd == "up":
        # dns before configure so DNS-01 can validate the hostnames.
        for b in boxes(inv, args.box):
            print(f"[{b['id']}] up")
            try:
                provision(b, inv)
                dns(b, inv)
                configure(b, inv)
            except Exception as e:
                failures += 1
                print(f"  · {b['id']}: ERROR {e}")
    if failures:
        raise SystemExit(f"{failures} box(es) failed — see the errors above")


if __name__ == "__main__":
    main()
