#!/usr/bin/env bash
# Give the app its own door back from Chrome.
#
# The web app runs inside a Capacitor WebView, so a sign-in that leaves the
# WebView (Supabase, Google) finishes in Chrome and the WebView never sees the
# answer. The page hands the session back on com.jadwaly.plus://auth-callback,
# and Android only delivers that link when MainActivity declares it. The android
# project is generated fresh on every build, so this runs after `cap sync`.
set -euo pipefail

MANIFEST="${1:-android/app/src/main/AndroidManifest.xml}"
SCHEME="com.jadwaly.plus"
HOST="auth-callback"

if [ ! -f "$MANIFEST" ]; then
  echo "::error::manifest not found: $MANIFEST"
  exit 1
fi

# --- manifest hardening ------------------------------------------------------
# Two settings the generated project does not set, both fixed here because the
# android project is rebuilt from scratch on every run. This runs before the
# deep-link check below, which exits early when the link is already there.
#
# allowBackup=false: the WebView keeps the Supabase session and the Turso token
# in localStorage, so with the default allowBackup="true" Android copies a
# student's sign-in into the phone's cloud backup (and restores it onto another
# device). Nothing here needs Android's backup; the app has its own
# «حماية بياناتك» file and cloud sync.
#
# SCHEDULE_EXACT_ALARM: the local-notifications plugin asks the system whether
# it may use an exact alarm and, without this permission declared, always falls
# back to an inexact one - a reminder can then land minutes after the lesson
# starts. Declaring it lets the plugin use exact alarms once the student allows
# "Alarms & reminders" for the app.
python3 - "$MANIFEST" <<'PY'
import re
import sys

path = sys.argv[1]
src = open(path, encoding='utf-8').read()
done = []

m = re.search(r'<application\b[^>]*>', src)
if not m:
    print('::error::<application> not found in the manifest')
    sys.exit(1)
tag = m.group(0)
if 'android:allowBackup=' in tag:
    new = re.sub(r'android:allowBackup="[^"]*"', 'android:allowBackup="false"', tag)
else:
    new = tag[:-1] + ' android:allowBackup="false">'
if new != tag:
    src = src[:m.start()] + new + src[m.end():]
    done.append('allowBackup=false')

if 'SCHEDULE_EXACT_ALARM' not in src:
    src = src.replace(
        '<application',
        '<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>\n    <application',
        1,
    )
    done.append('SCHEDULE_EXACT_ALARM')

open(path, 'w', encoding='utf-8').write(src)
print('manifest hardening: ' + (', '.join(done) if done else 'already in place'))
PY
grep -n 'allowBackup\|SCHEDULE_EXACT_ALARM' "$MANIFEST"

# --- drop files the app never loads ------------------------------------------
# The build assembles www by copying whole folders, so files only the build
# scripts read end up inside every student's download. prune-www.py deletes a
# file only when nothing in the tree mentions its name. It runs here because
# this script is not part of the android inputs zip and runs before gradle.
if [ -f scripts/prune-www.py ]; then
  python3 scripts/prune-www.py www || true
  if [ -d android/app/src/main/assets/public ]; then
    python3 scripts/prune-www.py android/app/src/main/assets/public || true
  fi
fi

# --- ship vendor/ inside the app ---------------------------------------------
# The build assembles www from an explicit file list, so a new directory is not
# picked up there. vendor/ holds pdf.js, which the library viewer loads from a
# local path (a school network blocks cdnjs). This runs after cap sync, so the
# files land in the WebView's own asset folder.
if [ -d vendor ]; then
  PUB="android/app/src/main/assets/public"
  if [ -d "$PUB" ]; then
    mkdir -p "$PUB/vendor"
    cp -a vendor/. "$PUB/vendor/"
    echo "vendor/ copied into the app: $(find "$PUB/vendor" -type f | wc -l) files"
  fi
fi

# --- dark launch screen -------------------------------------------------------
# The generated project launches on a white splash. The app itself is dark
# (#0f1330), so the first frame the student sees matches it instead of flashing
# white. android-res/ is not part of the inputs zip, so it survives the unzip.
RES0="android/app/src/main/res"
if [ -f android-res/drawable/splash.png ]; then
  mkdir -p "$RES0/drawable"
  cp android-res/drawable/splash.png "$RES0/drawable/splash.png"
  echo "dark splash copied to $RES0/drawable/splash.png"
fi
if [ -f "$RES0/values/styles.xml" ]; then
  python3 - "$RES0/values/styles.xml" <<'PYS'
import re, sys
path = sys.argv[1]
src = open(path, encoding='utf-8').read()
out = re.sub(r'(<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<item name="android:background">)[^<]*(</item>)',
             r'\1#0f1330\2', src, count=1)
if out == src:
    print('launch style: no background item to change (splash image is dark already)')
else:
    open(path, 'w', encoding='utf-8').write(out)
    print('launch style background set to #0f1330')
PYS
fi

if grep -q "android:host=\"$HOST\"" "$MANIFEST"; then
  echo "deep link already declared in $MANIFEST"
  exit 0
fi

python3 - "$MANIFEST" "$SCHEME" "$HOST" <<'PY'
import re
import sys

path, scheme, host = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(path, encoding='utf-8').read()

block = (
    '            <intent-filter>\n'
    '                <action android:name="android.intent.action.VIEW" />\n'
    '                <category android:name="android.intent.category.DEFAULT" />\n'
    '                <category android:name="android.intent.category.BROWSABLE" />\n'
    '                <data android:scheme="%s" android:host="%s" />\n'
    '            </intent-filter>\n' % (scheme, host)
)


def main_activity(text):
    return re.search(r'<activity\b[^>]*android:name="\.MainActivity"[^>]*>', text)


m = main_activity(src)
if not m:
    print('::error::MainActivity not found in the manifest')
    sys.exit(1)

# singleTask keeps the running app instead of opening a second copy, which is
# what lets the link land in the page that started the sign-in
if 'launchMode' not in m.group(0):
    fixed = m.group(0)[:-1] + ' android:launchMode="singleTask">'
    src = src[:m.start()] + fixed + src[m.end():]
    m = main_activity(src)

end = src.find('</activity>', m.end())
if end < 0:
    print('::error::MainActivity is not closed')
    sys.exit(1)

src = src[:end].rstrip(' ') + block + '        ' + src[end:]
open(path, 'w', encoding='utf-8').write(src)
print('added the auth deep link to MainActivity')
PY

grep -n 'auth-callback' "$MANIFEST"
echo "deep link ready: $SCHEME://$HOST"

# --- notification sound -----------------------------------------------------
# The build unzips the old v1.1 android inputs over scripts/copy-android-icons.sh,
# so the res/raw copy that script grew is lost by the time it runs. Copy the raw
# notification sound here instead: this file is not part of that zip, and it runs
# right after `cap sync`, before gradle reads res/.
RES="android/app/src/main/res"
if [ -d android-res/raw ]; then
  mkdir -p "$RES/raw"
  cp android-res/raw/* "$RES/raw/"
  echo "copied notification sound: $(ls android-res/raw)"
fi
