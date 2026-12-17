#!/usr/bin/env python3
"""One-off: correct the Azhar labelling in the library and re-queue the posts.

The catalogue keeps two Azhar sets apart:
  * sys2 = "bac"  -> the new Baccalaureate system, i.e. 2026/2027. These belong on the channel.
  * sys2 = "old"  -> the 1447-2026 booklet. That is last year, so the site only.

This script sets the year on the bac set to 2026/2027, marks the old set
channel=false, and forgets the channel messages 258-397 in the record so the
poster can send the bac set again with the corrected caption.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "data", "egypt-study-resources.json")
MAP = os.path.join(ROOT, "data", "telegram-posts.json")
RECORD = os.path.join(ROOT, "data", "telegram-posted.json")
NEW_TERM = "العام الدراسي 2026/2027"
START, END = 258, 397


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    stage = next(s for s in idx["stages"] if s.get("id") == "azhar_books")
    fixed = old = 0
    for g in stage["grades"]:
        for it in g.get("textbooks") or []:
            if g["id"] == "az-sec1":
                it["term"] = NEW_TERM
                it["year"] = ""
                it["channel"] = True
                fixed += 1
            else:
                it["channel"] = False
                old += 1
    json.dump(idx, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    m = json.load(open(MAP, encoding="utf-8"))
    rec = json.load(open(RECORD, encoding="utf-8"))
    posted = rec.setdefault("posted", {})
    targets = [u for u, v in m.get("posts", {}).items()
               if START <= int(v.get("message_id") or 0) <= END]
    for u in targets:
        posted.pop(u, None)
        m["posts"].pop(u, None)
    m["count"] = len(m["posts"])
    json.dump(rec, open(RECORD, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(m, open(MAP, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("bac items relabelled %d | old set marked channel=false %d | forgotten from record %d"
          % (fixed, old, len(targets)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
