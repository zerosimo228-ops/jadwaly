
// Jadwaly Plus — page transitions.
// The app is tab-based, not a stack, so there is no "back" to animate.
// Three styles only, chosen by where you are going, all under 200ms:
//   tab -> tab        fade + a 6px lift   (150ms)
//   back to home      fade + settle down  (160ms)
//   open a panel/sheet  a slight push in   (180ms)
// Nothing runs on first paint, nothing re-runs for the tab you are already on,
// and prefers-reduced-motion turns all of it into an instant swap.
(function () {
  var DUR = { lift: 150, settle: 160 };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  var css =
    '@keyframes jwTrLift{from{opacity:0;transform:translate3d(0,6px,0)}to{opacity:1;transform:translate3d(0,0,0)}}' +
    '@keyframes jwTrSettle{from{opacity:0;transform:translate3d(0,-5px,0)}to{opacity:1;transform:translate3d(0,0,0)}}' +
    '@keyframes jwTrPush{from{opacity:0;transform:translate(-50%,-50%) scale(.985)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}' +
    'section.tab.jw-tr-lift{animation:jwTrLift .15s cubic-bezier(.2,.8,.2,1) both}' +
    'section.tab.jw-tr-settle{animation:jwTrSettle .16s cubic-bezier(.2,.8,.2,1) both}' +
    '#jadwalyCloudPanel.show{animation:jwTrPush .18s cubic-bezier(.2,.8,.2,1) both}' +
    '.modal-backdrop.show{animation:jwTrLift .18s cubic-bezier(.2,.8,.2,1) both}' +
    '@media (prefers-reduced-motion: reduce){section.tab.jw-tr-lift,section.tab.jw-tr-settle,#jadwalyCloudPanel.show,.modal-backdrop.show{animation:none!important}}';

  var style = document.createElement('style');
  style.id = 'jwTrCss';
  style.textContent = css;
  document.head.appendChild(style);

  function motionOK() {
    return !(reduce && reduce.matches);
  }

  var sections = [].slice.call(document.querySelectorAll('section.tab'));
  if (!sections.length) return;

  var current = (document.querySelector('section.tab.active') || {}).id || '';
  var booted = false;

  function play(section) {
    if (!section || !motionOK()) return;
    var style = section.id === 'home' ? 'settle' : 'lift';
    var cls = 'jw-tr-' + style;
    section.classList.remove('jw-tr-lift', 'jw-tr-settle');
    // force a reflow so the same class can animate again if it comes back
    void section.offsetWidth;
    section.classList.add(cls);
    clearTimeout(section._jwTr);
    section._jwTr = setTimeout(function () {
      section.classList.remove(cls);
    }, DUR[style] + 40);
  }

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var el = records[i].target;
      if (!el.classList || !el.classList.contains('tab') || !el.classList.contains('active')) continue;
      if (el.id === current) continue; // already here: restoring a tab is not movement
      var previous = current;
      current = el.id;
      if (!booted) continue; // first paint is not a transition
      if (previous === el.id) continue;
      play(el);
    }
  });

  sections.forEach(function (s) {
    observer.observe(s, { attributes: true, attributeFilter: ['class'] });
  });

  // the first activation the app performs on load is not a transition
  setTimeout(function () {
    booted = true;
    current = (document.querySelector('section.tab.active') || {}).id || current;
  }, 700);
})();

