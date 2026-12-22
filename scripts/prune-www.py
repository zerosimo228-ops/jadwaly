#!/usr/bin/env python3
"""Drop files from the assembled www that nothing in the app loads.

The APK build copies the whole data/ directory and tops the mp3 list up from
the preview repo, so files that only feed the build scripts (or an old version
of a feature) end up inside the APK. Nothing in www references them, so they
are dead weight in every student's download.

This runs after www is assembled and before cap sync. A candidate is deleted
only when no page, script, style or manifest in www mentions its name; if
something does reference it, the file stays and the run says so, so a later
change that starts using one of these files can never be broken by this step.
"""

import os
import sys

CANDIDATES = [
    # data files only the build scripts read (the app loads bank.json,
    # dayq.b64.txt and the library JSONs named in library.html)
    "data/egypt-study-resources.json",
    "data/telegram-posts.json",
    "data/teacher-free-files.json",
    "data/teacher-free-files-1.json",
    "data/teacher-free-files-2.json",
    "data/azhar-exams-manifest.json",
    "data/archive-additions-azhar.tsv",
    "data/archive-additions-sec3.tsv",
    "data/models-2025-2026-a.tsv",
    "data/models-2025-2026-b.tsv",
    # superseded by data/bank.json, still cached by an old sw.js list
    "data/qbank.json",
    # voice lines that came over from the preview repo and nothing plays
    "zaghloul-voice.mp3",
    "zg-lines.mp3",
    # a second copy of the mascot under a different spelling (the app loads
    # zaghlool-character.png, with two o's), and a favicon only a browser tab uses
    "zaghloul-character.png",
    "icons/favicon-32.png",
    # empty Capacitor placeholders
    "cordova.js",
    "cordova_plugins.js",
]

SCAN_EXT = (".html", ".js", ".css", ".json", ".webmanifest", ".txt")


def text_files(root):
    for base, _dirs, files in os.walk(root):
        for name in files:
            if name.lower().endswith(SCAN_EXT):
                yield os.path.join(base, name)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else "www"
    if not os.path.isdir(root):
        print("prune-www: %s not found, nothing to do" % root)
        return 0

    texts = []
    for path in text_files(root):
        try:
            with open(path, encoding="utf-8", errors="replace") as fh:
                texts.append((path, fh.read()))
        except OSError:
            continue

    removed = []
    kept = []
    for rel in CANDIDATES:
        full = os.path.join(root, rel)
        if not os.path.isfile(full):
            continue
        base = os.path.basename(rel)
        users = [p for p, t in texts if base in t and os.path.abspath(p) != os.path.abspath(full)]
        if users:
            kept.append((rel, users))
            continue
        size = os.path.getsize(full)
        os.remove(full)
        removed.append((rel, size))

    for rel, size in removed:
        print("prune-www: removed %-38s %7.1f KB" % (rel, size / 1024.0))
    for rel, users in kept:
        print("prune-www: kept %s (referenced by %s)" % (rel, ", ".join(os.path.relpath(u, root) for u in users)))
    total = sum(s for _r, s in removed)
    print("prune-www: %d files, %.2f MB off the download" % (len(removed), total / 1048576.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())
