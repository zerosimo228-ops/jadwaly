#!/usr/bin/env python3
"""One-off follow-up after the archive-additions import.

1. The additions landed in a stray top-level stage ("sec3"); move those papers
   into the real grade (stage "sec", grade "sec3") and drop the empty stage.
2. Teach the Telegram poster to skip any item marked channel=false, so archive
   material that belongs on the site can never be posted to the channel.
"""
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "data", "egypt-study-resources.json")
POSTER = os.path.join(ROOT, "scripts", "telegram_post.py")

ANCHOR = '    seen = set()\n    for item in items:\n        if is_excluded(item):\n            continue\n'
PATCHED = '    seen = set()\n    for item in items:\n        if item.get("channel") is False:\n            continue\n        if is_excluded(item):\n            continue\n'


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    stray = next((s for s in idx["stages"] if s.get("id") == "sec3"), None)
    moved = 0
    if stray:
        target_stage = next(s for s in idx["stages"] if s.get("id") == "sec")
        target = next(g for g in target_stage["grades"] if g.get("id") == "sec3")
        target.setdefault("past_papers", [])
        have = {it["url"] for it in target["past_papers"]}
        for g in stray.get("grades", []):
            for kind in ("textbooks", "model_exams", "past_papers"):
                for it in g.get(kind) or []:
                    if it["url"] in have:
                        continue
                    target["past_papers" if kind == "past_papers" else kind].append(it)
                    have.add(it["url"])
                    moved += 1
        idx["stages"] = [s for s in idx["stages"] if s is not stray]

    counts = {"stages": len(idx["stages"]), "grades": 0, "files": 0}
    for st in idx["stages"]:
        for g in st["grades"]:
            counts["grades"] += 1
            for k in ("textbooks", "model_exams", "past_papers"):
                counts["files"] += len(g.get(k) or [])
    meta = idx.setdefault("meta", {})
    meta["counts"] = counts
    meta["updated_at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    json.dump(idx, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("moved %d papers into sec/sec3; stages=%d files=%d" % (moved, counts["stages"], counts["files"]))

    src = open(POSTER, encoding="utf-8").read()
    if 'if item.get("channel") is False:' in src:
        print("poster already patched")
    elif ANCHOR in src:
        open(POSTER, "w", encoding="utf-8").write(src.replace(ANCHOR, PATCHED, 1))
        print("poster patched: channel=false items are skipped")
    else:
        raise SystemExit("poster anchor not found - not touching it")
    return 0


if __name__ == "__main__":
    sys.exit(main())
