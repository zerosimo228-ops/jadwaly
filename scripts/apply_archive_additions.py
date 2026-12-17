#!/usr/bin/env python3
"""One-off: add archive material to data/egypt-study-resources.json.

Sources (tab-separated, committed next to the index):
  data/archive-additions-sec3.tsv   third-secondary papers from the ministry
                                    exam-models archive page (non-adaptive copies only)
  data/archive-additions-azhar.tsv  the Azhar 2026 trial booklet (43 files)

Every item is written with channel=False, so the Telegram workflow never posts it.
Idempotent: an item whose URL is already in the index is skipped.
"""
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "data", "egypt-study-resources.json")
SEC3 = os.path.join(ROOT, "data", "archive-additions-sec3.tsv")
AZHAR = os.path.join(ROOT, "data", "archive-additions-azhar.tsv")
TODAY = "2026-12-16"

SEC3_SOURCE = "وزارة التربية والتعليم - نماذج الامتحانات (الثالث الثانوي - الأعوام السابقة)"
SEC3_PAGE = "https://moe.gov.eg/ar/unit_merger/models-exam-3sec/"
AZHAR_SOURCE = "الأزهر الشريف - قطاع المعاهد الأزهرية (البوكليت التجريبي للشهادة الثانوية الأزهرية 1447-2026)"
AZHAR_PAGE = "https://azhar.eg/exams/index.htm"


def rows(path):
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip("\n")
            if line.strip():
                yield line.split("\t")


def all_items(idx):
    for st in idx["stages"]:
        for g in st["grades"]:
            for k in ("textbooks", "model_exams", "past_papers"):
                for it in g.get(k) or []:
                    yield it


def find_grade(idx, stage_id, grade_id, stage_name, grade_name):
    stage = next((s for s in idx["stages"] if s.get("id") == stage_id), None)
    if stage is None:
        stage = {"id": stage_id, "name": stage_name, "grades": []}
        idx["stages"].append(stage)
    g = next((x for x in stage["grades"] if x["id"] == grade_id), None)
    if g is None:
        g = {"id": grade_id, "name": grade_name, "textbooks": [], "model_exams": [], "past_papers": []}
        stage["grades"].append(g)
    return g


def entry(kind, subject, title, year, term, url, source, page, status, size):
    ok = status == "200"
    return {
        "kind": kind, "subject": subject, "term": term, "year": year, "title": title,
        "format": "PDF", "url": url, "source": source, "source_page": page,
        "verified": {
            "checked_at": TODAY if ok else None,
            "http_status": int(status) if status else None,
            "content_type": "application/pdf" if ok else None,
            "bytes": int(size) if size else None,
            "note": "اتحقق من الرابط مباشرة" if ok else "رابط من الصفحة الرسمية، لسه ما اتحققش منه",
        },
        "channel": False,
    }


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    seen = {it["url"] for it in all_items(idx)}
    added = {"sec3": 0, "azhar3": 0}

    g = find_grade(idx, "sec3", "sec3", "الثانوية العامة", "الثالث الثانوي")
    g.setdefault("past_papers", [])
    for subject, url, year, status, size in rows(SEC3):
        if url in seen:
            continue
        g["past_papers"].append(entry("past_paper", subject, subject, year or "غير محدد على صفحة الوزارة",
                                      "غير محدد", url, SEC3_SOURCE, SEC3_PAGE, status, size))
        seen.add(url)
        added["sec3"] += 1

    g = find_grade(idx, "azhar", "azhar3", "الأزهر", "الثالث الثانوي الأزهري")
    g.setdefault("model_exams", [])
    for subject, url, size in rows(AZHAR):
        if url in seen:
            continue
        title = "بوكليت تجريبي 2026 — %s" % subject
        g["model_exams"].append(entry("model_exam", subject, title, "2026", "غير محدد",
                                      url, AZHAR_SOURCE, AZHAR_PAGE, "200", size))
        seen.add(url)
        added["azhar3"] += 1

    counts = {"stages": len(idx["stages"]), "grades": 0, "files": 0}
    for st in idx["stages"]:
        for gr in st["grades"]:
            counts["grades"] += 1
            for k in ("textbooks", "model_exams", "past_papers"):
                counts["files"] += len(gr.get(k) or [])
    meta = idx.setdefault("meta", {})
    old = meta.get("counts")
    meta["counts"] = counts
    meta["updated_at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    meta["archive_additions"] = {
        "date": TODAY,
        "added": added,
        "channel": False,
        "note": "أرشيف فقط: أوراق الثالث الثانوي غير الدمج + بوكليت أزهر 2026. مش بتنزل على القناة.",
    }
    json.dump(idx, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("added:", added, "| files now:", counts["files"], "| was:", old)
    return 0


if __name__ == "__main__":
    sys.exit(main())
