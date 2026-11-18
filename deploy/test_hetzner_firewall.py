#!/usr/bin/env python3
"""Offline check of the firewall rule builder. No token, no network.

    python3 deploy/test_hetzner_firewall.py
"""
import importlib.util
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "fw", os.environ.get("SCRIPT", HERE / "hetzner-firewall.py"))
fw = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fw)

fails = 0


def check(name, ok, detail=""):
    global fails
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f": {detail}"))
    fails += not ok


def raises(f):
    try:
        f()
    except ValueError:
        return True
    return False


edges = [f"10.{i}.0.{j}" for i in range(200) for j in (1, 3)] + ["2001:db8::1"]
rules = fw.build_rules(["1.2.3.4"], edges)
by_port = {}
for r in rules:
    by_port.setdefault(r.get("port", r["protocol"]), []).extend(r["source_ips"])

check("ssh only from the admin address", by_port["22"] == ["1.2.3.4/32"], by_port.get("22"))
check("443 carries every IPv4 edge", len(by_port["443"]) == 400, len(by_port.get("443", [])))
check("IPv6 web closed", not any(":" in ip for ip in by_port["443"]))
check("port 80 closed", "80" not in by_port)
check("no rule above the per-rule cap",
      all(len(r["source_ips"]) <= fw.PER_RULE for r in rules))
check("no open network on tcp",
      all("0.0.0.0/0" not in r["source_ips"] and "::/0" not in r["source_ips"]
          for r in rules if r["protocol"] == "tcp"))
check("only 22 and 443 open on tcp",
      {r["port"] for r in rules if r["protocol"] == "tcp"} == {"22", "443"})
check("over the firewall cap refused",
      raises(lambda: fw.build_rules(["1.2.3.4"], [f"10.{i}.1.{j}" for i in range(250) for j in (1, 3)])))
small = fw.build_rules(["1.2.3.4"], ["10.0.0.0", "10.0.0.1"])
web_small = [r["source_ips"] for r in small if r.get("port") == "443"]
check("neighbours collapse into one network", web_small == [["10.0.0.0/31"]], web_small)
check("empty ssh list refused", raises(lambda: fw.build_rules([], edges)))
check("empty web list refused", raises(lambda: fw.build_rules(["1.2.3.4"], [])))
check("0.0.0.0/0 in a list refused", raises(lambda: fw.build_rules(["0.0.0.0/0"], edges)))

boxes = fw.boxes()
check("inventory gives p1 and n1", {"p1", "n1"} <= set(boxes), sorted(boxes))
check("every Hetzner box has an ssh whitelist", all(b["ssh"] for b in boxes.values()))

print(f"hetzner-firewall: {'всё сошлось' if not fails else f'провалов {fails}'}")
sys.exit(1 if fails else 0)
