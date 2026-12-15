
(function(){
  function sync(){
    var home=document.getElementById('home');
    var on=!!(home&&home.classList.contains('active'));
    document.body.classList.toggle('jw-on-home',on);
  }
  document.addEventListener('DOMContentLoaded',sync);
  sync();
  document.addEventListener('click',function(e){
    if(e.target.closest('.mobile-nav button,.sidebar button')) setTimeout(sync,120);
  });
  setInterval(sync,1200);
})();
