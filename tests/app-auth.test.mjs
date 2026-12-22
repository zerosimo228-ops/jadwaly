#!/usr/bin/env node
/**
 * Jadwaly Plus — the sign-in road into the Android app.
 *
 * The app is a Capacitor WebView, so a Google sign-in has to leave for Chrome
 * and come back. This test pins the three things that make that return work,
 * because each of them fails silently on a phone (the student just looks
 * signed out):
 *
 *   1. In the app, the OAuth redirect goes to the app's own link
 *      (com.jadwaly.plus://auth-callback), not to the website. Sending it to
 *      the site leaves the session in Chrome.
 *   2. The link guard is still there, and still accepts a normal sign-in
 *      (the window must cover a first Google sign-in, not just a few minutes).
 *   3. The app still listens for that link, on a warm start and on a cold one.
 *
 *   node tests/app-auth.test.mjs index.html
 */

import fs from 'node:fs';

const file = process.argv[2] || 'index.html';
const src = fs.readFileSync(file, 'utf8');

let failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || !detail ? '' : ' — ' + detail));
  if (!ok) failed++;
}

const CALLBACK = 'com.jadwaly.plus://auth-callback';

check('the app declares its own auth link', src.includes("var APP_CALLBACK = '" + CALLBACK + "'"));

// the redirect choice inside doGoogle()
const google = src.slice(src.indexOf('function doGoogle()'));
const body = google.slice(0, google.indexOf('async function afterSignIn'));
check('doGoogle sends the app to its own link', /redirect = native \? APP_CALLBACK :/.test(body),
  'the app still redirects the OAuth answer to the site');
check('doGoogle no longer sends the app to the site', !/redirect = native \? SITE_HOME/.test(body));
check('the sign-in start is stamped before leaving for the browser',
  /if \(native\) markAuthStart\(\);/.test(body));

// the guard on an incoming link
const max = /var AUTH_LINK_MAX_MS = (\d+) \* 60 \* 1000;/.exec(src);
check('the incoming-link guard exists', !!max);
check('the guard covers a first Google sign-in (>= 15 minutes)',
  !!max && Number(max[1]) >= 15, max ? 'window is ' + max[1] + ' minutes' : '');

// the link is still handled, warm and cold
check('the app listens for appUrlOpen', /addListener\('appUrlOpen'/.test(src));
check('the app reads the link that launched it', /getLaunchUrl\(\)/.test(src));
check('a link is only accepted from a sign-in the app started', /authStartIsRecent\(\)/.test(src));
check('the browser is closed once the link lands', /closeBrowser\(\)/.test(src));

if (failed) {
  console.log('\n' + failed + ' check(s) failed');
  process.exit(1);
}
console.log('\nall checks passed');
