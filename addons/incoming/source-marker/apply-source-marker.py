#!/usr/bin/env python3
"""Portable source-marker patch for the Jahez / Daftar Noor extension.

Adds the platform + version marker to every server call, so the Supabase
function `jn-usage` can record per Noor ID which door a teacher came through
(app / firefox / edge / chrome / unknown) and which build.

Written to be applied to ANY build-archive copy of the extension source
(Daftar 2.8.240 / 2.8.242, school 2.9.41 / 2.9.43, live 2.9.50, ...), not only
to the exact 2.9.50 files it was verified against.

Usage:
  python3 apply-source-marker.py <extension-dir> [--version 2.9.52] [--check]

  <extension-dir>  folder containing manifest.json, noor-license.js and
                   noor-teacher-store.js
  --version        rewrite manifest.json "version" to this value (optional)
  --check          report what would change, write nothing

Exit codes: 0 ok (or already applied), 1 anchor missing / nothing patched.
"""
import base64, json, os, re, sys

# Blocks lifted verbatim from the 2.9.51 test build; base64 keeps the Arabic
# comment, the em dashes and the regex escapes byte-exact.
LIC_BLOCK = base64.b64decode("Ly8gMi45LjUxOiBldmVyeSBjYWxsIHRvIHRoZSBzZXJ2ZXIgc2F5cyB3aGljaCBkb29yIGl0IGNhbWUgdGhyb3VnaCDigJQgJ2FwcCcgKGluc2lkZSDYrNin2YfYsiDZhNmE2K/ZjtmR2YHYqtixKSwgJ2ZpcmVmb3gnLCAnZWRnZScsCi8vICdjaHJvbWUnIG9yICd1bmtub3duJyDigJQgYW5kIHdoaWNoIGJ1aWxkIGl0IGlzLiBUaGUgc2VydmVyIGtlZXBzIGEgcGVyLXRlYWNoZXIgc291cmNlIGxlZGdlciAoZmlyc3QvbGFzdCwgYXBwIGV2ZXIpLAovLyBzbyBhIGJvbnVzIGZvciB0ZWFjaGVycyB3aG8gY29tZSBmcm9tIHRoZSBhcHAgY2FuIGJlIGRlY2lkZWQgZnJvbSBmYWN0cywgYW5kIGEgdGVhY2hlciB3aG8gdHJpZWQgdGhlIGV4dGVuc2lvbgovLyBiZWZvcmUgaW5zdGFsbGluZyB0aGUgYXBwIHN0YXlzIHZpc2libGUuCmNvbnN0IFBMQVRGT1JNPSgoKT0+e3RyeXtpZihnbG9iYWxUaGlzLkFuZHJvaWRCcmlkZ2V8fChnbG9iYWxUaGlzLndpbmRvdyYmd2luZG93LkFuZHJvaWRCcmlkZ2UpKXJldHVybiAnYXBwJ31jYXRjaChfKXt9CiBjb25zdCB1YT1TdHJpbmcoKGdsb2JhbFRoaXMubmF2aWdhdG9yJiZuYXZpZ2F0b3IudXNlckFnZW50KXx8JycpOwogaWYoL0ZpcmVmb3hcLy8udGVzdCh1YSkpcmV0dXJuICdmaXJlZm94JzsKIGlmKC9FZGdcLy8udGVzdCh1YSkpcmV0dXJuICdlZGdlJzsKIGlmKC9DaHJvbWVcLy8udGVzdCh1YSkpcmV0dXJuICdjaHJvbWUnOwogcmV0dXJuICd1bmtub3duJ30pKCk7CmNvbnN0IFZFUlNJT049KCgpPT57dHJ5e3JldHVybiBTdHJpbmcoKGJyb3dzZXIucnVudGltZS5nZXRNYW5pZmVzdCgpfHx7fSkudmVyc2lvbnx8JycpfWNhdGNoKF8pe3JldHVybiAnJ319KSgpOwpjb25zdCBQTEFUPXtwbGF0Zm9ybTpQTEFURk9STSx2ZXJzaW9uOlZFUlNJT059Owo=").decode("utf-8")
TS_BLOCK = base64.b64decode("Ly8gMi45LjUxOiBzYW1lIHNvdXJjZSBtYXJrZXIgYXMgdGhlIGxpY2VuY2UgY2FsbHMgKGFwcCAvIGZpcmVmb3ggLyBlZGdlIC8gY2hyb21lIC8gdW5rbm93biArIGJ1aWxkIHZlcnNpb24pLgpjb25zdCBQTEFURk9STT0oKCk9Pnt0cnl7aWYoZ2xvYmFsVGhpcy5BbmRyb2lkQnJpZGdlfHwoZ2xvYmFsVGhpcy53aW5kb3cmJndpbmRvdy5BbmRyb2lkQnJpZGdlKSlyZXR1cm4gJ2FwcCd9Y2F0Y2goXyl7fQogY29uc3QgdWE9U3RyaW5nKChnbG9iYWxUaGlzLm5hdmlnYXRvciYmbmF2aWdhdG9yLnVzZXJBZ2VudCl8fCcnKTsKIGlmKC9GaXJlZm94XC8vLnRlc3QodWEpKXJldHVybiAnZmlyZWZveCc7CiBpZigvRWRnXC8vLnRlc3QodWEpKXJldHVybiAnZWRnZSc7CiBpZigvQ2hyb21lXC8vLnRlc3QodWEpKXJldHVybiAnY2hyb21lJzsKIHJldHVybiAndW5rbm93bid9KSgpOwpjb25zdCBWRVJTSU9OPSgoKT0+e3RyeXtyZXR1cm4gU3RyaW5nKChiLnJ1bnRpbWUuZ2V0TWFuaWZlc3QoKXx8e30pLnZlcnNpb258fCcnKX1jYXRjaChfKXtyZXR1cm4gJyd9fSkoKTsK").decode("utf-8")

