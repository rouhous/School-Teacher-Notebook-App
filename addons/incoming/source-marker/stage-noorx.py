#!/usr/bin/env python3
"""يجهّز assets/noorx للبناء: أرشيف الإضافة + علامة المصدر، قبل أي zip أو gradle.

الخطوات:
 1. نسخ ملفات الأرشيف الأربعة (content.js, gemini-background.js, manifest.json, noor-hub.js)
    من مجلد النسخة (school/ أو daftar/) إلى مجلد assets/noorx في الشجرة.
 2. تشغيل apply-source-marker.py على المجلد نفسه، حتى لا يضيع platform/version في أي بناء.
 3. إصلاح كشف Edge على أندرويد: /Edg\\// ← /EdgA?\\// في noor-license.js و noor-teacher-store.js.
 4. تحقّق: العلامة موجودة، و الملفات تمرّ node --check.

الاستعمال:
  python3 stage-noorx.py --tree <assets/noorx> --archive <.../school|daftar> --edition school --version 2.9.44
  python3 stage-noorx.py --tree ... --check          # فحص بلا كتابة
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APPLIER = os.path.join(HERE, "apply-source-marker.py")
ARCHIVE_FILES = ["content.js", "gemini-background.js", "manifest.json", "noor-hub.js"]
MARKED_FILES = ["noor-license.js", "noor-teacher-store.js"]


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("FAILED %s\n%s%s" % (" ".join(cmd), r.stdout, r.stderr))
    return r.stdout


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--tree", required=True, help="assets/noorx داخل شجرة البناء")
    ap.add_argument("--archive", required=True, help="مجلد النسخة في الأرشيف (فيه noorx/)")
    ap.add_argument("--edition", required=True, choices=["school", "daftar"])
    ap.add_argument("--version", default="", help="إصدار الإضافة داخل المانيفست")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv[1:])

    src = os.path.join(a.archive, "noorx") if os.path.isdir(os.path.join(a.archive, "noorx")) else a.archive
    if not os.path.isdir(a.tree):
        sys.exit("tree not found: " + a.tree)

    # 1) ملفات الأرشيف
    for f in ARCHIVE_FILES:
        s = os.path.join(src, f)
        if not os.path.isfile(s):
            sys.exit("archive file missing: " + s)
        if not a.check:
            shutil.copy2(s, os.path.join(a.tree, f))
    print("archive: copied %d files from %s" % (len(ARCHIVE_FILES), src))

    # 2) علامة المصدر
    cmd = [sys.executable, APPLIER, a.tree]
    if a.version:
        cmd += ["--version", a.version]
    if a.check:
        cmd += ["--check"]
    out = run(cmd)
    print(out.strip())
    license_skipped = "license: SKIPPED" in out

    # 3) Edge على أندرويد: EdgA/ يُقرأ chrome
    if not a.check:
        for f in MARKED_FILES:
            p = os.path.join(a.tree, f)
            if not os.path.isfile(p):
                continue
            with open(p, encoding="utf-8") as fh:
                s = fh.read()
            s2 = s.replace("/Edg\\//", "/EdgA?\\//")
            if s2 != s:
                with open(p, "w", encoding="utf-8") as fh:
                    fh.write(s2)
                print("edge-android: %s" % f)

    # 4) تحقّق
    man = json.load(open(os.path.join(a.tree, "manifest.json"), encoding="utf-8"))
    print("manifest version: %s" % man.get("version"))
    problems = []
    for f in MARKED_FILES:
        p = os.path.join(a.tree, f)
        if not os.path.isfile(p):
            print("verify: %s (غير موجودة في هذه النسخة)" % f)
            continue
        s = open(p, encoding="utf-8").read()
        has = ("PLATFORM" in s and "VERSION" in s)
        if f == "noor-license.js" and license_skipped:
            print("verify: %s platform=skipped-by-design (النسخة المدرسية ما تستعملش jn-usage)" % f)
        else:
            print("verify: %s platform=%s edge-android=%s" % (f, "yes" if has else "NO", "yes" if "/EdgA?\\//" in s else "no"))
            if not has:
                problems.append(f + ": لا علامة مصدر")
        if not a.check:
            r = subprocess.run(["node", "--check", p], capture_output=True, text=True)
            if r.returncode != 0:
                problems.append(f + ": node --check فشل")
    if problems:
        sys.exit("VERIFY FAILED: " + "; ".join(problems))
    print("OK")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
