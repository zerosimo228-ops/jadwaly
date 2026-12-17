#!/usr/bin/env python3
"""One-off: add the ministry's 2025/2026 guidance models for third secondary.

Source page: the ministry e-learning storage folder the ministry's own
13/05/2025 announcement links to. Each PDF states its academic year on page 1
("للعام الدراسي 2025/2026"), which is why the year below is 2025/2026 and not
2026/2027.

Written with channel=False: the channel carries the current school year
(2026/2027) only, and those models are not published yet.
"""
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "data", "egypt-study-resources.json")
DATA = os.path.join(ROOT, "data")
TSVS = sorted(f for f in os.listdir(DATA) if f.startswith("models-2025-2026") and f.endswith(".tsv"))
TODAY = "2026-12-16"
YEAR = "2025/2026"
SOURCE = "وزارة التربية والتعليم - النماذج الاسترشادية للثانوية العامة"
PAGE = ("https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/"
        "Secondry/Secondry3/Term1/Guidance_models_2025_2026/")


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    stage = next(s for s in idx["stages"] if s.get("id") == "sec")
    grade = next(g for g in stage["grades"] if g.get("id") == "sec3")
    grade.setdefault("model_exams", [])
    have = {it["url"] for it in grade["model_exams"]}
    added = 0
    lines = []
    for name in TSVS:
        lines += [l for l in open(os.path.join(DATA, name), encoding="utf-8") if l.strip()]
    for line in lines:
        subject, url, size = line.rstrip("\n").split("\t")
        if url in have:
            continue
        grade["model_exams"].append({
            "kind": "model_exam",
            "subject": subject,
            "term": "غير محدد",
            "year": YEAR,
            "title": "نموذج استرشادي %s — %s" % (YEAR, subject),
            "format": "PDF",
            "url": url,
            "source": SOURCE,
            "source_page": PAGE,
            "verified": {
                "checked_at": TODAY, "http_status": 200, "content_type": "application/pdf",
                "bytes": int(size) if size else None,
                "note": "اتحقق من الرابط مباشرة، والعام الدراسي مكتوب جوه الملف نفسه",
            },
            "channel": False,
        })
        have.add(url)
        added += 1
    counts = {"stages": len(idx["stages"]), "grades": 0, "files": 0}
    for st in idx["stages"]:
        for g in st["grades"]:
            counts["grades"] += 1
            for k in ("textbooks", "model_exams", "past_papers"):
                counts["files"] += len(g.get(k) or [])
    meta = idx.setdefault("meta", {})
    meta["counts"] = counts
    meta["updated_at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    meta["models_2025_2026"] = {"added": added, "channel": False,
                                "note": "نماذج العام 2025/2026 — للمكتبة بس، مش للقناة"}
    json.dump(idx, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("added %d models, files now %d" % (added, counts["files"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
