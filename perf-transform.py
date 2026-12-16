
#!/usr/bin/env python3
"""Jadwaly Plus: take three.js + the 3D mascot out of the page's critical path.

- moves the inlined three.js r160 build and the 3D mascot mount into ./zg3d.js
- boots that file after the page has painted (load + idle), so the document the
  browser has to parse before first paint is ~730 KB smaller
- throttles the two always-on mascot rAF loops (they did a forced style/layout
  read on every frame) to 10 Hz
- collapses the accidentally duplicated idle-frame-cap block in the 3D loop

Run from the repo root. Idempotent: a second run reports "already applied".
"""
import os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
HTML = os.path.join(ROOT, 'index.html')
t = open(HTML, encoding='utf-8').read()
orig = t
done = []

# ---------- 1. move three.js + the 3D mount into zg3d.js ----------
THREE_MARK = '/* three.js r160 (UMD build, inlined so the mascot works offline) */'
MNT_OPEN = '<script id="jw-zaghlool-3d-js">'

def script_bounds(text, tag_start):
    body_start = text.find('>', tag_start) + 1
    body_end = text.find('</script>', body_start)
    assert body_end > 0
    return body_start, body_end

if os.path.exists(os.path.join(ROOT, 'zg3d.js')) and THREE_MARK not in t and MNT_OPEN not in t:
    done.append('three.js + 3D mount already moved to zg3d.js')
else:
    i = t.find(THREE_MARK)
    assert i > 0, 'three.js marker not found'
    st = t.rfind('<script', 0, i)
    assert t[st:t.find('>', st) + 1] == '<script>', t[st:st+40]
    b0, b1 = script_bounds(t, st)
    three_src = t[b0:b1]
    j = t.find(MNT_OPEN)
    assert j > 0, '3D mount script not found'
    m0, m1 = script_bounds(t, j)
    mount_src = t[m0:m1]
    combined = ('/* Jadwaly Plus: three.js r160 (UMD) + the Zaghloul 3D mascot mount.\n'
                '   Split out of index.html so the page parses and paints before this runs.\n'
                '   Loaded by #jw-zg3d-boot in index.html after load + idle. */\n'
                + three_src.strip('\n') + '\n\n' + mount_src.strip('\n') + '\n')
    open(os.path.join(ROOT, 'zg3d.js'), 'w', encoding='utf-8').write(combined)
    done.append('wrote zg3d.js (%d bytes)' % len(combined.encode()))
    # cut the mount block, then the three.js block (later offset first)
    t = t[:j] + t[m1 + len('</script>'):]
    t = t[:st] + t[b1 + len('</script>'):]
    done.append('removed both blocks from index.html')

# ---------- 2. boot script ----------
BOOT = '''<script id="jw-zg3d-boot">
/* The mascot's 3D scene lives in ./zg3d.js. It is loaded once the page has painted AND the
   mascot is actually on screen, so the document stays small and a first-run welcome card does
   not pay for a 3D scene it hides. Until it arrives the mascot's own cutout (behind the canvas)
   is what you see, so nothing is ever blank; if the file cannot be loaded the cutout stays. */
(function(){
  var started = false;
  function visible(){
    try{
      var h = document.getElementById('zaghloolFloat');
      if (!h) return false;
      var cs = getComputedStyle(h);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      if (parseFloat(cs.opacity) < 0.05) return false;
      return h.getBoundingClientRect().width > 0;
    }catch(e){ return false; }
  }
  function go(){
    if (started) return; started = true;
    var s = document.createElement('script');
    s.src = './zg3d.js';
    s.async = true;
    s.onerror = function(){ window.__zg3dMissing = 1; };
    document.body.appendChild(s);
  }
  function wait(n){
    if (started) return;
    if (visible()) return go();
    if (n <= 0) return;
    setTimeout(function(){ wait(n - 1); }, 250);
  }
  function schedule(){
    if (window.requestIdleCallback) requestIdleCallback(function(){ wait(240); }, {timeout: 1200});
    else setTimeout(function(){ wait(240); }, 250);
  }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', function(){ schedule(); }, {once: true});
})();
</script>
'''
OLD_BOOT = '''<script id="jw-zg3d-boot">
/* The mascot's 3D scene lives in ./zg3d.js. It is loaded after the page has painted so the
   document stays small and the first paint is not waiting on three.js. Until it arrives the
   mascot's own cutout (behind the canvas) is what you see, so nothing is ever blank; if the
   file cannot be loaded at all, the cutout simply stays. */
(function(){
  var started = false;
  function schedule(fn){
    if (window.requestIdleCallback) requestIdleCallback(fn, {timeout: 1200});
    else setTimeout(fn, 250);
  }
  function go(){
    if (started) return; started = true;
    var s = document.createElement('script');
    s.src = './zg3d.js';
    s.async = true;
    s.onerror = function(){ window.__zg3dMissing = 1; };
    document.body.appendChild(s);
  }
  if (document.readyState === 'complete') schedule(go);
  else window.addEventListener('load', function(){ schedule(go); }, {once: true});
})();
</script>
'''
if 'id="jw-zg3d-boot"' not in t:
    assert t.count('</body>') == 1
    t = t.replace('</body>', BOOT + '</body>')
    done.append('added the deferred loader')
else:
    done.append('loader already present')

# ---------- 3. throttle the mascot position loop (was a forced layout read every frame) ----------
old_hold = '''  (function hold(){
    requestAnimationFrame(hold);
    if(dragging||!lastDraw) return;'''
