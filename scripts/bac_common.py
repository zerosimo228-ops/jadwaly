#!/usr/bin/env python3
"""Shared config and helpers for the Baccalaureate channel poster."""
import hashlib, json, os, pathlib, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RECORD = DATA / "telegram-posted.json"
MAP = DATA / "telegram-posts.json"
CATALOGUE = os.environ.get("BAC_CATALOGUE", "/tmp/baccalaureate-2027.json")
TOKEN = (os.environ.get("TELEGRAM_BOT_TOKEN") or "").strip()
CHAT = os.environ.get("TELEGRAM_CHAT_ID", "@jadwalyplus")
GRADE = os.environ.get("BAC_GRADE", "sec1")      # sec1 = weekly assessments, sec2 = books
MODE = os.environ.get("BAC_MODE", "bundle")      # bundle = merge per subject, files = one post per file
COUNT = int(os.environ.get("COUNT") or 5)
DRY = (os.environ.get("DRY_RUN") or "").lower() in ("1", "true", "yes")
MAX_UPLOAD = 45 * 1024 * 1024
MAX_CAPTION = 1024
TRACKS = {"med": "الطب وعلوم الحياة", "eng": "الهندسة وعلوم الحاسوب",
          "biz": "الأعمال", "arts": "الآداب والفنون"}
GRADE_LABEL = {"sec1": "أولى ثانوي بكالوريا", "sec2": "تانية ثانوي بكالوريا"}


def log(msg):
    print(msg, flush=True)


def esc(t):
    return str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def bundle_key(grade, track, subject):
    slug = hashlib.sha1(("%s|%s|%s" % (grade, track, subject)).encode("utf-8")).hexdigest()[:10]
    return "bundle://bac/%s/%s/%s" % (grade, track or "core", slug)


def file_key(grade, track, subject, part, lang, url):
    slug = hashlib.sha1(("%s|%s|%s|%s" % (subject, part, lang, url)).encode("utf-8")).hexdigest()[:10]
    return "file://bac/%s/%s/%s" % (grade, track or "core", slug)


def download(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent": "jadwaly-bot/1.0"})
    with urllib.request.urlopen(req, timeout=300) as resp, open(dest, "wb") as fh:
        while True:
            chunk = resp.read(262144)
            if not chunk:
                break
            fh.write(chunk)
    return os.path.getsize(dest)


def merge(paths, out):
    from pypdf import PdfWriter
    w = PdfWriter()
    for p in paths:
        w.append(str(p))
    with open(out, "wb") as fh:
        w.write(fh)
    w.close()
    return os.path.getsize(out)


def tg(method, fields, files=None):
    if files:
        boundary = "----jadwaly" + str(int(time.time()))
        body = b""
        for k, v in fields.items():
            body += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (boundary, k, v)).encode()
        for k, (fname, path, ctype) in files.items():
            body += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"; filename=\"%s\"\r\nContent-Type: %s\r\n\r\n"
                     % (boundary, k, fname, ctype)).encode()
            with open(path, "rb") as fh:
                body += fh.read() + b"\r\n"
        body += ("--%s--\r\n" % boundary).encode()
        req = urllib.request.Request("https://api.telegram.org/bot%s/%s" % (TOKEN, method), data=body,
                                     headers={"Content-Type": "multipart/form-data; boundary=%s" % boundary})
    else:
        data = urllib.parse.urlencode(fields).encode()
        req = urllib.request.Request("https://api.telegram.org/bot%s/%s" % (TOKEN, method), data=data)
    try:
        with urllib.request.urlopen(req, timeout=900) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as exc:
        return json.loads(exc.read().decode())


def caption(grade, track, subject, part, lang, n_files, is_link=False):
    lines = ["🏫 %s" % GRADE_LABEL[grade]]
    if track:
        lines.append("🧭 المسار: %s" % TRACKS.get(track, track))
    lines.append("📚 المادة: %s" % subject)
    if part:
        lines.append("📗 الجزء: %s" % part)
    if lang and lang != "ar":
        lines.append("🌐 اللغة: %s" % lang)
    if n_files > 1:
        lines.append("🗂 النوع: باكدج %d ملف في ملف واحد" % n_files)
    elif is_link:
        lines.append("🗂 النوع: لينك تحميل (الملف أكبر من حد تيليجرام)")
    else:
        lines.append("🗂 النوع: كتاب وزارة — PDF")
    lines.append("📅 العام الدراسي 2026/2027")
    lines.append("🏛 وزارة التربية والتعليم — البكالوريا المصرية")
    head = "%s" % GRADE_LABEL[grade]
    if track:
        head += " — %s" % TRACKS.get(track, track)
    head += " — %s" % subject
    if part:
        head += " — %s" % part
    if lang and lang != "ar":
        head += " (%s)" % lang
    return ("📘 <b>%s</b>\n%s" % (esc(head), "\n".join(esc(l) for l in lines)))[:MAX_CAPTION]


def save(record, posted):
    RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
    if not MAP.exists():
        return
    m = json.loads(MAP.read_text(encoding="utf-8"))
    posts = m.setdefault("posts", {})
    for key, info in posted.items():
        if not info.get("message_id"):
            continue
        posts[key] = {"catalog_id": key, "grade": GRADE_LABEL.get(info["grade"], info["grade"]),
                      "grade_id": info["grade"], "subject": info.get("subject", ""),
                      "track": info.get("track", ""), "doc_kind": "bundle" if key.startswith("bundle://") else "book",
                      "posted_as": info.get("posted_as", "document"), "is_answer_key": False, "language": "ar",
                      "message_id": info["message_id"], "title": info.get("subject", ""),
                      "term": "العام الدراسي 2026/2027",
                      "message_url": "https://t.me/%s/%s" % (CHAT.lstrip("@"), info["message_id"])}
    m["count"] = len(posts)
    m["generated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    MAP.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")
