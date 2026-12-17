#!/usr/bin/env python3
# Adds the library entry points to index.html. Idempotent; fails loudly if an
# anchor is missing or ambiguous.
import sys, io

P = sys.argv[1] if len(sys.argv) > 1 else '.'
path = P.rstrip('/') + '/index.html'
c = io.open(path, encoding='utf-8').read()
before = len(c)
done = []

def sub(anchor, addition, label, after=True):
    global c
    if addition in c:
        done.append(label + ' (already there)')
        return
    n = c.count(anchor)
    if n != 1:
        print('FAIL', label, 'anchor count', n)
        sys.exit(1)
    c = c.replace(anchor, (anchor + addition) if after else (addition + anchor), 1)
    done.append(label)

NAV_TOOLS = '    <button data-tab="tools"><span class="ico">🧰</span>الأدوات والنسخ الاحتياطي</button>'
NAV_LIB = '\n    <button type="button" onclick="location.href=\'./library.html\'"><span class="ico">📚</span>المكتبة</button>'

HOME_ANCHOR = '    <div class="panel" id="zaghloolPanel">'
HOME_LIB = (
    '    <div class="panel jw-lib-card" id="homeLibraryCard">\n'
    '      <div class="panel-head"><div><h2>المكتبة 📚</h2>'
    '<p>النماذج الاسترشادية وامتحانات السنين اللي فاتت والكتب والملخصات، كلها في مكان واحد وتفتح من غير حساب.</p></div>'
    '<button class="secondary" type="button" onclick="location.href=\'./library.html\'">افتح المكتبة</button></div>\n'
    '    </div>\n'
)

MORE_GRID = '  <div class="more-menu-grid">'
MORE_LIB = '\n    <button type="button" onclick="location.href=\'./library.html\'"><span>📚</span>المكتبة</button>'

HEAD_CLOSE = '</head>'
STYLE = (
    '<style id="jw-library-css">\n'
    '.jw-lib-card .panel-head{margin-bottom:0;align-items:center}\n'
    '.jw-lib-card .panel-head p{margin:6px 0 0}\n'
    '@media(max-width:650px){.jw-lib-card .panel-head{flex-direction:column;align-items:stretch;gap:10px}'
    '.jw-lib-card .panel-head button{width:100%}}\n'
    '</style>\n'
)

sub(NAV_TOOLS, NAV_LIB, 'sidebar nav link')
sub(HOME_ANCHOR, HOME_LIB, 'home card', after=False)
sub(MORE_GRID, MORE_LIB, 'mobile more menu')
sub(HEAD_CLOSE, STYLE, 'style block', after=False)

io.open(path, 'w', encoding='utf-8').write(c)
print('applied:', ', '.join(done))
print('bytes', before, '->', len(c))
