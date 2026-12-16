#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يسجل رسائل اتنشرت فعلًا في القناة بس السجل ضاعها.

الدفعات (صف، نوع، أول رقم رسالة، عدد):
- الأول الثانوي، كتب، 209-231
- الأول الإعدادي، كتب، 232-252 (النسخة اللي فضلت في القناة)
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

BATCHES = [
    ("sec1", "textbook", 209, 23),
    ("prep1", "textbook", 232, 21),
]

rec = json.loads(tp.RECORD_FILE.read_text(encoding="utf-8"))
posted = rec.setdefault("posted", {})
items = tp.load_items()

for grade_id, kind, first_id, count in BATCHES:
    pending = [it for it in items if it["_grade_id"] == grade_id and it["_kind"] == kind
               and it["url"] not in posted]
    if len(pending) < count:
        print("تحذير: %s فيه %d ملف لسه مش مسجل، والمتوقع %d" % (grade_id, len(pending), count))
    for offset, item in enumerate(pending[:count]):
        mid = first_id + offset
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
                "file_name": os.path.basename(urllib.parse.urlparse(item["url"]).path),
                "file_size": size,
            })
        posted[item["url"]] = entry
        print("سجلت", mid, grade_id, item["subject"])

rec["posted"] = posted
tp.RECORD_FILE.write_text(json.dumps(rec, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
print("إجمالي السجل بعد الدفعات:", len(posted))