new_hold = '''  (function hold(){
    requestAnimationFrame(hold);
    /* the mascot only needs its spot re-asserted when the layout moves, not 60x a second:
       reading getComputedStyle/rects every frame kept the main thread busy for nothing */
    var hm=performance.now();
    if(hm-(hold.__t||0)<100) return;
    hold.__t=hm;
    if(dragging||!lastDraw) return;'''
if old_hold in t:
    t = t.replace(old_hold, new_hold, 1)
    done.append('mascot hold loop -> 10 Hz')
elif 'hold.__t' in t:
    done.append('mascot hold loop already throttled')
else:
    print('FAIL hold loop'); sys.exit(1)

# ---------- 4. throttle the edge-detection loop ----------
old_tick = 'function tick(){var r=b.getBoundingClientRect(),vw=document.documentElement.clientWidth||innerWidth;'
new_tick = ('function tick(){var tm=performance.now();if(tm-(tick.__t||0)<100){requestAnimationFrame(tick);return;}tick.__t=tm;'
            'var r=b.getBoundingClientRect(),vw=document.documentElement.clientWidth||innerWidth;')
if old_tick in t:
    t = t.replace(old_tick, new_tick, 1)
    done.append('mascot edge loop -> 10 Hz')
elif 'tick.__t' in t:
    done.append('mascot edge loop already throttled')
else:
    print('FAIL tick loop'); sys.exit(1)

# ---------- 5. collapse the duplicated idle frame cap in the 3D loop ----------
if os.path.exists(os.path.join(ROOT, 'zg3d.js')):
    z = open(os.path.join(ROOT, 'zg3d.js'), encoding='utf-8').read()
    cap = ('    window.__zgFrames = (window.__zgFrames || 0) + 1;\n'
           '    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;\n'
           '    lastDraw = ms;\n')
    n = z.count(cap)
    if n > 1:
        # keep the first copy, drop the repeats that were applied over each other
        z = z.replace(cap * n, cap, 1)
        open(os.path.join(ROOT, 'zg3d.js'), 'w', encoding='utf-8').write(z)
        done.append('collapsed %d duplicated frame-cap blocks to 1' % n)
    # the mount gives up after 5s without a frame and swaps in the cutout; a first-run welcome
    # card keeps the mascot hidden longer than that, so only give up when it is actually visible
    wd_old = 'setTimeout(function(){ try{ if(!window.__zgFrames && !window.__zgFallback) restoreImg(); }catch(e){} }, 5000);'
    wd_new = ('setTimeout(function(){ try{ if(!window.__zgFrames && !window.__zgFallback '
              '&& !isHidden(performance.now()/1000)) restoreImg(); }catch(e){} }, 5000);')
    z = open(os.path.join(ROOT, 'zg3d.js'), encoding='utf-8').read()
    if wd_old in z:
        z = z.replace(wd_old, wd_new, 1)
        open(os.path.join(ROOT, 'zg3d.js'), 'w', encoding='utf-8').write(z)
        done.append('mascot 3D watchdog only fires when the mascot is visible')


# ---------- 6. build40.yml: package zg3d.js with the app ----------
p = os.path.join(ROOT, '.github/workflows/build40.yml')
if os.path.exists(p):
    w = open(p, encoding='utf-8').read()
    if 'zg3d.js' not in w:
        a = "for f in index.html download.html jadwaly-sw.js manifest.webmanifest i18n.js jw-runtime.js zaghlool.png zaghlool-character.png; do"
        b = "for f in index.html download.html jadwaly-sw.js manifest.webmanifest i18n.js jw-runtime.js zg3d.js zaghlool.png zaghlool-character.png; do"
        c = "for f in index.html i18n.js jw-runtime.js jadwaly-sw.js manifest.webmanifest zaghlool.png zaghlool-character.png; do"
        d = "for f in index.html i18n.js jw-runtime.js zg3d.js jadwaly-sw.js manifest.webmanifest zaghlool.png zaghlool-character.png; do"
        assert w.count(a) == 1 and w.count(c) == 1
        w = w.replace(a, b).replace(c, d)
        g1 = '          echo "files bundled into www: $(find www -type f | wc -l)"'
        g1n = ('          if grep -q "zg3d.js" www/index.html && [ ! -f www/zg3d.js ]; then\n'
               '            echo "::error::index.html loads zg3d.js but it was not copied into www/"\n'
               '            exit 1\n'
               '          fi\n' + g1)
        assert w.count(g1) == 1
        w = w.replace(g1, g1n)
        g2 = '          sed -i "s/__JW_VERSION_CODE__/33/g" desktop/app/index.html'
        g2n = (g2 + '\n'
               '          if grep -q "zg3d.js" desktop/app/index.html && [ ! -f desktop/app/zg3d.js ]; then\n'
               '            echo "::error::index.html loads zg3d.js but it was not copied into desktop/app/"\n'
               '            exit 1\n'
               '          fi')
        assert w.count(g2) == 1
        w = w.replace(g2, g2n)
        open(p, 'w', encoding='utf-8').write(w)
        done.append('build40.yml packages zg3d.js')
    else:
        done.append('build40.yml already updated')

if t != orig:
    open(HTML, 'w', encoding='utf-8').write(t)
print('applied:', done)
print('index.html bytes:', len(t.encode()))
print('zg3d.js bytes:', os.path.getsize(os.path.join(ROOT, 'zg3d.js')) if os.path.exists(os.path.join(ROOT, 'zg3d.js')) else 0)
