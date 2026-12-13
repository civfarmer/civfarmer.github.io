/* The side menu, on the home page (#side) and the sub-pages (.cfside): it opens after the pointer has rested on it for a
   moment, or at once for keyboard focus. When a menu link leads to another page, the menu is already open on arrival
   and stays open until the pointer moves away, so moving between pages does not close and reopen it. */
(function(){
  var KEY='cf-rail', keep=false;
  try{ var at=+sessionStorage.getItem(KEY); keep=!!at&&Date.now()-at<5000; sessionStorage.removeItem(KEY); }catch(e){}
  function init(s){
    if(s.getAttribute('data-rail')) return; s.setAttribute('data-rail','1');
    var mq=window.matchMedia(s.id==='side'?'(min-width:961px)':'(min-width:1080px)'),t=0,over=0;
    function op(){s.classList.add('rail-open','rail-was-open')} function cl(){s.classList.remove('rail-open','rail-kept')}
    function kb(a){try{return !!a&&a.matches(':focus-visible')}catch(e){return false}}
    if(keep&&mq.matches){
      /* rail-still stops the width from animating for a moment; rail-kept stops the opening animations from
         playing at all, and lasts until the menu next closes, so nothing replays once the page has settled */
      s.classList.add('rail-still','rail-kept'); op(); setTimeout(function(){s.classList.remove('rail-still')},450);
      var first=function(e){ document.removeEventListener('pointermove',first,true); if(e.pointerType==='touch') return; if(s.contains(e.target)) over=1; else if(!over) cl(); };
      document.addEventListener('pointermove',first,true);
    }
    s.addEventListener('pointerenter',function(e){if(e.pointerType==='touch'||!mq.matches)return;over=1;clearTimeout(t);t=setTimeout(op,300)});
    s.addEventListener('pointerleave',function(e){if(e.pointerType==='touch')return;over=0;clearTimeout(t);var a=document.activeElement;if(!(s.contains(a)&&kb(a)))cl()});
    s.addEventListener('focusin',function(e){if(mq.matches&&kb(e.target))op()});
    s.addEventListener('focusout',function(e){if(!s.contains(e.relatedTarget)&&!over)cl()});
    s.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a[href]');
      if(!a||a.target==='_blank'||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
      if(!mq.matches||!s.classList.contains('rail-open')) return;
      if(a.origin===location.origin&&a.pathname===location.pathname) return;   /* a view on this same page */
      try{sessionStorage.setItem(KEY,String(Date.now()))}catch(x){}
    });
  }
  function find(){var s=document.querySelector('#side,.cfside'); if(s){init(s);return true} return false}
  if(!find()){
    var mo=null; try{ mo=new MutationObserver(function(){ if(find()) mo.disconnect(); }); mo.observe(document.documentElement,{childList:true,subtree:true}); }catch(e){}
    document.addEventListener('DOMContentLoaded',function(){ find(); if(mo) mo.disconnect(); });
  }
})();
