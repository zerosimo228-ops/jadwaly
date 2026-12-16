#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يدمج سجل التشغيلة الحالية مع آخر نسخة على الفرع، ويعيد بناء الخريطة.

بيتشغّل من خطوة الحفظ في الـ workflow: بياخد نسخة الفرع (/tmp/remote-record.json)
ونسخة التشغيلة (/tmp/local-record.json)، ويطلع سجل واحد فيه كل المدخلات من
الاتنين (المفتاح هو رابط الملف)، من غير ما يكتب فوق شغل تشغيلة تانية.
"""
import json
import pathlib
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import telegram_post as tp  # noqa: E402


def load(path):
    p = pathlib.Path(path)
    if not p.exists():
        return {"posted": {}}
    try:
        return json.loads(p.read_text(encoding="utf-8") or "{}")
    except ValueError:
        return {"posted": {}}


def main():
    remote = load(sys.argv[1])
    local = load(sys.argv[2]) if len(sys.argv) > 2 else {"posted": {}}

    posted = dict(remote.get("posted") or {})
    remote_count = len(posted)
    added = 0
    for url, entry in (local.get("posted") or {}).items():
        if url not in posted:
            posted[url] = entry
            added += 1

    items = tp.load_items()
    by_url = {}
    for item in items:
        by_url.setdefault(item["url"], item)
    dropped = [url for url in posted if url in by_url and tp.is_excluded(by_url[url])]
    for url in dropped:
        posted.pop(url, None)

    record = {
        "chat": tp.CHAT_ID,
        "posted": posted,
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    tp.RECORD_FILE.parent.mkdir(parents=True, exist_ok=True)
    tp.RECORD_FILE.write_text(
        json.dumps(record, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8"
    )
    post_map = tp.build_map(items, posted)
    tp.MAP_FILE.write_text(
        json.dumps(post_map, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8"
    )
    print("على الفرع: %d، اتضاف من التشغيلة: %d، اتشال: %d، الإجمالي: %d، الخريطة: %d"
          % (remote_count, added, len(dropped), len(posted), post_map["count"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
