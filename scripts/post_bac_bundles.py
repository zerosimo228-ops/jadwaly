#!/usr/bin/env python3
"""Post the Baccalaureate material to the channel.

MODE=bundle: one post per subject, the subject's PDFs merged into one file.
MODE=files : one post per file (the part and language are in the title), and a
             file over the 45 MB upload limit is posted as a download link.
"""
import json, os, pathlib, sys, time

import bac_common as C


def main():
    cat = json.load(open(C.CATALOGUE, encoding="utf-8"))
    rows = [r for r in cat["items"] if r.get("grade") == C.GRADE and r.get("url")]
    groups = {}
    for r in rows:
        if C.MODE == "files":
            key = (r.get("track") or "", r["subject"], r.get("part") or "", r.get("lang") or "", r["url"])
        else:
            key = (r.get("track") or "", r["subject"])
        groups.setdefault(key, []).append(r)
    record = json.loads(C.RECORD.read_text(encoding="utf-8")) if C.RECORD.exists() else {"posted": {}}
    posted = record.setdefault("posted", {})
    C.log("صف %s — وضع %s: %d ملف في %d مجموعة" % (C.GRADE, C.MODE, len(rows), len(groups)))

    work = pathlib.Path(os.environ.get("RUNNER_TEMP") or "/tmp") / "bac-work"
    work.mkdir(parents=True, exist_ok=True)
    done, results = 0, []

    for gkey, items in sorted(groups.items()):
        if done >= C.COUNT:
            break
        track, subject = gkey[0], gkey[1]
        part = gkey[2] if len(gkey) > 2 else ""
        lang = gkey[3] if len(gkey) > 3 else ""
        if C.MODE == "files":
            key = C.file_key(C.GRADE, track, subject, part, lang, items[0]["url"])
        else:
            key = C.bundle_key(C.GRADE, track, subject)
        if key in posted:
            continue
        C.log("— %s | %s | %s | %d ملف" % (C.GRADE_LABEL[C.GRADE], subject, part or "-", len(items)))

        paths = []
        for idx, it in enumerate(items):
            dest = work / ("%s_%02d.pdf" % (key.rsplit("/", 1)[-1], idx))
            try:
                C.download(it["url"], dest)
                paths.append(dest)
            except Exception as exc:
                C.log("   تنزيل فشل: %s (%s)" % (it["url"], exc))
        if not paths:
            results.append((subject, part, "failed", "مفيش ملف اتنزّل"))
            continue

        if C.MODE == "files":
            payload, size = paths[0], paths[0].stat().st_size
        else:
            payload = work / ("bundle_%s.pdf" % key.rsplit("/", 1)[-1])
            try:
                size = C.merge(paths, payload)
            except Exception as exc:
                results.append((subject, part, "failed", "الدمج فشل: %s" % exc))
                continue

        if size > C.MAX_UPLOAD:
            cap = C.caption(C.GRADE, track, subject, part, lang, len(paths), is_link=True)
            text = "%s\n\n📦 لينك التحميل:\n%s" % (cap, items[0]["url"])
            if C.DRY:
                results.append((subject, part, "dry", "لينك (%.0f ميجا)" % (size / 1048576)))
                done += 1
                continue
            res = C.tg("sendMessage", {"chat_id": C.CHAT, "text": text[:4000], "parse_mode": "HTML",
                                       "disable_web_page_preview": "false"})
            mode = "link"
        else:
            cap = C.caption(C.GRADE, track, subject, part, lang, len(paths))
            if C.DRY:
                C.log("   تجربة: %s (%.0f ميجا)" % (subject, size / 1048576))
                results.append((subject, part, "dry", "%.0f ميجا" % (size / 1048576)))
                done += 1
                continue
            res = C.tg("sendDocument", {"chat_id": C.CHAT, "caption": cap, "parse_mode": "HTML"},
                       {"document": ("%s.pdf" % key.rsplit("/", 1)[-1], str(payload), "application/pdf")})
            mode = "document"

        if res.get("ok"):
            mid = res["result"]["message_id"]
            posted[key] = {"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "grade": C.GRADE,
                           "track": track, "subject": subject, "message_id": mid, "posted_as": mode}
            results.append((subject, part, "ok", "https://t.me/%s/%s" % (C.CHAT.lstrip("@"), mid)))
            done += 1
        else:
            results.append((subject, part, "failed", res.get("description", "?")))

    if not C.DRY:
        C.save(record, posted)
    for r in results:
        C.log("   %s | %s | %s | %s" % r)
    ok = sum(1 for r in results if r[1] in ("ok", "dry") or r[2] in ("ok", "dry"))
    C.log("خلص: %d تمام، %d فشل" % (ok, len(results) - ok))
    return 0


if __name__ == "__main__":
    sys.exit(main())
