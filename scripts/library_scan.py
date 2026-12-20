#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص «حدّث المكتبة»: بيدوّر على أي جديد من الوزارة ومن قنوات المدرسين،
ويقارنه باللي موجود فعلًا في المكتبة (Supabase: library_files) وبفهرس الوزارة
(data/egypt-study-resources.json) وبسجل تيليجرام (data/telegram-posted.json)،
وبيكتب الجديد بس في data/library-candidates.json.

مهم: موقع الوزارة (moe.gov.eg و studentbooks.moe.gov.eg و ellibrary.moe.gov.eg)
بيرفض أي طلب جاي من سيرفر أو من برّه مصر (403 من Azure Application Gateway).
عشان كده الفحص بياخد ملفات «لقطة» (capture) عملها المتصفح:

    python3 scripts/library_scan.py --captures /path/to/captures --teacher

كل ملف لقطة اسمه حر، وجواه واحد من الشكلين:

  1) نتيجة books.json:
     {"src": "<صفحة المصدر>", "items": [{"grade","subject","term","type","link","stage"}, ...]}
  2) نتيجة جدول HTML (صفحات النماذج القديمة):
     {"url": "<صفحة المصدر>", "rows": [{"c": ["المادة","الصف","السنة"], "a": ["/media/.../x.pdf"]}, ...]}

طريقة عمل اللقطة من المتصفح (نفس الاستعلام لكل صفحة):

  const rows=[...document.querySelectorAll("tr")].map(tr=>{const tds=[...tr.querySelectorAll("td,th")]
    .map(td=>td.innerText.trim().replace(/\\s+/g," "));const a=[...tr.querySelectorAll("a[href]")]
    .map(x=>x.getAttribute("href")).filter(h=>h&&/\\.pdf|\\.zip|\\.docx?/i.test(h));
    return (tds.length&&a.length)?{c:tds,a:a}:null}).filter(Boolean);
  return {url:location.href, rows:rows};

  ولصفحات books.json:
  const r=await fetch("./books.json",{cache:"no-store"});const j=await r.json();
  return {src:location.href, items:Array.isArray(j)?j:(j.books||j.items||j.data||[])};

