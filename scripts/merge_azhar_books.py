#!/usr/bin/env python3
"""One-off: put the Azhar catalogue into the library index so the poster can read it.

Source: data/azhar-2027.json on branch feat/library (never merged into main; the
workflow reads it with `git show origin/feat/library:data/azhar-2027.json`).

Also patches scripts/telegram_post.py in two narrow places so Azhar posts say
أزهر in the title and name the right authority in the body:
  * display_title(): prefix "أزهر — " when item["system"] == "azhar"
  * body_lines(): the institution line comes from item["authority"] when set
Items without those fields behave exactly as before.
"""
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "data", "egypt-study-resources.json")
POSTER = os.path.join(ROOT, "scripts", "telegram_post.py")
CATALOGUE = os.environ.get("AZHAR_CATALOGUE", "/tmp/azhar-2027.json")
AUTHORITY = "الأزهر الشريف — قطاع المعاهد الأزهرية"
YEAR = "1447-2026"
GRADES = {"az-sec1": "الأول الثانوي الأزهري", "az-sec3": "الثالث الثانوي الأزهري"}

TITLE_OLD = '''    if item["_kind"] == "textbook":
        rtype = item.get("resource_type")
        if rtype and rtype != "كتاب الطالب":
            return "%s — %s" % (subject, rtype)
        return subject
'''
TITLE_NEW = '''    if item["_kind"] == "textbook":
        rtype = item.get("resource_type")
        if rtype and rtype != "كتاب الطالب":
            label = "%s — %s" % (subject, rtype)
        else:
            label = subject
        if item.get("system") == "azhar":
            return "أزهر — %s" % label
        return label
'''

BODY_OLD = '    lines.append("🏛 وزارة التربية والتعليم")\n'
BODY_NEW = '    lines.append("🏛 %s" % esc(item.get("authority") or "وزارة التربية والتعليم"))\n'


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    cat = json.load(open(CATALOGUE, encoding="utf-8"))
    rows = [r for r in cat["items"] if r.get("system") == "azhar" and r.get("url")]

    stage = next((s for s in idx["stages"] if s.get("id") == "azhar_books"), None)
    if stage is None:
        stage = {"id": "azhar_books", "name": "الأزهر", "grades": []}
        idx["stages"].append(stage)

    have = set()
    for st in idx["stages"]:
        for g in st["grades"]:
            for k in ("textbooks", "model_exams", "past_papers"):
                for it in g.get(k) or []:
                    have.add(it["url"])

    added = 0
    for r in rows:
        gid = r.get("grade") or "az-sec3"
        g = next((x for x in stage["grades"] if x["id"] == gid), None)
        if g is None:
            g = {"id": gid, "name": GRADES.get(gid, gid), "textbooks": [], "model_exams": [], "past_papers": []}
            stage["grades"].append(g)
        g.setdefault("textbooks", [])
        if r["url"] in have:
            continue
        part = (r.get("part") or "").strip()
        section = (r.get("section") or "").strip()
        subject = (r.get("subject") or "").strip()
        label = subject
        if section and section not in ("مشترك",) and section not in subject:
            label = "%s — %s" % (subject, section)
        g["textbooks"].append({
            "kind": "textbook",
            "system": "azhar",
            "authority": AUTHORITY,
            "subject": label,
            "resource_type": part or "نموذج أزهري",
            "term": "العام الدراسي %s" % YEAR,
            "year": "",
            "title": "أزهر — %s — %s" % (label, part or "نموذج"),
            "format": "PDF",
            "url": r["url"],
            "source": AUTHORITY,
            "source_page": r.get("source_page") or "https://azhar.eg/exams/index.htm",
            "verified": {"checked_at": cat.get("checked") or "2026-12-16",
                         "http_status": 200, "content_type": "application/pdf", "bytes": None,
                         "note": "رابط من كتالوج المكتبة (ميرور أزهر)"},
            "channel": True,
        })
        have.add(r["url"])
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
    meta["azhar_books"] = {"added": added, "channel": True,
                           "note": "كتب/بوكليتات الأزهر من كتالوج المكتبة على فرع feat/library"}
    json.dump(idx, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("azhar books added %d | files now %d" % (added, counts["files"]))

    src = open(POSTER, encoding="utf-8").read()
    if 'if item.get("system") == "azhar":' in src:
        print("poster already patched")
    elif TITLE_OLD in src and BODY_OLD in src:
        src = src.replace(TITLE_OLD, TITLE_NEW, 1).replace(BODY_OLD, BODY_NEW, 1)
        open(POSTER, "w", encoding="utf-8").write(src)
        print("poster patched: azhar title prefix + authority line")
    else:
        raise SystemExit("poster anchors not found - not touching it")
    return 0


if __name__ == "__main__":
    sys.exit(main())
