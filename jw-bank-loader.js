
/* بنك الأسئلة: JSON عادي جوه الصفحة، بيتقرا بJSON.parse على طول من غير أي فك ضغط. */
(function(){
  var el=document.getElementById("jw-bank-data");
  if(!el) return;
  try{
    var d=JSON.parse(el.textContent);
    window.jadwalyBank={stages:d.s,subjects:d.u,levels:d.l,items:d.q};
    try{window.dispatchEvent(new Event("jadwaly:bank-ready"))}catch(e){}
  }catch(err){ window.jadwalyBankError=String(err&&err.message||err); }
})();