LIC_FILE = "noor-license.js"
TS_FILE = "noor-teacher-store.js"
MAN_FILE = "manifest.json"
LIC_DONE = "const PLAT={platform:PLATFORM,version:VERSION};"


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(s)


def insert_after_api(src, marker, block, skip_const=False):
    """Insert `block` after the API endpoint declaration.

    skip_const=True also steps over the `const ...` declarations that follow it
    (that is where the 2.9.51 build put the block in noor-license.js).
    """
    lines = src.split("\n")
    for i, line in enumerate(lines):
        if marker in line and "const API" in line:
            at = i + 1
            if skip_const:
                while at < len(lines) and lines[at].startswith("const "):
                    at += 1
            lines.insert(at, block.rstrip("\n"))
            return "\n".join(lines), True
    return src, False


def patch_object_literals(src, insert):
    """Insert `insert` before the closing brace of every body:JSON.stringify({...})."""
    out, pos, n = [], 0, 0
    key = "body:JSON.stringify({"
    while True:
        k = src.find(key, pos)
        if k < 0:
            out.append(src[pos:])
            break
        start = k + len(key) - 1          # index of the opening brace
        depth, i, in_s, quote, esc = 0, start, False, "", False
        while i < len(src):
            c = src[i]
            if in_s:
                if esc:
                    esc = False
                elif c == "\\":
                    esc = True
                elif c == quote:
                    in_s = False
            else:
                if c in "'\"`":
                    in_s, quote = True, c
                elif c == "{":
                    depth += 1
                elif c == "}":
                    depth -= 1
                    if depth == 0:
                        break
            i += 1
        if i >= len(src):
            raise SystemExit("unbalanced braces after %r" % key)
        inner = src[start + 1:i]
        out.append(src[pos:i])
        if insert not in inner:
            out.append(insert)
            n += 1
        pos = i
    return "".join(out), n


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    d = argv[1]
    version = argv[argv.index("--version") + 1] if "--version" in argv else None
    check = "--check" in argv

    lic_p, ts_p, man_p = (os.path.join(d, f) for f in (LIC_FILE, TS_FILE, MAN_FILE))
    for p in (lic_p, ts_p, man_p):
        if not os.path.exists(p):
            print("MISSING:", p)
            return 1

    changed = []

    # ---- noor-license.js
    lic = read(lic_p)
    skipped = []
    if LIC_DONE in lic:
        print("license: already applied")
    elif "/functions/v1/jn-usage" not in lic:
        # School/free edition: it licenses through a different function and has
        # no lesson quota, so there is nothing for the server to tag here.
        m = re.search(r"const API='([^']+)'", lic)
        print("license: SKIPPED - this edition does not call jn-usage (found %s)."
              % (m.group(1) if m else "no const API"))
        print("         Add the marker only if that function is changed server-side too.")
        skipped.append(LIC_FILE)
    else:
        lic, ok = insert_after_api(lic, "/functions/v1/jn-usage", LIC_BLOCK, skip_const=True)
        if not ok:
            print("license: ANCHOR MISSING (jn-usage present but no 'const API' line)")
            return 1
        lic, n = patch_object_literals(lic, ",...PLAT")
        print("license: marker block added, %d call site(s) marked" % n)
        if n == 0:
            print("license: NOTHING PATCHED")
            return 1
        if not check:
            write(lic_p, lic)
        changed.append(LIC_FILE)

    # ---- noor-teacher-store.js
    ts = read(ts_p)
    if "const PLATFORM=" in ts:
        print("teacher-store: already applied")
    else:
        ts, ok = insert_after_api(ts, "/functions/v1/noor-teacher-store", TS_BLOCK)
        if not ok:
            print("teacher-store: ANCHOR MISSING (no 'const API ... noor-teacher-store')")
            return 1
        if "body:JSON.stringify(body)" in ts:
            ts = ts.replace(
                "body:JSON.stringify(body)",
                "body:JSON.stringify({...body,platform:PLATFORM,version:VERSION})",
                1,
            )
            print("teacher-store: marker block added, post() body marked")
        else:
            ts, n = patch_object_literals(ts, ",platform:PLATFORM,version:VERSION")
            print("teacher-store: marker block added, %d call site(s) marked" % n)
            if n == 0:
                print("teacher-store: NOTHING PATCHED")
                return 1
        if not check:
            write(ts_p, ts)
        changed.append(TS_FILE)

    # ---- manifest.json: version only, every other key left alone
    man = json.loads(read(man_p))
    if version and man.get("version") != version:
        print("manifest: version %s -> %s" % (man.get("version"), version))
        man["version"] = version
        if not check:
            write(man_p, json.dumps(man, ensure_ascii=False, indent=2) + "\n")
        changed.append(MAN_FILE)
    else:
        print("manifest: version %s (unchanged)" % man.get("version"))

    print("changed:", ", ".join(changed) if changed else "-")
    if skipped:
        print("skipped:", ", ".join(skipped))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
