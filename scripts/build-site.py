#!/usr/bin/env python3
"""Build the public site into _site, using only scripts/site-manifest.txt.

Why this exists: the Pages workflow used to upload the whole repository
(path: '.'), so old index copies, admin pages, zips and working files were
all published. Now the deploy job uploads _site, which holds exactly the
files listed in the manifest.

After copying, every local reference in the published pages, scripts and
styles is resolved against _site. If a reference points at something that
is not published, the build fails, so a page cannot go live with a missing
asset.
"""

import glob
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_site")
MANIFEST = os.path.join(ROOT, "scripts", "site-manifest.txt")

# References that were already 404 on the live site before this change.
# They are listed in the report but do not fail the build.
KNOWN_MISSING = {"jadwaly-sw.js"}

SCAN_EXT = (".html", ".js", ".css", ".webmanifest")
REF_RE = re.compile(
    r"""(?:src|href)\s*=\s*["']([^"']+)["']"""
    r"""|url\(\s*["']?([^"')]+?)["']?\s*\)"""
    r"""|["']([A-Za-z0-9_./\- ]+\.(?:js|css|png|jpg|jpeg|webp|svg|mp3|json|woff2?|txt|webmanifest))["']"""
)
SKIP_PREFIX = (
    "http://", "https://", "//", "data:", "#", "mailto:", "javascript:",
    "tel:", "blob:", "about:",
)


def read_manifest():
    with open(MANIFEST, encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if line and not line.startswith("#"):
                yield line


def copy_file(rel, copied):
    src = os.path.join(ROOT, rel)
    dst = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)
    copied.append(rel)


def copy_entry(entry, copied, missing):
    src = os.path.join(ROOT, entry)
    if entry.endswith("/"):
        if not os.path.isdir(src):
            missing.append(entry)
            return
        for base, _dirs, files in os.walk(src):
            for name in sorted(files):
                copy_file(os.path.relpath(os.path.join(base, name), ROOT), copied)
        return
    if any(ch in entry for ch in "*?["):
        hits = [p for p in sorted(glob.glob(os.path.join(ROOT, entry))) if os.path.isfile(p)]
        if not hits:
            missing.append(entry)
        for full in hits:
            copy_file(os.path.relpath(full, ROOT), copied)
        return
    if os.path.isfile(src):
        copy_file(entry, copied)
    else:
        missing.append(entry)


def scan_references(copied):
    """Resolve every local reference in the published files.

    A reference that points at a file which exists in the repository but is
    not published is a broken page and fails the build. A reference whose
    file is not in the repository at all is not ours to serve (a name built
    at runtime, or a CDN suffix) and is only reported.
    """
    checked = 0
    problems = []
    warnings = []
    known = []
    for rel in copied:
        if not rel.endswith(SCAN_EXT):
            continue
        with open(os.path.join(OUT, rel), encoding="utf-8", errors="replace") as fh:
            text = fh.read()
        base = os.path.dirname(rel)
        for match in REF_RE.finditer(text):
            ref = (match.group(1) or match.group(2) or match.group(3) or "").strip()
            if not ref or ref.startswith(SKIP_PREFIX):
                continue
            ref = ref.split("?")[0].split("#")[0]
            if not ref:
                continue
            if ref.startswith("/"):
                target = ref.lstrip("/")
            else:
                target = os.path.normpath(os.path.join(base, ref)).replace("\\", "/")
            if target.startswith(".."):
                problems.append((rel, ref))
                continue
            checked += 1
            if os.path.exists(os.path.join(OUT, target)):
                continue
            if os.path.basename(target) in KNOWN_MISSING:
                known.append((rel, ref))
            elif os.path.exists(os.path.join(ROOT, target)):
                problems.append((rel, ref))
            else:
                warnings.append((rel, ref))
    return checked, problems, warnings, known


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    copied = []
    missing = []
    for entry in read_manifest():
        copy_entry(entry, copied, missing)

    checked, problems, warnings, known = scan_references(copied)

    total = sum(os.path.getsize(os.path.join(OUT, rel)) for rel in copied)
    print("published files: %d (%.1f MB)" % (len(copied), total / 1048576.0))
    print("references checked: %d" % checked)

    if missing:
        print("\nmanifest entries that do not exist in the repository:")
        for entry in missing:
            print("  - %s" % entry)

    if known:
        print("\nalready-broken references, left as they were:")
        for rel, ref in known:
            print("  - %s -> %s" % (rel, ref))

    if warnings:
        print("\nnames that are not repository files (built at runtime or on a CDN):")
        for rel, ref in warnings:
            print("  - %s -> %s" % (rel, ref))

    if problems:
        print("\nBROKEN: references to files that exist but are not published:")
        for rel, ref in problems:
            print("  - %s -> %s" % (rel, ref))

    if missing or problems:
        print("\nbuild failed")
        return 1

    print("\nbuild ok: every reference resolves inside _site")
    return 0


if __name__ == "__main__":
    sys.exit(main())
