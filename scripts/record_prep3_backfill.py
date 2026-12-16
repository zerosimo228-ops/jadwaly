#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يسجل 12 كتاب من الثالث الإعدادي اتنشروا في القناة قبل إلغاء التشغيلة.

الرسائل 196-207: أول 12 كتاب في ترتيب الفهرس للصف الثالث الإعدادي.
الكتب اللي حجمها أكبر من 45 ميجا اتبعتت كروابط (202-206).
"""
import json
import os
import pathlib
import sys
import time
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import telegram_post as tp  # noqa: E402

FIRST_MESSAGE_ID = 196
COUNT = 12

rec = json.loads(tp.RECORD_FILE.read_text(encoding="utf-8"))
posted = rec.setdefault("posted", {})
items = [it for it in tp.load_items() if it["_grade_id"] == "prep3" and it["_kind"] == "textbook"]
items = items[:COUNT]
if len(items) != COUNT:
    raise SystemExit("عدد كتب الثالث الإعدادي أقل من %d" % COUNT)

added = 0
for offset, item in enumerate(items):
    url = item["url"]
    if url in posted:
        continue
    mid = FIRST_MESSAGE_ID + offset
    size = (item.get("verified") or {}).get("bytes") or 0
    entry = {
        "grade": item["_grade"],
        "message_id": mid,
        "posted_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "title": tp.display_title(item),
    }
    if size and size > tp.MAX_UPLOAD:
        entry.update({"mode": "link", "reason": "size"})
    else:
        entry.update({
            "mode": "document",
            "file_name": os.path.basename(urllib.parse.urlparse(url).path),
            "file_size": size,
        })
    posted[url] = entry
    added += 1
    print("سجلت", mid, item["subject"])

rec["posted"] = posted
rec["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
tp.RECORD_FILE.write_text(json.dumps(rec, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
post_map = tp.build_map(tp.load_items(), posted)
tp.MAP_FILE.write_text(json.dumps(post_map, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
print("اتضاف %d مدخل، إجمالي %d، والخريطة %d" % (added, len(posted), post_map["count"]))
