#!/usr/bin/env python3
"""Check every external link in the Jadwaly library and write a status file.

What it does
------------
1. Reads the library rows from Supabase (public read with the publishable key).
2. Probes each distinct external_url with HEAD, falling back to a 1 KB GET when
   HEAD is refused (moe.gov.eg answers 403 to everything from outside Egypt).
3. Probes a random nonexistent path on every host it saw. If that control probe
   comes back 404 the host answers per-file and its 404s mean dead files. If the
   control also fails (403/403-style WAF), the whole host is unreachable from
   this network and nothing on it can be called dead.
4. Probes the storage object behind every hosted row (storage_path), so a
   missing upload is caught before the page draws a download button.
5. Writes data/library-link-status.json:

     dead    url -> {status, checked_at, host}     404 / 410  (الملف مش موجود)
     blocked url -> {status, checked_at, host}     403 / timeout / 5xx
     hosted_missing  row id -> storage url

   The page keys both maps by the URL itself, so catalogue rows (baccalaureate,
   azam exams) are covered by the same file when their urls are checked too.

Nothing is written to the database. The only output is the JSON file.

Run:  python3 scripts/check-library-links.py [--limit N]
"""

import argparse
import datetime
import json
import os
import random
import string
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor

SB = 'https://yepvyqctkdgwovjsiely.supabase.co'
KEY = 'sb_publishable_pzpqGxg4IvftFdb4YvQwDw_8nwqftE4'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   'data', 'library-link-status.json')
UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/126.0 Safari/537.36')
DEAD_CODES = (404, 410)
OK_CODES = (200, 206, 416)   # 416 = the file exists but refuses a Range request


def now_iso():
    return datetime.datetime.now(datetime.timezone.utc).replace(
        microsecond=0).isoformat().replace('+00:00', 'Z')


