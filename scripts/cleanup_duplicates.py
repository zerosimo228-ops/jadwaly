#!/usr/bin/env python3
"""One-off: delete the duplicate channel posts a second run created.

A queued duplicate dispatch started before the first run's record commit was
visible, so it re-posted items that were already in the channel. The registry
and map stayed correct (they key on URL), so only the channel messages have to
go. Range comes from START_ID/END_ID.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

TOKEN = (os.environ.get("TELEGRAM_BOT_TOKEN") or "").strip()
CHAT = os.environ.get("TELEGRAM_CHAT_ID", "@jadwalyplus")
START = int(os.environ.get("START_ID") or 0)
END = int(os.environ.get("END_ID") or 0)


def api(method, fields):
    data = urllib.parse.urlencode(fields).encode()
    req = urllib.request.Request("https://api.telegram.org/bot%s/%s" % (TOKEN, method), data=data)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as exc:
        return json.loads(exc.read().decode())


def main():
    if not TOKEN:
        raise SystemExit("مفيش توكن البوت")
    if not (START and END and END >= START):
        raise SystemExit("لازم START_ID و END_ID")
    ok = fail = gone = 0
    for mid in range(START, END + 1):
        res = api("deleteMessage", {"chat_id": CHAT, "message_id": mid})
        if res.get("ok"):
            ok += 1
            print(mid, "deleted", flush=True)
        else:
            desc = (res.get("description") or "").lower()
            if "not found" in desc or "message to delete not found" in desc:
                gone += 1
                print(mid, "already gone", flush=True)
            else:
                fail += 1
                print(mid, "FAIL", res.get("description"), flush=True)
        time.sleep(0.4)
    print("deleted=%d already_gone=%d failed=%d" % (ok, gone, fail))
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
