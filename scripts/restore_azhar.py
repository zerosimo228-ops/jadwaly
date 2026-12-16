#!/usr/bin/env python3
"""One-off: forget the Azhar sec1 posts that were deleted by mistake.

The cleanup run removed channel messages 301-358 before it was cancelled. The
posts themselves are fine (the library and the map keep them); only the channel
messages are gone. Removing those URLs from data/telegram-posted.json lets the
normal poster send them again on the next run, with the same captions.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "data", "telegram-posts.json")
RECORD = os.path.join(ROOT, "data", "telegram-posted.json")
START = int(os.environ.get("START_ID") or 301)
END = int(os.environ.get("END_ID") or 358)
AZHAR_GRADE = "الأول الثانوي الأزهري"


def main():
    m = json.load(open(MAP, encoding="utf-8"))
    targets = [u for u, v in m.get("posts", {}).items()
               if (v.get("grade_id") in ("az-sec1", AZHAR_GRADE) or v.get("grade") == AZHAR_GRADE)
               and START <= int(v.get("message_id") or 0) <= END]
    rec = json.load(open(RECORD, encoding="utf-8"))
    posted = rec.setdefault("posted", {})
    removed = 0
    for u in targets:
        if u in posted:
            posted.pop(u)
            removed += 1
    for u in targets:
        m["posts"].pop(u, None)
    m["count"] = len(m.get("posts", {}))
    json.dump(rec, open(RECORD, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(m, open(MAP, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("targets %d | removed from record %d" % (len(targets), removed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
