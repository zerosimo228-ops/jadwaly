#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ينشر ملفات الوزارة في قناة تيليجرام كباقات: بوست واحد لكل (صف + مادة).

بدل ما كل ملف يتبعت لوحده (زحمة على القناة)، السكربت بيجمّع ملفات نفس الصف
ونفس المادة في PDF واحد ويبعته برسالة واحدة، والبوسط بيقول جواه إيه بالظبط.

- يقرأ: data/egypt-study-resources.json وdata/telegram-posted.json
- بيسجّل كل ملف جوّه الباقة في السجل، فمفيش ملف يتنشر مرتين.
- الملفات اللي عليها channel:false في الفهرس مش بتتنشر إلا لو INCLUDE_CHANNEL_FALSE=true.
- التوكن من السر TELEGRAM_BOT_TOKEN، ومش بيتطبع ولا بيتكتب في أي ملف.
"""

import hashlib
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "egypt-study-resources.json"
RECORD_FILE = ROOT / "data" / "telegram-posted.json"
MAP_FILE = ROOT / "data" / "telegram-posts.json"

TOKEN = (os.environ.get("TELEGRAM_BOT_TOKEN") or "").strip()
CHAT_ID = os.environ.get("TELEGRAM_CHAT_ID", "@jadwalyplus")
KIND_RAW = (os.environ.get("KIND") or "models").strip().lower()
GRADE_RAW = (os.environ.get("GRADE") or "all").strip()
COUNT_RAW = (os.environ.get("COUNT") or "6").strip()
INCLUDE_FLAGGED = (os.environ.get("INCLUDE_CHANNEL_FALSE") or "").strip().lower() in ("1", "true", "yes", "on")
DRY_RUN = (os.environ.get("DRY_RUN") or "").strip().lower() in ("1", "true", "yes", "on")

MAX_UPLOAD = 45 * 1024 * 1024
MAX_CAPTION = 1024

KINDS = {
    "models": ("model_exams", "model_exam", "نماذج امتحانات"),
    "past": ("past_papers", "past_paper", "امتحانات سابقة"),
}
KIND_LABEL = {
    "model_exam": "نماذج امتحانات الوزارة",
    "past_paper": "أوراق امتحانات سابقة",
}


def log(msg):
    print(msg, flush=True)


def esc(text):
    return str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def bundle_key(grade_id, kind, subject):
    slug = hashlib.sha1(("%s|%s|%s" % (grade_id, kind, subject)).encode("utf-8")).hexdigest()[:10]
    return "bundle://moe/%s/%s/%s" % (grade_id, kind, slug)


def resolve_kinds(raw):
    if raw in ("", "all", "both", "الكل"):
        return ["models", "past"]
    if raw in KINDS:
        return [raw]
    aliases = {"model_exams": "models", "model_exam": "models", "past_papers": "past", "past_paper": "past",
               "نماذج": "models", "نماذج امتحانات": "models", "امتحانات": "past", "امتحانات سابقة": "past"}
    if raw in aliases:
        return [aliases[raw]]
    raise SystemExit("نوع الملفات مش معروف: %r (المتاح: models / past / all)" % raw)


def download(url, dest):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; jadwaly-telegram-bot/1.0; +https://github.com/zerosimo228-ops/jadwaly)",
        "Accept": "*/*",
    })
    with urllib.request.urlopen(req, timeout=300) as resp, open(dest, "wb") as fh:
        while True:
            chunk = resp.read(262144)
            if not chunk:
                break
            fh.write(chunk)
    return os.path.getsize(dest)


def merge_pdfs(paths, out):
    from pypdf import PdfWriter
    writer = PdfWriter()
    used = 0
    for path in paths:
        try:
            writer.append(str(path))
            used += 1
        except Exception as exc:
            log("   تخطّي ملف مش PDF سليم: %s (%s)" % (os.path.basename(path), exc))
    if not used:
        raise RuntimeError("مفيش ملف اتقرأ كـPDF")
    with open(out, "wb") as fh:
        writer.write(fh)
    writer.close()
    return os.path.getsize(out), used


def api(method, fields, file_spec=None, attempt=1):
    url = "https://api.telegram.org/bot%s/%s" % (TOKEN, method)
    if file_spec:
        boundary = "----jadwaly%d" % int(time.time() * 1000)
        chunks = []
        for key, value in fields.items():
            chunks.append(("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n"
                           % (boundary, key, value)).encode("utf-8"))
        fname, path, mime = file_spec
        chunks.append(("--%s\r\nContent-Disposition: form-data; name=\"document\"; filename=\"%s\"\r\n"
                       "Content-Type: %s\r\n\r\n" % (boundary, fname, mime)).encode("utf-8"))
        with open(path, "rb") as fh:
            chunks.append(fh.read())
        chunks.append(("\r\n--%s--\r\n" % boundary).encode("utf-8"))
        body = b"".join(chunks)
        ctype = "multipart/form-data; boundary=%s" % boundary
    else:
        body = urllib.parse.urlencode(fields).encode("utf-8")
        ctype = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=body, headers={"Content-Type": ctype})
    try:
        with urllib.request.urlopen(req, timeout=900) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
        try:
            payload = json.loads(raw)
        except ValueError:
            payload = {"ok": False, "description": raw[:400]}
    except Exception as exc:
        if attempt < 3:
            time.sleep(3 * attempt)
            return api(method, fields, file_spec, attempt + 1)
        return False, {"description": "%s: %s" % (type(exc).__name__, exc)}
    if payload.get("ok"):
        return True, payload.get("result")
    return False, {"error_code": payload.get("error_code"), "description": payload.get("description")}


def caption_for(grade_name, subject, kind, items, n_used):
    titles = []
    for item in items[:8]:
        title = (item.get("title") or "").strip()
        if title and title not in ("غير محدد", "غير محدد على صفحة الوزارة") and title not in titles:
            titles.append(title)
    years = []
    for item in items:
        year = (item.get("year") or "").strip()
        if year and year not in ("غير محدد", "غير محدد على صفحة الوزارة") and year not in years:
            years.append(year)
    head = "%s — %s" % (grade_name, subject)
    lines = ["🏫 %s" % esc(grade_name),
             "📚 المادة: %s" % esc(subject),
             "🗂 النوع: %s — %d ملف في PDF واحد" % (esc(KIND_LABEL.get(kind, kind)), n_used)]
    if years:
        lines.append("📅 السنة: %s" % esc(" / ".join(years[:3])))
    if len(titles) > 1:
        lines.append("📄 جواه: %s" % esc("، ".join(titles)))
    lines.append("🏛 وزارة التربية والتعليم")
    return ("📘 <b>%s</b>\n%s" % (esc(head), "\n".join(lines)))[:MAX_CAPTION]


def main():
    if not DRY_RUN and not TOKEN:
        raise SystemExit("مفيش توكن البوت (TELEGRAM_BOT_TOKEN) في إعدادات المستودع.")
    if not DATA_FILE.exists():
        raise SystemExit("ملف البيانات مش موجود: %s" % DATA_FILE)

    try:
        count = int(COUNT_RAW)
    except ValueError:
        raise SystemExit("عدد البوسطات لازم يكون رقم: %r" % COUNT_RAW)
    if count < 1 or count > 20:
        raise SystemExit("عدد البوسطات في التشغيلة من 1 لـ20.")

    kinds = resolve_kinds(KIND_RAW)
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    record = json.loads(RECORD_FILE.read_text(encoding="utf-8")) if RECORD_FILE.exists() else {"chat": CHAT_ID, "posted": {}}
    record.setdefault("chat", CHAT_ID)
    posted = record.setdefault("posted", {})

    groups = {}
    order = []
    for stage in data.get("stages", []):
        for grade in stage.get("grades", []):
            gid = grade.get("id") or ""
            gname = grade.get("name") or gid
            if GRADE_RAW not in ("", "all", "الكل") and GRADE_RAW not in (gid, gname):
                continue
            for bucket, kind, _label in [KINDS[k] for k in kinds]:
                for row in grade.get(bucket) or []:
                    url = (row.get("url") or "").strip()
                    if not url:
                        continue
                    if row.get("channel") is False and not INCLUDE_FLAGGED:
                        continue
                    if url in posted:
                        continue
                    subject = (row.get("subject") or "").strip() or "بدون مادة"
                    key = (gid, kind, subject)
                    if key not in groups:
                        groups[key] = {"grade_id": gid, "grade_name": gname, "kind": kind,
                                       "subject": subject, "items": []}
                        order.append(key)
                    groups[key]["items"].append(row)

    groups = [groups[k] for k in order if groups[k]["items"]]
    groups.sort(key=lambda g: (0 if g["kind"] == "model_exam" else 1, g["grade_id"], g["subject"]))
    total_files = sum(len(g["items"]) for g in groups)
    log("باقات مستنية: %d باقة فيها %d ملف.%s" % (len(groups), total_files, " (تجربة بدون نشر)" if DRY_RUN else ""))
    for g in groups:
        log("  %s | %s | %s | %d ملف" % (g["grade_name"], KIND_LABEL.get(g["kind"], g["kind"]), g["subject"], len(g["items"])))

    work = pathlib.Path(os.environ.get("RUNNER_TEMP") or "/tmp") / "moe-bundles"
    work.mkdir(parents=True, exist_ok=True)
    done, results = 0, []

    for group in groups:
        if done >= count:
            break
        key = bundle_key(group["grade_id"], group["kind"], group["subject"])
        if key in posted:
            continue
        log("— %s | %s | %d ملف" % (group["grade_name"], group["subject"], len(group["items"])))
        paths, used_items = [], []
        for idx, item in enumerate(group["items"]):
            dest = work / ("%s_%02d.pdf" % (key.rsplit("/", 1)[-1], idx))
            try:
                download(item["url"], dest)
                paths.append(dest)
                used_items.append(item)
            except Exception as exc:
                log("   تنزيل فشل: %s (%s)" % (item["url"][:90], exc))
        if not paths:
            results.append((group, "failed", "مفيش ملف اتنزّل"))
            continue

        payload = work / ("bundle_%s.pdf" % key.rsplit("/", 1)[-1])
        try:
            size, used = merge_pdfs(paths, payload)
        except Exception as exc:
            results.append((group, "failed", "الدمج فشل: %s" % exc))
            continue
        if size > MAX_UPLOAD:
            results.append((group, "skipped", "الباقة أكبر من 45 ميجا (%.0f)" % (size / 1048576)))
            continue

        caption = caption_for(group["grade_name"], group["subject"], group["kind"], used_items, used)
        if DRY_RUN:
            results.append((group, "dry", "%.1f ميجا / %d ملف" % (size / 1048576, used)))
            done += 1
            continue

        ok, res = api("sendDocument", {"chat_id": CHAT_ID, "caption": caption, "parse_mode": "HTML"},
                      ("%s.pdf" % key.rsplit("/", 1)[-1], str(payload), "application/pdf"))
        if not ok:
            results.append((group, "failed", str(res.get("description"))[:120]))
            continue

        mid = res.get("message_id")
        stamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        posted[key] = {"at": stamp, "grade": group["grade_id"], "subject": group["subject"],
                       "kind": group["kind"], "message_id": mid, "posted_as": "bundle", "files": used}
        for item in used_items:
            posted[item["url"]] = {"posted_at": stamp, "message_id": mid, "mode": "bundle",
                                   "grade": group["grade_id"], "subject": group["subject"],
                                   "bundle": key}
        results.append((group, "ok", "https://t.me/%s/%s" % (CHAT_ID.lstrip("@"), mid)))
        done += 1

    if not DRY_RUN and done:
        RECORD_FILE.write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
        if MAP_FILE.exists():
            mapping = json.loads(MAP_FILE.read_text(encoding="utf-8"))
            posts = mapping.setdefault("posts", {})
            for key, info in posted.items():
                if not info.get("message_id"):
                    continue
                posts[key] = {"catalog_id": key, "grade": info.get("grade", ""), "grade_id": info.get("grade", ""),
                              "subject": info.get("subject", ""), "doc_kind": info.get("kind", ""),
                              "posted_as": info.get("posted_as") or info.get("mode", "bundle"),
                              "message_id": info["message_id"], "title": info.get("subject", ""),
                              "message_url": "https://t.me/%s/%s" % (CHAT_ID.lstrip("@"), info["message_id"])}
            mapping["count"] = len(posts)
            mapping["generated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            MAP_FILE.write_text(json.dumps(mapping, ensure_ascii=False, indent=1), encoding="utf-8")

    log("— النتيجة —")
    for group, status, note in results:
        log("  %s | %s | %s | %s" % (group["grade_name"], group["subject"], status, note))
    if DRY_RUN:
        log("تجربة بدون نشر: مفيش رسالة اتبعتت ومفيش سجل اتغير.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
