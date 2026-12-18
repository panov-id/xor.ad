#!/usr/bin/env python3
"""Checks that the moderation model is on at dev/staging relay nodes.

For each host: registers a throwaway identity (POST /identities + signed
POST /recovery/confirm), publishes a neutral phrase (signed POST /feed), prints
the code and body verbatim, and on 200 takes the phrase down (signed
DELETE /feed/:id) and prints that code. Exit 0 only if every node gave 200 and
the takedown succeeded. Stdlib + the openssl CLI. Refuses hosts without
"dev" or "staging" in the name (never publishes on prod).

Usage: check-moderator-nodes.py [--api-key ak_pub_...] [--break-sign] HOST...
"""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid

DEFAULT_API_KEY = "ak_pub_webdev00000000001"  # app/src/config.ts:4
PHRASE = "гуляю у реки, если кто рядом"


def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def openssl(*args, data=None):
    r = subprocess.run(["openssl", *args], input=data, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError("openssl %s failed: %s" % (args[0], r.stderr.decode()))
    return r.stdout


def der_to_raw(der: bytes) -> bytes:
    # SEQUENCE { INTEGER r, INTEGER s } -> r||s, 32 bytes each
    assert der[0] == 0x30
    i = 2 if der[1] < 0x80 else 2 + (der[1] & 0x7F)
    ints = []
    for _ in range(2):
        assert der[i] == 0x02
        n = der[i + 1]
        ints.append(int.from_bytes(der[i + 2:i + 2 + n], "big"))
        i += 2 + n
    return b"".join(v.to_bytes(32, "big") for v in ints)


class Identity:
    def __init__(self, tmp):
        self.key = os.path.join(tmp, "k.pem")
        openssl("ecparam", "-genkey", "-name", "prime256v1", "-noout", "-out", self.key)
        self.spki = openssl("pkey", "-in", self.key, "-pubout", "-outform", "DER")

    def sign(self, payload: str) -> bytes:
        der = openssl("dgst", "-sha256", "-sign", self.key, data=payload.encode())
        return der_to_raw(der)


SCHEME = "https"


def http(host, method, path, body=None, headers=None):
    raw = b"" if body is None else json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()
    h = {"x-protocol-version": "1", "user-agent": "check-moderator-nodes/1"}
    if body is not None:
        h["content-type"] = "application/json"
    h.update(headers or {})
    req = urllib.request.Request("%s://%s%s" % (SCHEME, host, path), data=raw if body is not None else None,
                                 method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode(errors="replace"), raw
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace"), raw


def signed(host, ident, session, method, path, body=None, break_sign=False):
    raw = b"" if body is None else json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()
    t = int(time.time())
    payload = "\n".join([method, host.lower(), path, hashlib.sha256(raw).hexdigest(), str(t)])
    sig = ident.sign(payload + ("x" if break_sign else ""))
    return http(host, method, path, body, {
        "x-identity-session": session, "x-identity-time": str(t), "x-identity-sign": b64u(sig)})


def check(host, api_key, break_sign, tmp):
    if not re.search(r"dev|staging", host.lower()):
        print("%s: REFUSED: not a dev/staging host, nothing is published on prod" % host)
        return False
    print("== %s" % host)
    ident = Identity(tmp)
    try:
        code, text, _ = http(host, "POST", "/identities", {
            "sign_pub": b64u(ident.spki), "wrap_pub": b64u(os.urandom(91)), "name": "Аня", "age": 30,
            "auth_hash": hashlib.sha256(os.urandom(32)).hexdigest(), "share": b64u(os.urandom(32)),
            "recovery_lookup_id": str(uuid.uuid4())}, {"x-api-key": api_key})
    except Exception as e:
        print("FAIL %s: network error on POST /identities: %r" % (host, e))
        return False
    print("POST /identities -> %s %s" % (code, text[:200] if code != 200 else "(ok)"))
    if code != 200:
        print("FAIL %s: registration refused (%s): %s" % (host, code, text))
        return False
    session = json.loads(text)["session_id"]
    code, text, _ = signed(host, ident, session, "POST", "/recovery/confirm",
                           {"recovery_wrapped_key": b64u(os.urandom(48))}, break_sign)
    print("POST /recovery/confirm -> %s %s" % (code, text))
    if code != 204:
        print("FAIL %s: recovery/confirm gave %s, expected 204: %s" % (host, code, text))
        return False
    code, text, _ = signed(host, ident, session, "POST", "/feed", {
        "text": PHRASE, "mode": "alone", "lat": 41.9, "lon": 12.5, "area_radius": 1000}, break_sign)
    print("POST /feed -> %s %s" % (code, text))
    if code != 200:
        if code == 422 and "could not read" in text:
            why = "model is absent or down (422 'could not read')"
        elif code == 422:
            why = "model rejected the phrase (422)"
        else:
            why = "unexpected answer %s" % code
        print("FAIL %s: %s" % (host, why))
        return False
    fid = json.loads(text).get("id")
    if not fid:
        print("FAIL %s: 200 without an id in the body" % host)
        return False
    code, text, _ = signed(host, ident, session, "DELETE", "/feed/%s" % fid)
    print("DELETE /feed/%s -> %s %s" % (fid, code, text))
    if code not in (200, 204):
        print("FAIL %s: takedown gave %s" % (host, code))
        return False
    print("OK %s" % host)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("hosts", nargs="+")
    ap.add_argument("--api-key", default=DEFAULT_API_KEY)
    ap.add_argument("--http", action="store_true", help="plain http (only for a local mock node)")
    ap.add_argument("--break-sign", action="store_true", help="corrupt the signature (to see the check fail)")
    a = ap.parse_args()
    global SCHEME
    SCHEME = "http" if a.http else "https"
    ok = True
    with tempfile.TemporaryDirectory() as tmp:
        for h in a.hosts:
            try:
                ok = check(h, a.api_key, a.break_sign, tmp) and ok
            except Exception as e:
                print("FAIL %s: %r" % (h, e))
                ok = False
    sys.exit(0 if ok else 1)


main()
