(function(){try{
  try{localStorage.setItem("jadwaly_zaghlool_hidden","0")}catch(e){}
  try{localStorage.removeItem("jadwaly_zaghlool_position_v3")}catch(e){}
  var b=document.getElementById("zaghloolFloat"); if(b) b.classList.remove("mascot-hidden");
  try{
    var raw=localStorage.getItem("jadwaly_zaghlool_pos2");
    if(raw){ var p=JSON.parse(raw), vw=document.documentElement.clientWidth||innerWidth, vh=innerHeight;
      var n=document.querySelector(".mobile-nav"); var navTop=n?n.getBoundingClientRect().top:vh;
      if(!p||typeof p.x!=="number"||typeof p.y!=="number"||p.x<-8||p.y<-8||p.x>vw-20||p.y>navTop-20){ localStorage.removeItem("jadwaly_zaghlool_pos2"); }
    }
  }catch(e){}
  setInterval(function(){try{
    var sheet=document.getElementById("jwAcctSheet"), panel=document.getElementById("jadwalyCloudPanel");
    function vis(el){ if(!el) return false; var r=el.getBoundingClientRect(), st=getComputedStyle(el); return r.width>0&&r.height>0&&st.display!=="none"&&st.visibility!=="hidden"&&parseFloat(st.opacity||"1")>0.05; }
    if(document.body.classList.contains("auth-open") && !vis(sheet) && !vis(panel)) document.body.classList.remove("auth-open");
  }catch(e){}},1500);
}catch(e){}})();