def fetch_rows():
    """Every library_files row, 1000 at a time (Supabase caps a request at 1000)."""
    sel = 'id,kind,grade,subject,term,source,storage_path,external_url'
    rows, offset = [], 0
    while True:
        url = '%s/rest/v1/library_files?select=%s&order=id.asc&limit=1000&offset=%d' % (
            SB, sel, offset)
        req = urllib.request.Request(url, headers={
            'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.loads(r.read().decode('utf-8'))
        rows.extend(page)
        if len(page) < 1000:
            return rows
        offset += 1000


CATALOGUE_FILES = ('data/baccalaureate-2027.json', 'data/azhar-2027.json',
                   'data/azhar-exams.json', 'data/exams-aam.json')
CATALOGUE_KEYS = ('url', 'storage_url', 'origin_url', 'external_url')


def catalogue_urls():
    """File links the page draws from the catalogue files rather than the table."""
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    found = set()
    for rel in CATALOGUE_FILES:
        path = os.path.join(root, rel)
        if not os.path.exists(path):
            continue
        try:
            data = json.load(open(path, encoding='utf-8'))
        except Exception:
            continue
        stack = [data]
        while stack:
            node = stack.pop()
            if isinstance(node, dict):
                for k, v in node.items():
                    if isinstance(v, str) and k in CATALOGUE_KEYS and v.startswith('http'):
                        found.add(v.strip())
                    elif isinstance(v, (dict, list)):
                        stack.append(v)
            elif isinstance(node, list):
                stack.extend(node)
    return found


def object_url(storage_path):
    return SB + '/storage/v1/object/public/library/' + '/'.join(
        urllib.parse.quote(p, safe='') for p in str(storage_path or '').split('/'))


def http(url, method='HEAD', timeout=25):
    req = urllib.request.Request(url, method=method, headers={
        'User-Agent': UA, 'Accept': '*/*', 'Accept-Language': 'ar,en;q=0.8',
        'Range': 'bytes=0-1023'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.headers.get('Content-Type', '')
    except urllib.error.HTTPError as e:
        return e.code, (e.headers.get('Content-Type', '') if e.headers else '')


def probe_url(u):
    """Percent-encode the way a browser would, so a path with a space or Arabic
    letters is still a valid request. Existing %xx escapes are left alone."""
    return urllib.parse.quote(u, safe=":/?#[]@!$&'()*+,;=%~")


def probe(url):
    """HEAD first, then a tiny GET because some hosts refuse HEAD outright."""
    last = ''
    for _ in range(2):
        try:
            code, ctype = http(url, 'HEAD')
            if code in (400, 403, 405, 410, 501):
                code, ctype = http(url, 'GET')
            return code, ctype, ''
        except Exception as e:
            last = type(e).__name__ + ': ' + str(e)[:120]
            time.sleep(1)
    return 0, '', last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=0, help='probe only the first N urls (smoke test)')
    args = ap.parse_args()

    rows = fetch_rows()
    print('library rows:', len(rows))

    ext = {}
    for r in rows:
        u = (r.get('external_url') or '').strip()
        if u:
            ext.setdefault(u, []).append(r)
    for u in catalogue_urls():
        ext.setdefault(u, [])
    targets = list(ext)
    if args.limit:
        targets = targets[:args.limit]
    print('external urls:', len(targets))

    hosts = sorted({urllib.parse.urlparse(u).hostname or '' for u in targets})
    controls = {}
    for h in hosts:
        if not h:
            continue
        rnd = ''.join(random.choice(string.ascii_lowercase) for _ in range(12))
        controls['https://%s/media/__no_such_file_%s.pdf' % (h, rnd)] = h

    jobs = [('external', u) for u in targets] + [('control', u) for u in controls]
    results = {}

    def work(job):
        kind, url = job
        code, ctype, note = probe(probe_url(url))
        return job, (code, ctype, note)

    with ThreadPoolExecutor(max_workers=28) as ex:
        for (kind, url), res in ex.map(work, jobs):
            results[(kind, url)] = res

    # a host whose control probe fails the same way its files do is not
    # reachable from here at all; nothing on it may be called dead.
    host_control = {}
    for url, h in controls.items():
        host_control[h] = results[('control', url)][0]
    # 403/timeout on the control = the host is shut to this network entirely.
    # 200 on the control = the host answers everything (t.me), so its paths
    # cannot be judged by status code either. Both stay out of `dead`.
    unreachable = {h for h, c in host_control.items() if c not in DEAD_CODES and c not in OK_CODES}
    catch_all = {h for h, c in host_control.items() if c in OK_CODES}
    unjudgeable = unreachable | catch_all

    stamp = now_iso()
    dead, blocked = {}, {}
    per_host = defaultdict(Counter)
    # every url is counted in its group, so the report can say exactly how many
    # of the table's links and how many catalogue links were checked
    groups = {'library_files': Counter(), 'catalogue': Counter()}
    for u in targets:
        code = results[('external', u)][0]
        host = urllib.parse.urlparse(u).hostname or ''
        per_host[host][str(code)] += 1
        g = groups['library_files' if ext[u] else 'catalogue']
        g['urls'] += 1
        g['rows'] += len(ext[u])
        if code in DEAD_CODES and host not in unjudgeable:
            dead[u] = {'status': code, 'checked_at': stamp, 'host': host, 'rows': len(ext[u])}
            g['dead'] += 1
        elif code not in OK_CODES:
            blocked[u] = {'status': code, 'checked_at': stamp, 'host': host, 'rows': len(ext[u])}
            g['blocked'] += 1
        else:
            g['ok'] += 1

    hosted = [(r['id'], object_url(r['storage_path'])) for r in rows if r.get('storage_path')]
    missing = {}

    def work_obj(pair):
        rid, url = pair
        code, ctype, note = probe(probe_url(url))
        return rid, url, code

    with ThreadPoolExecutor(max_workers=28) as ex:
        for rid, url, code in ex.map(work_obj, hosted):
            if code not in OK_CODES:
                missing[rid] = url

    out = {
        'generated_at': stamp,
        'generated_by': 'scripts/check-library-links.py (probe network outside Egypt)',
        'totals': {
            'library_rows': len(rows),
            'external_urls_checked': len(targets),
            'external_ok': sum(1 for u in targets if results[('external', u)][0] in OK_CODES),
            'external_dead': len(dead),
            'external_blocked': len(blocked),
            'hosted_objects_checked': len(hosted),
            'hosted_objects_missing': len(missing),
        },
        'per_host': {h: dict(c) for h, c in per_host.items()},
        'groups': {k: dict(v) for k, v in groups.items()},
        'unreachable_hosts': sorted(h for h in unreachable if h),
        'catch_all_hosts': sorted(h for h in catch_all if h),
        'dead': dead,
        'blocked': blocked,
        'hosted_missing': missing,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1, sort_keys=True)

    t = out['totals']
    print('checked %d links: %d ok, %d dead, %d blocked' % (
        t['external_urls_checked'], t['external_ok'], t['external_dead'], t['external_blocked']))
    print('hosted objects: %d checked, %d missing' % (
        t['hosted_objects_checked'], t['hosted_objects_missing']))
    print('unreachable hosts (control probe failed too):', out['unreachable_hosts'])
    print('wrote', OUT)


if __name__ == '__main__':
    main()
