#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ينشر ملفات وزارة التربية والتعليم في قناة تيليجرام @jadwalyplus.

يعمل داخل GitHub Actions. يقرأ توكن البوت من السر TELEGRAM_BOT_TOKEN
ولا يطبعه ولا يكتبه في أي ملف. كل ملف ينشره يُسجَّل في
data/telegram-posted.json، فالتشغيلة الجديدة تكمل من حيث توقفت
ولا تنشر نفس الملف مرتين.
"""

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

CHAT_ID = os.environ.get("TELEGRAM_CHAT_ID", "@jadwalyplus")
TOKEN = (os.environ.get("TELEGRAM_BOT_TOKEN") or "").strip()
COUNT_RAW = (os.environ.get("COUNT") or "5").strip()
GRADE_RAW = (os.environ.get("GRADE") or "").strip()
TYPE_RAW = (os.environ.get("FILE_TYPE") or "").strip()
DRY_RUN = (os.environ.get("DRY_RUN") or "").strip().lower() in ("1", "true", "yes", "on")

# تيليجرام بيقبل رفع 50 ميجا كحد أقصى لكل ملف، فبنوقف عند 45 ميجا
MAX_UPLOAD = 45 * 1024 * 1024
MAX_CAPTION = 1024
MAX_TEXT = 4096

# النماذج الاسترشادية: الثالث الثانوي بس، ولسنة 2026 أو 2027 بس (قرار المستخدم).
MODEL_EXAM_GRADES = ("sec3",)
MODEL_EXAM_YEARS = ("2026", "2027")

KIND_LABEL = {
    "textbook": "كتاب وزارة",
    "model_exam": "نموذج امتحان",
    "past_paper": "امتحان سابق",
}

TYPE_ALIASES = {
    "": None,
    "all": None,
    "الكل": None,
    "textbook": "textbook",
    "كتب": "textbook",
    "كتب الوزارة": "textbook",
    "كتاب": "textbook",
    "model_exam": "model_exam",
    "نماذج": "model_exam",
    "نماذج امتحانات": "model_exam",
    "past_paper": "past_paper",
    "امتحانات": "past_paper",
    "امتحانات سابقة": "past_paper",
}

NOT_SET = ("", None, "غير محدد", "غير محدد على صفحة الوزارة")


def log(msg):
    print(msg, flush=True)


def esc(text):
    return (str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def load_items_from_env():
    """بنود جاهزة جاية من لوحة الإدارة «حدّث المكتبة» (ITEMS_JSON).

    لوحة الإدارة بتبعت الملفات اللي اتوافق عليها بالتصنيف بتاعها، فمش بنعيد
    فلترة النماذج هنا: اللي اختاره المسؤول هو اللي بيتنشر.
    """
    raw = json.loads(os.environ["ITEMS_JSON"])
    if not isinstance(raw, list):
        raise SystemExit("ITEMS_JSON لازم يكون قايمة JSON.")
    kind_map = {"guide": "model_exam", "exam": "past_paper", "book": "textbook"}
    items = []
    for it in raw:
        url = (it.get("url") or "").strip()
        if not url:
            continue
        items.append({
            "url": url,
            "subject": it.get("subject") or "",
            "title": it.get("title") or "",
            "year": "",
            "format": "PDF",
            "channel": True,
            "_kind": kind_map.get(it.get("kind") or "", "model_exam"),
            "_grade": it.get("grade_label") or it.get("grade") or "",
            "_grade_id": it.get("grade") or "",
            "_stage": "",
            "_from_panel": True,
        })
    return items


def load_items():
    if (os.environ.get("ITEMS_JSON") or "").strip():
        return load_items_from_env()
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    items = []
    for stage in data.get("stages", []):
        for grade in stage.get("grades", []):
            for kind in ("textbooks", "model_exams", "past_papers"):
                for raw in grade.get(kind) or []:
                    item = dict(raw)
                    item["_kind"] = item.get("kind") or kind.rstrip("s")
                    item["_stage"] = stage.get("name", "")
                    item["_grade"] = grade.get("name", "")
                    item["_grade_id"] = grade.get("id", "")
                    items.append(item)
    return items


def resolve_grade(items, raw):
    """يرجّع مجموعة أسماء الصفوف المطلوبة، أو None لو مفيش فلتر."""
    if raw in ("", "all", "الكل"):
        return None
    wanted = {g["_grade_id"] for g in items if g["_grade_id"] == raw}
    wanted |= {g["_grade"] for g in items if g["_grade"] == raw}
    if not wanted:
        known = sorted({g["_grade"] for g in items})
        raise SystemExit(
            "فلتر الصف مش معروف: %s\nالصفوف المتاحة: %s" % (raw, " / ".join(known))
        )
    return wanted


def resolve_kind(raw):
    if raw not in TYPE_ALIASES:
        raise SystemExit(
            "فلتر النوع مش معروف: %s\nالمتاح: الكل / كتب الوزارة / نماذج امتحانات / امتحانات سابقة" % raw
        )
    return TYPE_ALIASES[raw]


def is_answer_key(item):
    """هل الملف ده نموذج إجابة مش ورقة امتحان؟"""
    url = (item.get("url") or "").lower()
    title = item.get("title") or ""
    if "answer" in url or "_ans_" in url or "-ans-" in url:
        return True
    return any(word in title for word in ("إجابة", "اجابة", "الإجابة"))


def year_suffix(item):
    year = (item.get("year") or "").strip()
    return "" if year in NOT_SET else " %s" % year


def display_title(item):
    if item.get("_from_panel") and (item.get("title") or "").strip():
        return item["title"].strip()
    subject = (item.get("subject") or "").strip()
    if item["_kind"] == "textbook":
        rtype = item.get("resource_type")
        if rtype and rtype != "كتاب الطالب":
            label = "%s — %s" % (subject, rtype)
        else:
            label = subject
        if item.get("system") == "azhar":
            return "أزهر — %s" % label
        return label
    if is_answer_key(item):
        return "إجابة — %s%s" % (subject, year_suffix(item))
    if item["_kind"] == "past_paper":
        return "ورقة امتحان — %s%s" % (subject, year_suffix(item))
    title = (item.get("title") or "").strip()
    if title and title not in NOT_SET:
        return "%s — %s" % (subject, title)
    return subject


def emoji_for(item):
    if item["_kind"] == "textbook":
        return "📘"
    if is_answer_key(item):
        return "✅"
    if item["_kind"] == "past_paper":
        return "📝"
    return "📄"


def kind_label(item):
    if item["_kind"] == "textbook":
        rtype = item.get("resource_type")
        return "كتاب وزارة" if not rtype or rtype == "كتاب الطالب" else rtype
    if is_answer_key(item):
        return "نموذج إجابة — الإجابة بس، مش ورقة الامتحان"
    if item["_kind"] == "past_paper":
        return "ورقة الامتحان — من غير الإجابة"
    return "نموذج امتحان"


def is_excluded(item):
    """ملف ممنوع نشره في القناة؟ النماذج الاسترشادية: الثالث الثانوي بس، و2026/2027 بس."""
    if item["_kind"] != "model_exam":
        return False
    if item["_grade_id"] not in MODEL_EXAM_GRADES:
        return True
    year = (item.get("year") or "").strip()
    return not any(year.startswith(prefix) for prefix in MODEL_EXAM_YEARS)


def catalog_id(item):
    """معرّف ثابت للملف من الفهرس: <كود الصف>-<النوع>-<اسم الملف>."""
    base = os.path.splitext(os.path.basename(urllib.parse.urlparse(item["url"]).path))[0]
    slug = "".join(ch if ch.isalnum() else "-" for ch in base).strip("-").lower()
    slug = "-".join(part for part in slug.split("-") if part)
    return "%s-%s-%s" % (item["_grade_id"], item["_kind"], slug or "file")


def language_of(item):
    """لغة المادة، مستخرجة من اسم المادة في الفهرس."""
    subject = item.get("subject") or ""
    low = subject.lower()
    if "بالفرنسية" in subject or "اللغة الفرنسية" in subject or "franc" in low:
        return "fr"
    if ("بالإنجليزية" in subject or "باللغة الإنجليزية" in subject
            or "اللغة الإنجليزية" in subject or "english" in low):
        return "en"
    return "ar"


def doc_kind(item):
    if is_answer_key(item):
        return "answer_key"
    if item["_kind"] in ("past_paper", "model_exam"):
        return "paper"
    return "book"


def build_map(items, posted):
    """خريطة دائمة: كل ملف اتنشر، بمعرّفه في الفهرس ورسالته في تيليجرام."""
    by_url = {}
    for item in items:
        by_url.setdefault(item["url"], item)
    posts = {}
    for url, info in posted.items():
        item = by_url.get(url)
        entry = {
            "url": url,
            "message_id": info.get("message_id"),
            "message_url": "https://t.me/%s/%s" % (CHAT_ID.lstrip("@"), info.get("message_id")),
            "posted_as": info.get("mode"),
            "posted_at": info.get("posted_at"),
        }
        if info.get("mode") == "link" and info.get("reason"):
            entry["link_reason"] = info.get("reason")
        if item is not None:
            term = (item.get("term") or "").strip()
            year = (item.get("year") or "").strip()
            entry.update({
                "catalog_id": catalog_id(item),
                "grade": item["_grade"],
                "grade_id": item["_grade_id"],
                "stage": item["_stage"],
                "subject": item.get("subject"),
                "language": language_of(item),
                "type": item["_kind"],
                "doc_kind": doc_kind(item),
                "is_answer_key": is_answer_key(item),
                "title": display_title(item),
                "term": None if term in NOT_SET else term,
                "year": None if year in NOT_SET else year,
            })
        posts[url] = entry
    return {
        "chat": CHAT_ID,
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "count": len(posts),
        "catalog_id_rule": "<grade_id>-<type>-<file name slug>",
        "posts": posts,
    }


def body_lines(item):
    title = display_title(item)
    subject = (item.get("subject") or "").strip()
    lines = ["🏫 %s" % esc(item["_grade"])]
    if subject and subject not in title:
        lines.append("📚 المادة: %s" % esc(subject))
    lines.append("🗂 النوع: %s" % esc(kind_label(item)))
    term = (item.get("term") or "").strip()
    if term and term not in NOT_SET:
        lines.append("📅 %s" % esc(term))
    year = (item.get("year") or "").strip()
    if year and year not in NOT_SET and year not in title:
        lines.append("🗓 سنة الامتحان: %s" % esc(year))
    lines.append("🏛 %s" % esc(item.get("authority") or "وزارة التربية والتعليم"))
    return title, lines


def build_caption(item):
    title, lines = body_lines(item)
    caption = "%s <b>%s</b>\n%s" % (emoji_for(item), esc(title), "\n".join(lines))
    return caption[:MAX_CAPTION]


def build_link_text(item, reason):
    title, lines = body_lines(item)
    if reason == "html":
        note = "🌐 المحتوى تفاعلي على موقع الوزارة، فده رابطه:"
    elif reason == "download_failed":
        note = "⚠️ مقدرناش ننزّل الملف من موقع الوزارة، فده رابطه المباشر:"
    else:
        note = "📦 الملف أكبر من 45 ميجابايت (حد تيليجرام للرفع)، فده رابطه:"
    text = "%s <b>%s</b>\n%s\n\n%s\n%s" % (emoji_for(item), esc(title), "\n".join(lines), note, esc(item["url"]))
    return text[:MAX_TEXT]


def download(url, dest):
    """ينزّل الملف ويرجّع (الحجم، نوع المحتوى) أو (None، سبب) لو كبر أو فشل."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; jadwaly-telegram-bot/1.0; +https://github.com/zerosimo228-ops/jadwaly)",
            "Accept": "*/*",
        },
    )
    size = 0
    with urllib.request.urlopen(req, timeout=180) as resp:
        ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        with open(dest, "wb") as fh:
            while True:
                chunk = resp.read(262144)
                if not chunk:
                    break
                size += len(chunk)
                if size > MAX_UPLOAD:
                    return None, "too_big"
                fh.write(chunk)
    return size, ctype