قنوات المدرسين بتتقرا مباشرة من t.me/s/<channel> (مش محجوبة)، فبتشتغل من أي مكان.
"""

import argparse
import datetime
import hashlib
import json
import os
import pathlib
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CATALOG = DATA / "egypt-study-resources.json"
POSTED = DATA / "telegram-posted.json"
TEACHERS = DATA / "teacher-channels.json"
TEACHER_FILES = DATA / "teacher-free-files.json"
OUT_DEFAULT = DATA / "library-candidates.json"

SB = "https://yepvyqctkdgwovjsiely.supabase.co"
SB_KEY = "sb_publishable_pzpqGxg4IvftFdb4YvQwDw_8nwqftE4"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0 Safari/537.36")

# --------------------------------------------------------------------------
# مصادر الوزارة: كل مصدر ليه صفحة، وللصفحات اللي بتقرا books.json ليه رابط JSON
# --------------------------------------------------------------------------
SOURCES = [
    {
        "id": "books-kg",
        "name": "كتب الوزارة — رياض الأطفال",
        "page": "https://studentbooks.moe.gov.eg/Books/Books-Kindergarten/",
        "data": "https://studentbooks.moe.gov.eg/Books/Books-Kindergarten/books.json",
        "kind": "book",
    },
    {
        "id": "books-primary",
        "name": "كتب الوزارة — الابتدائي",
        "page": "https://studentbooks.moe.gov.eg/Books/Books-Primary/",
        "data": "https://studentbooks.moe.gov.eg/Books/Books-Primary/books.json",
        "kind": "book",
    },
    {
        "id": "books-prep",
        "name": "كتب الوزارة — الإعدادي",
        "page": "https://studentbooks.moe.gov.eg/Books/Books-Preparatory/",
        "data": "https://studentbooks.moe.gov.eg/Books/Books-Preparatory/books.json",
        "kind": "book",
    },
    {
        "id": "books-sec",
        "name": "كتب الوزارة — الثانوي العام",
        "page": "https://studentbooks.moe.gov.eg/Books/Books-sec/",
        "data": "https://studentbooks.moe.gov.eg/Books/Books-sec/books.json",
        "kind": "book",
    },
    {
        "id": "assessments",
        "name": "الأداءات والتقييمات 2026/2027",
        "page": "https://ellibrary.moe.gov.eg/Performance_Assessments/",
        "data": "https://ellibrary.moe.gov.eg/Performance_Assessments/books.json",
        "kind": "assessment",
    },
    {
        "id": "model-schedule",
        "name": "جدول بث النماذج الاسترشادية",
        "page": "https://ellibrary.moe.gov.eg/ModelExamSchedule/",
        "data": "https://ellibrary.moe.gov.eg/ModelExamSchedule/books.json",
        "kind": "guide",
    },
    {
        "id": "moe-model-prim",
        "name": "نماذج استرشادية — الابتدائي (أرشيف الوزارة)",
        "page": "https://moe.gov.eg/ar/unit_merger/model-exam-prim/",
        "kind": "guide",
        "stage": "primary",
        "grade_cell": 1,
        "year_cell": 2,
    },
    {
        "id": "moe-model-prep",
        "name": "نماذج استرشادية — الإعدادي (أرشيف الوزارة)",
        "page": "https://moe.gov.eg/ar/unit_merger/model-exams-prep/",
        "kind": "guide",
        "stage": "prep",
        "stage": "primary",
        "grade_cell": 1,
        "year_cell": 2,
    },
    {
        "id": "moe-model-sec1",
        "name": "نماذج استرشادية — الأول الثانوي (أرشيف الوزارة)",
        "page": "https://moe.gov.eg/ar/unit_merger/models-exams-1sec/",
        "kind": "guide",
        "stage": "sec",
        "grade_cell": None,
        "year_cell": 1,
        "grade_fixed": "sec1",
    },
    {
        "id": "moe-exam-sec3",
        "name": "امتحانات الثانوية — أرشيف الوزارة",
        "page": "https://moe.gov.eg/ar/unit_merger/models-exam-3sec/",
        "kind": "exam",
        "stage": "sec",
        "grade_cell": None,
        "year_cell": 1,
        "grade_fixed": "sec3",
    },
]

ORDINALS = [
    ("الاول", 1), ("اول", 1),
    ("الثاني", 2), ("ثان", 2),
    ("الثالث", 3), ("ثالث", 3),
    ("الرابع", 4), ("رابع", 4),
    ("الخامس", 5), ("خامس", 5),
    ("السادس", 6), ("سادس", 6),
]


def stage_of(text):
    n = norm_ar(text)
    if "ابتدا" in n:
        return "primary"
    if "اعداد" in n:
        return "prep"
    if "ثانو" in n:
        return "sec"
    if "رياض الاطفال" in n or "مستوي" in n:
        return "kg"
    return None


def ordinal_of(text):
    n = norm_ar(text)
    for word, num in ORDINALS:
        if word in n:
            return num
    return None


GRADE_LABEL = {
    "kg1": "رياض أطفال — مستوى أول", "kg2": "رياض أطفال — مستوى ثاني",
    "primary1": "الأول الابتدائي", "primary2": "الثاني الابتدائي",
    "primary3": "الثالث الابتدائي", "primary4": "الرابع الابتدائي",
    "primary5": "الخامس الابتدائي", "primary6": "السادس الابتدائي",
    "prep1": "الأول الإعدادي", "prep2": "الثاني الإعدادي",
    "prep3": "الثالث الإعدادي", "prep_all": "إعدادي (بدون صف)",
    "sec1": "الأول الثانوي", "sec2": "الثاني الثانوي", "sec3": "الثالث الثانوي",
}


def norm_ar(text):
    """تطبيع عربي بسيط: من غير تشكيل ولا تطويل، وألف/ياء/تاء مربوطة موحّدة."""
    s = str(text or "")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.replace("ـ", "")
    s = re.sub("[إأآٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def grade_code(text, stage_hint=None):
    """كود الصف من نص عربي: (مرحلة + ترتيب) ولو النص مش مذكور فيه المرحلة
    بنستخدم مرحلة الصفحة اللي جانا منها الصف."""
    n = norm_ar(text)
    if not n:
        return None
    stage = stage_of(n) or stage_hint
    num = ordinal_of(n)
    if stage == "kg":
        if num == 2:
            return "kg2"
        return "kg1" if num == 1 or "رياض" in n else None
    if "مراحل" in n and stage == "prep":
        return "prep_all"
    if stage and num:
        top = {"primary": 6, "prep": 3, "sec": 3}.get(stage, 3)
        if 1 <= num <= top:
            return "%s%d" % (stage, num)
    if stage == "prep" and "اعداد" in n and not num:
        return "prep_all"
    return None


def norm_url(url):
    if not url:
        return ""
    u = str(url).strip()
    if u.startswith("/"):
        u = "https://moe.gov.eg" + u
    p = urllib.parse.urlsplit(u)
    host = p.netloc.lower().replace("www.", "")
    path = urllib.parse.unquote(p.path)
    path = re.sub(r"/+", "/", path)
    return "%s%s" % (host, path.rstrip("/"))


def slug(text):
    s = urllib.parse.unquote(str(text or ""))
    s = os.path.splitext(os.path.basename(s))[0]
    s = re.sub(r"[^0-9A-Za-z\u0621-\u064A]+", "-", s).strip("-").lower()
    return s


def item_id(url):
    return hashlib.sha1(norm_url(url).encode("utf-8")).hexdigest()[:12]


def term_code(text):
    n = norm_ar(text)
    if "الثاني" in n or "ثانى" in n:
        return "second"
    if "الاول" in n or "اول" in n:
        return "first"
    return None


KIND_BY_TYPE = [
    ("مواصفات", "spec"),
    ("الاداءات", "assessment"),
    ("التقييمات", "assessment"),
    ("جدول", "guide"),
    ("كتاب", "book"),
]


def kind_for_type(type_text, fallback):
    n = norm_ar(type_text)
    for word, kind in KIND_BY_TYPE:
        if word in n:
            return kind
    return fallback


def http_get(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read()


# --------------------------------------------------------------------------
# اللي موجود بالفعل
# --------------------------------------------------------------------------
def load_catalog_urls():
    """كل روابط فهرس الوزارة (كتب/نماذج/امتحانات)."""
    urls = set()
    if not CATALOG.exists():
        return urls
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    for stage in data.get("stages", []):
        for grade in stage.get("grades", []):
            for key in ("textbooks", "model_exams", "past_papers"):
                for item in grade.get(key) or []:
                    if item.get("url"):
                        urls.add(norm_url(item["url"]))
    return urls


def load_library():
    """صفوف المكتبة من Supabase (قراءة بس بالمفتاح العام)."""
    rows, start = [], 0
    page = 1000
    while True:
        url = ("%s/rest/v1/library_files?select=id,title,grade,subject,kind,source,"
               "storage_path,external_url&limit=%d&offset=%d" % (SB, page, start))
        req = urllib.request.Request(url, headers={
            "apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY,
            "Prefer": "count=exact",
        })
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                chunk = json.loads(resp.read().decode("utf-8"))
                total = None
                cr = resp.headers.get("Content-Range") or ""
                m = re.search(r"/(\d+)$", cr)
                if m:
                    total = int(m.group(1))
        except Exception as exc:  # noqa: BLE001
            raise SystemExit("مش قادر أقرا المكتبة من Supabase: %s" % exc)
        if not isinstance(chunk, list):
            break
        rows.extend(chunk)
        if len(chunk) < page or (total is not None and len(rows) >= total):
            break
        start += page
    return rows


def load_posted():
    if not POSTED.exists():
        return set()
    data = json.loads(POSTED.read_text(encoding="utf-8"))
    return {norm_url(u) for u in (data.get("posted") or {}).keys()}


def load_previous(path):
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return {}
    return {it.get("url"): it for it in data.get("items", []) if it.get("url")}


class Known:
    """كل اللي المكتبة عارفاه، عشان الجديد بس هو اللي يطلع في القايمة."""

    def __init__(self, library_rows, catalog_urls, posted_urls):
        self.urls = set(catalog_urls) | set(posted_urls)
        self.slugs = set()
        for row in library_rows:
            if row.get("external_url"):
                self.urls.add(norm_url(row["external_url"]))
                self.slugs.add(slug(row["external_url"]))
            if row.get("storage_path"):
                self.slugs.add(slug(row["storage_path"]))

    def has(self, url):
        nu = norm_url(url)
        if nu in self.urls:
            return True
        return slug(url) in self.slugs


# --------------------------------------------------------------------------
# المصادر
# --------------------------------------------------------------------------
def source_for_url(url):
    """أطول مصدر بيطابق رابط اللقطة."""
    best = None
    for src in SOURCES:
        page = src["page"].rstrip("/")
        if url.rstrip("/").startswith(page):
            if best is None or len(page) > len(best["page"]):
                best = src
    return best


PATH_GRADE = [
    (r"/KG(\d)/", "kg%s"),
    (r"/Primary(\d)/", "primary%s"),
    (r"/Prepratory(\d)/", "prep%s"),
    (r"/Secondry(\d)/", "sec%s"),
    (r"[_-]kg(\d)[_.]", "kg%s"),
    (r"[_-](\d)prim[_.]", "primary%s"),
    (r"[_-](\d)prep[_.]", "prep%s"),
    (r"[_-](\d)sec[_.]", "sec%s"),
]


def grade_from_path(url):
    u = str(url or "")
    for pattern, fmt in PATH_GRADE:
        m = re.search(pattern, u, re.I)
        if m:
            return fmt % m.group(1)
    return None


def assessment_week(item):
    text = "%s %s" % (item.get("link") or "", item.get("type") or "")
    m = re.search(r"[_-]W(\d{1,2})[_.]", text) or re.search(r"\((\d{1,2})\)", text)
    if m:
        try:
            return int(m.group(1))
        except ValueError:
            return None
    return None


def clean_exam_subject(raw):
    """أسماء أوراق الأرشيف جاية «المادة_نوع الإعاقة»؛ بنفصلهم ونوضّح النوع في ملاحظة."""
    text = str(raw or "").strip()
    parts = re.split(r"[_\-]+", text)
    subject = parts[0].strip()
    rest = " ".join(p for p in parts[1:] if p.strip()).strip()
    note = ""
    if rest:
        note = "نسخة طلاب ذوي الإعاقة — %s" % rest
    if norm_ar(text).startswith("اجابه") or "اجابه" in norm_ar(subject):
        note = (note + " · " if note else "") + "نموذج إجابة"
    return subject or text, note


def candidate_from_books_item(item, src):
    kind = kind_for_type(item.get("type"), src["kind"])
    if kind == "spec":
        return None
    link = item.get("link")
    grade = (grade_code(item.get("grade"), src.get("stage"))
             or grade_from_path(link)
             or grade_code(item.get("stage")))
    subject = str(item.get("subject") or "").strip()
    type_text = str(item.get("type") or "").strip()
    out = {
        "title": "",
        "kind": kind,
        "grade": grade,
        "subject": subject,
        "term": term_code(item.get("term")),
        "year": None,
        "url": link,
        "source": src["name"],
        "source_page": src["page"],
        "source_kind": "ministry",
        "note": "",
    }
    if kind == "book":
        title = subject
        if type_text and norm_ar(type_text) not in norm_ar(subject):
            title = "%s — %s" % (subject, type_text)
        out["title"] = title
    elif kind == "assessment":
        week = assessment_week(item)
        out["assess_no"] = week
        out["cycle"] = "weekly"
        head = "تقييم أسبوعي"
        if week:
            head += " — الأسبوع %d" % week
        out["title"] = "%s — %s" % (head, subject)
        out["note"] = "تقييم من الوزارة (كتاب الأداءات والتقييمات)"
    else:
        title = subject
        if type_text:
            title = "%s — %s" % (type_text, subject)
        out["title"] = title
        if "جدول" in norm_ar(type_text):
            out["note"] = "جدول بث حصص النماذج الاسترشادية — مش ورقة نموذج"
    return out


def candidate_from_row(row, src):
    cells = [str(c).strip() for c in (row.get("c") or [])]
    links = [a for a in (row.get("a") or []) if a]
    if not links or not cells:
        return None
    url = links[0]
    raw_subject = cells[0]
    grade = None
    year = None
    if src.get("grade_fixed"):
        grade = src["grade_fixed"]
    elif src.get("grade_cell") is not None and len(cells) > src["grade_cell"]:
        grade = grade_code(cells[src["grade_cell"]], src.get("stage"))
    if src.get("year_cell") is not None and len(cells) > src["year_cell"]:
        m = re.search(r"(19|20)\d{2}", cells[src["year_cell"]])
        if m:
            year = int(m.group(0))
    note = ""
    subject = raw_subject
    if src["kind"] == "exam":
        subject, note = clean_exam_subject(raw_subject)
        if not grade:
            grade = grade_from_path(url)
    if not grade:
        grade = grade_code(raw_subject, src.get("stage")) or grade_code(" ".join(cells), src.get("stage"))
    subject = re.sub(r"(?i)\b(اولى|ثانيه|ثالثه|اول|ثاني|ثالث)\s*(ثانوى|اعدادى|ابتدائى)\b", "", subject).strip(" -—")
    title = subject or os.path.basename(url)
    if src["kind"] == "exam":
        title = "امتحان %s" % title
        if year:
            title += " %d" % year
    elif src["kind"] == "guide":
        title = "نموذج استرشادي — %s" % title
    return {
        "title": title.strip(),
        "kind": src["kind"],
        "grade": grade,
        "subject": subject,
        "term": None,
        "year": year,
        "url": url,
        "source": src["name"],
        "source_page": src["page"],
        "source_kind": "ministry",
        "note": note,
    }


def read_captures(directory):
    """بيرجّع (items, status) من ملفات اللقطة."""
    items, status = [], {}
    for path in sorted(pathlib.Path(directory).glob("*.json")):
        try:
            cap = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            status[path.name] = {"status": "bad-json", "error": str(exc)[:120]}
            continue
        page_url = cap.get("src") or cap.get("url") or ""
        src = source_for_url(page_url)
        if src is None:
            status[path.name] = {"status": "unknown-source", "url": page_url}
            continue
        found = 0
        if isinstance(cap.get("items"), list):
            for raw in cap["items"]:
                cand = candidate_from_books_item(raw, src)
                if cand and cand.get("url"):
                    items.append(cand)
                    found += 1
        elif isinstance(cap.get("rows"), list):
            for row in cap["rows"]:
                cand = candidate_from_row(row, src)
                if cand and cand.get("url"):
                    items.append(cand)
                    found += 1
        status[src["id"]] = {
            "id": src["id"], "name": src["name"], "url": src["page"],
            "status": "ok", "found": found,
        }
    return items, status


def fetch_source_direct(src):
    """محاولة قراءة المصدر من غير متصفح — غالبًا هترجع 403 من الوزارة."""
    try:
        if src.get("data"):
            code, body = http_get(src["data"])
            if code != 200:
                return None, "HTTP %s" % code
            data = json.loads(body.decode("utf-8"))
            arr = data if isinstance(data, list) else (data.get("books") or data.get("items") or [])
            out = []
            for raw in arr:
                cand = candidate_from_books_item(raw, src)
                if cand and cand.get("url"):
                    out.append(cand)
            return out, "ok"
        code, body = http_get(src["page"])
        if code != 200:
            return None, "HTTP %s" % code
        return [], "ok-html-not-parsed"
    except urllib.error.HTTPError as exc:
        return None, "HTTP %s (محجوب)" % exc.code
    except Exception as exc:  # noqa: BLE001
        return None, str(exc)[:120]


# --------------------------------------------------------------------------
# قنوات المدرسين
# --------------------------------------------------------------------------
POST_RE = re.compile(r'data-post="([^"]+)"')
DATE_RE = re.compile(r'<time[^>]*datetime="([^"]+)"')
DOC_RE = re.compile(r'tgme_widget_message_document_title[^>]*>([^<]+)<')
TEXT_RE = re.compile(r'tgme_widget_message_text[^>]*>(.*?)</div>', re.S)
TAG_RE = re.compile(r"<[^>]+>")


def teacher_channels():
    if not TEACHERS.exists():
        return []
    data = json.loads(TEACHERS.read_text(encoding="utf-8"))
    out = []
    for key in ("عام", "أزهر", "أزهر_رسمي"):
        for ch in data.get(key) or []:
            ch = dict(ch)
            ch["_section"] = key
            out.append(ch)
    return out


def scan_teacher_channels(known, window_days, sleep=0.4):
    import time
    known_urls = set(known.urls)
    if TEACHER_FILES.exists():
        tf = json.loads(TEACHER_FILES.read_text(encoding="utf-8"))
        for f in tf.get("files") or []:
            if f.get("url"):
                known_urls.add(norm_url(f["url"]))
    since = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=window_days)
    items, status = [], []
    for ch in teacher_channels():
        cid = ch.get("id")
        if not cid:
            continue
        url = "https://t.me/s/%s" % cid
        try:
            code, body = http_get(url, timeout=45)
            html = body.decode("utf-8", "replace")
        except Exception as exc:  # noqa: BLE001
            status.append({"id": "tg:%s" % cid, "name": ch.get("name") or cid, "url": url,
                           "status": "failed", "error": str(exc)[:100], "found": 0})
            continue
        blocks = html.split('class="tgme_widget_message ')
        found = 0
        for block in blocks[1:]:
            m = POST_RE.search(block)
            if not m:
                continue
            post = m.group(1)
            post_url = "https://t.me/%s" % post
            if norm_url(post_url) in known_urls:
                continue
            dm = DATE_RE.search(block)
            posted_at = dm.group(1) if dm else None
            if posted_at:
                try:
                    when = datetime.datetime.fromisoformat(posted_at.replace("Z", "+00:00"))
                except ValueError:
                    when = None
                if when and when < since:
                    continue
            doc = DOC_RE.search(block)
            tm = TEXT_RE.search(block)
            text = TAG_RE.sub(" ", tm.group(1)) if tm else ""
            text = re.sub(r"\s+", " ", text).strip()
            has_file = bool(doc) or ".pdf" in block.lower()
            if not has_file:
                continue
            title = (doc.group(1).strip() if doc else (text[:80] or "ملف من قناة المدرس"))
            kind = "summary"
            n = norm_ar(text + " " + title)
            if "ملخص" in n or "مذكره" in n or "مذكرة" in n:
                kind = "summary"
            elif "امتحان" in n or "نماذج" in n:
                kind = "exam"
            elif "كتاب" in n:
                kind = "book"
            subject = "، ".join(ch.get("subject") or []) if isinstance(ch.get("subject"), list) else (ch.get("subject") or "")
            grades = ch.get("grades") or []
            grade = grade_code(grades[0]) if grades else None
            items.append({
                "title": title[:120],
                "kind": kind,
                "grade": grade,
                "subject": subject,
                "term": None,
                "year": None,
                "url": post_url,
                "source": "%s (%s)" % (ch.get("name") or cid, "قناة تلجرام"),
                "source_page": "https://t.me/%s" % cid,
                "source_kind": "teacher",
                "published_at": posted_at,
                "note": "بوست في قناة المدرس — الملف جوه البوست",
            })
            found += 1
        status.append({"id": "tg:%s" % cid, "name": ch.get("name") or cid, "url": url,
                       "status": "ok", "found": found})
        time.sleep(sleep)
    return items, status


# --------------------------------------------------------------------------
def main(argv=None):
    ap = argparse.ArgumentParser(description="فحص جديد المكتبة")
    ap.add_argument("--captures", help="مجلد فيه ملفات لقطة من المتصفح")
    ap.add_argument("--fetch", action="store_true", help="جرّب تقرا المصادر من غير متصفح")
    ap.add_argument("--teacher", dest="teacher", action="store_true", default=True)
    ap.add_argument("--no-teacher", dest="teacher", action="store_false")
    ap.add_argument("--window-days", type=int, default=30)
    ap.add_argument("--out", default=str(OUT_DEFAULT))
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args(argv)

    out_path = pathlib.Path(args.out)
    previous = load_previous(out_path)
    known = Known(load_library(), load_catalog_urls(), load_posted())

    items, sources = [], {}
    if args.captures:
        cap_items, cap_status = read_captures(args.captures)
        items.extend(cap_items)
        sources.update(cap_status)

    if args.fetch:
        for src in SOURCES:
            if src["id"] in sources:
                continue
            got, state = fetch_source_direct(src)
            entry = {"id": src["id"], "name": src["name"], "url": src["page"],
                     "status": "ok" if got is not None else "blocked", "found": len(got or [])}
            if got is None:
                entry["error"] = state
            sources[src["id"]] = entry
            items.extend(got or [])

    if args.teacher:
        t_items, t_status = scan_teacher_channels(known, args.window_days)
        items.extend(t_items)
        for st in t_status:
            sources[st["id"]] = st

    today = datetime.date.today().isoformat()
    fresh, seen = [], set()
    for cand in items:
        key = norm_url(cand["url"])
        if not key or key in seen:
            continue
        seen.add(key)
        if known.has(cand["url"]):
            continue
        cand["id"] = item_id(cand["url"])
        cand.setdefault("grade_label", GRADE_LABEL.get(cand.get("grade") or "", cand.get("grade") or ""))
        old = previous.get(cand["url"])
        cand["found_at"] = (old or {}).get("found_at") or today
        cand["first_seen"] = (old or {}).get("first_seen") or today
        cand["status"] = "new"
        fresh.append(cand)

    # المصادر اللي مااتفحصتش في التشغيلة دي (زي صفحات الوزارة من غير متصفح)
    # بتفضل بنتايج آخر فحص ناجح ليها، بدل ما القايمة تفرغ.
    ok_sources = {k for k, v in sources.items() if v.get("status") == "ok"}
    carried = 0
    for url, old in previous.items():
        if known.has(url) or any(norm_url(c["url"]) == norm_url(url) for c in fresh):
            continue
        src = source_for_url(old.get("source_page") or "")
        if src and src["id"] in ok_sources:
            continue
        old = dict(old)
        old["status"] = "new"
        fresh.append(old)
        carried += 1

    order = {"book": 0, "assessment": 1, "guide": 2, "exam": 3, "summary": 4}
    fresh.sort(key=lambda c: (order.get(c["kind"], 9), c.get("grade") or "", c.get("subject") or ""))

    payload = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "school_year": "2026/2027",
        "policy": ("قايمة الجديد بس: كل ملف مش موجود في library_files ولا في فهرس الوزارة "
                   "ولا في سجل تيليجرام. الإضافة بتتم بموافقة من لوحة الإدارة."),
        "counts": {
            "total": len(fresh),
            "by_kind": {k: sum(1 for c in fresh if c["kind"] == k) for k in order},
        },
        "sources": sorted(sources.values(), key=lambda s: (s.get("id") or s.get("name") or "")),
        "items": fresh,
    }
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")

    if not args.quiet:
        print("الجديد: %d" % len(fresh))
        for k, v in payload["counts"]["by_kind"].items():
            if v:
                print("  %s: %d" % (k, v))
        for s in payload["sources"]:
            print("  [%s] %s — %s (%s)" % (s.get("status"), s.get("name") or s.get("id"), s.get("found", 0), s.get("error", "")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
