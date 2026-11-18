#!/usr/bin/env python3
"""Hetzner Cloud Firewall in front of the relay boxes.

Docker publishes 443 past ufw, so a host firewall does not hold. The cloud
firewall sits outside the box and does. Inbound allowed:
  - 22 from the inventory's ssh_whitelist only;
  - 443 from Bunny edge servers over IPv4 (the CDN pulls the origin by https;
    the origin names have no AAAA, so IPv6 web stays closed) plus the box's
    env whitelist (admin, automation);
  - ICMP.
Everything else inbound is dropped. Outbound is untouched.

    python3 deploy/hetzner-firewall.py plan          # print what would be set
    python3 deploy/hetzner-firewall.py apply p1      # create/update and attach

Token: HETZNER_TOKEN from relay/wizard/secrets.env (or the environment).
"""
import ipaddress
import json
import os
import sys
import tomllib
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INVENTORY = ROOT / "relay/wizard/inventory.toml"
SECRETS = ROOT / "relay/wizard/secrets.env"
API = "https://api.hetzner.cloud/v1"
BUNNY = ("https://bunnycdn.com/api/system/edgeserverlist",
         "https://bunnycdn.com/api/system/edgeserverlist/ipv6")
# Hetzner limits, probed 16.11.2026: a rule takes at most 100 source IPs
# (101 refused); a firewall at most 500 effective entries, address x port
# ("firewall_effective_rules", 501 refused).
PER_RULE = 100
PER_FIREWALL = 500


def cidr(ip):
    net = ipaddress.ip_network(ip.strip(), strict=False)
    if net.prefixlen == 0:
        raise ValueError(f"refusing an open network: {ip}")
    return str(net)


def chunks(items, n=PER_RULE):
    return [items[i:i + n] for i in range(0, len(items), n)]


def build_rules(ssh_ips, web_ips):
    """Inbound rules. Empty ssh_ips is refused: it would lock the box."""
    ssh = sorted({cidr(i) for i in ssh_ips})
    nets = [ipaddress.ip_network(cidr(i)) for i in web_ips]
    web = [str(n) for n in ipaddress.collapse_addresses(n for n in nets if n.version == 4)]
    if not ssh:
        raise ValueError("no ssh_whitelist: refusing to lock SSH out")
    if not web:
        raise ValueError("no web sources: refusing to close 443")
    rules = [{"direction": "in", "protocol": "icmp", "source_ips": ["0.0.0.0/0", "::/0"],
              "description": "icmp"}]
    for part in chunks(ssh):
        rules.append({"direction": "in", "protocol": "tcp", "port": "22",
                      "source_ips": part, "description": "ssh admin"})
    for k, part in enumerate(chunks(web)):
        rules.append({"direction": "in", "protocol": "tcp", "port": "443",
                      "source_ips": part, "description": f"web 443 #{k + 1}"})
    used = sum(len(r["source_ips"]) for r in rules)
    if used > PER_FIREWALL:
        raise ValueError(f"{used} entries, Hetzner takes {PER_FIREWALL} per firewall")
    return rules


def boxes():
    inv = tomllib.loads(INVENTORY.read_text())
    pool = inv["pool"]
    out = {}
    for box in inv.get("box", []):
        if box.get("provider") != "hetzner":
            continue
        extra = []
        for env in box.get("envs", []):
            extra += inv.get("env", {}).get(env, {}).get("whitelist_ips", [])
        out[box["id"]] = {"ssh": list(pool.get("ssh_whitelist", [])),
                          "extra": extra + list(pool.get("ssh_whitelist", []))}
    return out


def bunny_edges():
    ips = []
    for url in BUNNY:
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=20) as r:
            ips += json.load(r)
    if len(ips) < 100:
        raise SystemExit(f"Bunny edge list looks wrong: {len(ips)} addresses")
    return ips


def token():
    t = os.environ.get("HETZNER_TOKEN", "")
    if not t and SECRETS.exists():
        for line in SECRETS.read_text().splitlines():
            if line.startswith("HETZNER_TOKEN="):
                t = line.split("=", 1)[1].split()[0].strip("\"'")
    if not t:
        raise SystemExit("HETZNER_TOKEN not set")
    return t


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {token()}",
                                          "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r) if r.length != 0 else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {path}: {e.code} {e.read().decode()[:300]}")


def apply(box_id, rules):
    name = f"relay-{box_id}"
    servers = call("GET", "/servers")["servers"]
    server = next((s for s in servers if s["name"].startswith(f"{box_id}.")), None)
    if not server:
        raise SystemExit(f"no server for {box_id}")
    found = call("GET", f"/firewalls?name={name}")["firewalls"]
    if found:
        fw_id = found[0]["id"]
        call("POST", f"/firewalls/{fw_id}/actions/set_rules", {"rules": rules})
        print(f"{name}: rules updated ({len(rules)})")
    else:
        fw_id = call("POST", "/firewalls", {"name": name, "rules": rules})["firewall"]["id"]
        print(f"{name}: created ({len(rules)} rules)")
    attached = [f["id"] for f in server["public_net"]["firewalls"]]
    if fw_id not in attached:
        call("POST", f"/firewalls/{fw_id}/actions/apply_to_resources",
             {"apply_to": [{"type": "server", "server": {"id": server["id"]}}]})
        print(f"{name}: attached to {server['name']}")


def main(argv):
    if len(argv) < 2 or argv[1] not in ("plan", "apply"):
        raise SystemExit(__doc__)
    edges = bunny_edges()
    targets = boxes()
    if argv[1] == "apply":
        targets = {k: v for k, v in targets.items() if k in argv[2:]}
        if not targets:
            raise SystemExit("name the boxes to apply, e.g. apply p1")
    for box_id, src in targets.items():
        rules = build_rules(src["ssh"], edges + src["extra"])
        print(f"{box_id}: ssh from {len(src['ssh'])}, web from {len(set(edges + src['extra']))}, {len(rules)} rules")
        if argv[1] == "apply":
            apply(box_id, rules)


if __name__ == "__main__":
    main(sys.argv)