def multipart_body(fields, file_field, file_path, filename, mime):
    boundary = "----jadwaly%d" % int(time.time() * 1000)
    chunks = []
    for key, value in fields.items():
        chunks.append(
            ("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (boundary, key, value)).encode("utf-8")
        )
    chunks.append(
        (
            "--%s\r\nContent-Disposition: form-data; name=\"%s\"; filename=\"%s\"\r\n"
            "Content-Type: %s\r\n\r\n" % (boundary, file_field, filename, mime)
        ).encode("utf-8")
    )
    with open(file_path, "rb") as fh:
        chunks.append(fh.read())
    chunks.append(("\r\n--%s--\r\n" % boundary).encode("utf-8"))
    return b"".join(chunks), "multipart/form-data; boundary=%s" % boundary


def api(method, fields, file_spec=None, retried=False, attempt=1):
    """ينادي Bot API. يرجّع (ok, result_or_error). مفيش إعادة محاولة عمياء."""
    url = "https://api.telegram.org/bot%s/%s" % (TOKEN, method)
    if file_spec:
        body, ctype = multipart_body(fields, *file_spec)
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
            payload = {"ok": False, "error_code": exc.code, "description": raw[:500]}
    except Exception as exc:  # خطأ شبكة: الاتصال اتقطع قبل ما تيليجرام يرد
        if attempt < 3:
            wait = 3 * attempt
            log("   الاتصال اتقطع (%s)، إعادة محاولة %d من 2 بعد %d ثانية." % (exc, attempt, wait))
            time.sleep(wait)
            return api(method, fields, file_spec, retried, attempt + 1)
        return False, {"error_code": None, "description": "%s: %s" % (type(exc).__name__, exc)}
    if payload.get("ok"):
        return True, payload.get("result")
    err = {
        "error_code": payload.get("error_code"),
        "description": payload.get("description"),
        "parameters": payload.get("parameters"),
    }
    if err["error_code"] == 429 and not retried:
        wait = int((err.get("parameters") or {}).get("retry_after") or 30)
        log("تيليجرام طلب الانتظار %d ثانية (429)، هستنى وأحاول مرة واحدة بس." % wait)
        time.sleep(wait + 1)
        return api(method, fields, file_spec, retried=True, attempt=attempt)
    return False, err


def record_of(data):
    data.setdefault("chat", CHAT_ID)
    data.setdefault("posted", {})
    return data


def main():
    if not DRY_RUN and not TOKEN:
        raise SystemExit(
            "مفيش توكن البوت. لازم السر TELEGRAM_BOT_TOKEN يكون مضاف في إعدادات المستودع "
            "(Settings > Secrets and variables > Actions)."
        )
    if not DATA_FILE.exists():
        raise SystemExit("ملف البيانات مش موجود: %s" % DATA_FILE)

    try:
        count = int(COUNT_RAW)
    except ValueError:
        raise SystemExit("عدد الملفات لازم يكون رقم صحيح، جالك: %r" % COUNT_RAW)
    if count < 1:
        raise SystemExit("عدد الملفات لازم يكون 1 على الأقل.")
    if count > 50:
        raise SystemExit("الحد الأقصى 50 ملف في التشغيلة الواحدة، عشان ما نزحمش القناة.")

    items = load_items()
    grade_filter = resolve_grade(items, GRADE_RAW)
    kind_filter = resolve_kind(TYPE_RAW)

    record = record_of(json.loads(RECORD_FILE.read_text(encoding="utf-8")) if RECORD_FILE.exists() else {})
    posted = record["posted"]

    model_urls = {it["url"] for it in items if is_excluded(it) and not it.get("_from_panel")}
    dropped = [url for url in posted if url in model_urls]
    for url in dropped:
        posted.pop(url, None)
    if dropped:
        record["posted"] = posted
        log("اتشال %d نموذج استرشادي من السجل (النماذج للثالث الثانوي بس)." % len(dropped))

    queue = []
    seen = set()
    for item in items:
        if item.get("channel") is False:
            continue
        if is_excluded(item) and not item.get("_from_panel"):
            continue
        if grade_filter is not None and item["_grade"] not in grade_filter and item["_grade_id"] not in grade_filter:
            continue
        if kind_filter is not None and item["_kind"] != kind_filter:
            continue
        url = item["url"]
        if url in posted or url in seen:
            continue
        seen.add(url)
        queue.append(item)

    log("مطابقة للفلتر ولسه ما اتنشرتش: %d ملف. هننشر %d في التشغيلة دي.%s"
        % (len(queue), min(count, len(queue)), " (تجربة بدون نشر)" if DRY_RUN else ""))
    if not queue:
        log("مفيش ملفات جديدة مطابقة. كل حاجة اتنشرت خلاص.")
        summary([])
        return 0

    summary_rows = []
    failures = []
    done = 0
    workdir = pathlib.Path(os.environ.get("RUNNER_TEMP") or "/tmp") / "telegram-downloads"
    workdir.mkdir(parents=True, exist_ok=True)

    for item in queue:
        if done >= count:
            break
        url = item["url"]
        title = display_title(item)
        fmt = (item.get("format") or "").upper()
        known = ((item.get("verified") or {}).get("bytes") or 0)
        mode = "document"
        reason = None
        if fmt == "HTML":
            mode, reason = "link", "html"
        elif known and known > MAX_UPLOAD:
            mode, reason = "link", "size"

        log("— %s | %s | %s" % (item["_grade"], title, url))

        if mode == "document":
            ext = os.path.splitext(urllib.parse.urlparse(url).path)[1] or ".pdf"
            safe = "".join(c if c.isalnum() or c in "._-" else "_" for c in urllib.parse.unquote(
                os.path.basename(urllib.parse.urlparse(url).path))) or ("file" + ext)
            dest = workdir / safe
            size, info = None, None
            try:
                size, info = download(url, dest)
            except Exception as exc:
                detail = "%s: %s" % (type(exc).__name__, exc)
                log("   فشل التنزيل (%s)، هنبعت الرابط بدل الملف." % detail)
                mode, reason = "link", "download_failed"
                if dest.exists():
                    dest.unlink()
            if mode == "document":
                if size is None:
                    mode, reason = "link", "size"
                    if dest.exists():
                        dest.unlink()
                    log("   الملف أكبر من 45 ميجا، هنبعت الرابط بدل الملف.")
                elif info == "text/html":
                    mode, reason = "link", "html"
                    if dest.exists():
                        dest.unlink()
                    log("   الرابط رجّع صفحة HTML مش ملف، هنبعت الرابط.")
                else:
                    log("   اتنزّل: %.1f ميجا" % (size / 1048576.0))

        if mode == "link":
            text = build_link_text(item, reason)
            if DRY_RUN:
                log("   [تجربة] كان هيتنشر كرسالة بالرابط:\n%s" % text)
                done += 1
                continue
            ok, result = api("sendMessage", {
                "chat_id": CHAT_ID,
                "text": text,
                "parse_mode": "HTML",
                "disable_web_page_preview": "false",
            })
            if not ok:
                failures.append((title, url, "تيليجرام رفض sendMessage: %s %s" % (result.get("error_code"), result.get("description"))))
                log("   تيليجرام رفض: %s %s" % (result.get("error_code"), result.get("description")))
                continue
            msg_id = result.get("message_id")
            link = "https://t.me/%s/%s" % (CHAT_ID.lstrip("@"), msg_id)
            posted[url] = {
                "message_id": msg_id,
                "mode": "link",
                "reason": reason,
                "title": title,
                "grade": item["_grade"],
                "posted_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            log("   اتنشر كرسالة بالرابط: %s" % link)
            summary_rows.append((item["_grade"], title, "رابط", link))
            done += 1
        else:
            caption = build_caption(item)
            if DRY_RUN:
                log("   [تجربة] كان هيتنشر كمستند بهذا الوصف:\n%s" % caption)
                if dest.exists():
                    dest.unlink()
                done += 1
                continue
            mime = "application/pdf" if dest.suffix.lower() == ".pdf" else "application/octet-stream"
            ok, result = api(
                "sendDocument",
                {"chat_id": CHAT_ID, "caption": caption, "parse_mode": "HTML"},
                file_spec=("document", str(dest), dest.name, mime),
            )
            if dest.exists():
                dest.unlink()
            if not ok:
                failures.append((title, url, "تيليجرام رفض sendDocument: %s %s" % (result.get("error_code"), result.get("description"))))
                log("   تيليجرام رفض: %s %s" % (result.get("error_code"), result.get("description")))
                continue
            msg_id = result.get("message_id")
            doc = (result.get("document") or {})
            link = "https://t.me/%s/%s" % (CHAT_ID.lstrip("@"), msg_id)
            posted[url] = {
                "message_id": msg_id,
                "mode": "document",
                "file_name": doc.get("file_name"),
                "file_size": doc.get("file_size"),
                "title": title,
                "grade": item["_grade"],
                "posted_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            log("   اتنشر كمستند: %s" % link)
            summary_rows.append((item["_grade"], title, "مستند", link))
            done += 1

    if not DRY_RUN:
        record["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        record["chat"] = CHAT_ID
        RECORD_FILE.parent.mkdir(parents=True, exist_ok=True)
        RECORD_FILE.write_text(
            json.dumps(record, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8"
        )
        post_map = build_map(load_items(), posted)
        MAP_FILE.write_text(
            json.dumps(post_map, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8"
        )
        log("اتسجل %d ملف في %s (الإجمالي المنشور: %d)." % (len(summary_rows), RECORD_FILE, len(posted)))
        log("خريطة الملفات: %s (%d ملف)." % (MAP_FILE, post_map["count"]))

    summary(summary_rows, failures)
    if failures:
        log("\nفشل %d ملف:" % len(failures))
        for title, url, err in failures:
            log(" - %s | %s | %s" % (title, url, err))
        return 1
    return 0


def summary(rows, failures=None):
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if not path:
        return
    lines = ["## نشر ملفات الوزارة في تيليجرام", ""]
    if DRY_RUN:
        lines.append("تشغيلة تجربة: مفيش أي حاجة اتنشرت في القناة.")
        lines.append("")
    if rows:
        totals = {}
        for grade, title, mode, link in rows:
            row = totals.setdefault(grade, {"مستند": 0, "رابط": 0})
            row[mode] = row.get(mode, 0) + 1
        lines.append("### الحصيلة في التشغيلة دي")
        lines.append("")
        lines.append("| الصف | الإجمالي | مستندات | روابط |")
        lines.append("| --- | --- | --- | --- |")
        for grade, row in totals.items():
            lines.append("| %s | %d | %d | %d |" % (grade, row.get("مستند", 0) + row.get("رابط", 0),
                                                     row.get("مستند", 0), row.get("رابط", 0)))
        lines.append("")
        lines.append("| الصف | الملف | الشكل | الرسالة |")
        lines.append("| --- | --- | --- | --- |")
        for grade, title, mode, link in rows:
            lines.append("| %s | %s | %s | [%s](%s) |" % (grade, title, mode, link, link))
    elif not DRY_RUN:
        lines.append("مفيش ملفات جديدة اتنشرت في التشغيلة دي.")
    if failures:
        lines.append("")
        lines.append("### ملفات فشلت")
        for title, url, err in failures:
            lines.append("- %s — %s" % (title, err))
    try:
        with open(path, "a", encoding="utf-8") as fh:
            fh.write("\n".join(lines) + "\n")
    except OSError:
        pass


if __name__ == "__main__":
    sys.exit(main())
