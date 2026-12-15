
(function(){
  var doc=document;
  var ICONS={
    home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/>',
    lessons:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    study:'<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M7.5 12l2.6 2.6L16 9"/>',
    planner:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    printStudioPage:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v4H7z"/>',
    subjects:'<path d="M4 5.5A2 2 0 0 1 6 3.5h11a2 2 0 0 1 2 2V20H6a2 2 0 0 1-2-2z"/><path d="M8 8h7M8 12h7"/>',
    exams:'<path d="M15.5 4.5l4 4-9.5 9.5-4.5.5.5-4.5z"/><path d="M4 20h16"/>',
    grades:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/>',
    tools:'<path d="M14.5 6.5a4 4 0 0 0 5 5L9 22l-4-4z"/><path d="M4 4l4 4"/>',
    notes:'<path d="M6 3.5h9l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14.5 3.5V8H19"/><path d="M8.5 13h7M8.5 16.5h5"/>',
    helpGuide:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1 1-1.1 1.8v.3"/><path d="M12 17.2v.1"/>',
    download:'<path d="M12 3.5v11"/><path d="M8 11l4 4 4-4"/><path d="M4.5 20h15"/>',
    settings:'<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.4-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4 1.7 1.7 0 0 0-1.6 0z"/>'
  };
  function paint(){
    Array.prototype.forEach.call(document.querySelectorAll('.sidebar .nav button[data-tab]'),function(b){
      if(b.dataset.svg==='1') return;
      var ico=b.querySelector('.ico'); if(!ico) return;
      var d=ICONS[b.dataset.tab]; if(!d) return;
      ico.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
      ico.style.fontSize='0';
      b.dataset.svg='1';
    });
    var note=document.querySelector('.side-note b');
    if(note) note.textContent=note.textContent.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,'').trim();
    var mark=document.querySelector('.brand-mark');
    if(mark&&mark.dataset.svg!=='1'){ mark.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.4 5.9 5.9 2.4-5.9 2.4L12 19.6l-2.4-5.9L3.7 11.3l5.9-2.4z"/></svg>'; mark.dataset.svg='1'; }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paint); else paint();
  setTimeout(paint,400); setTimeout(paint,1200);
})();
