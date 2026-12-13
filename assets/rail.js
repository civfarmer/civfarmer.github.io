/* Sub-page menu: opens after the pointer has rested on it for a moment, or at once for keyboard focus. */
(function(){
  function start(){
    var s=document.querySelector('.cfside'); if(!s||s.getAttribute('data-rail')) return; s.setAttribute('data-rail','1');
    var mq=window.matchMedia('(min-width:1080px)'),t=0,over=0;
    function op(){s.classList.add('rail-open','rail-was-open')} function cl(){s.classList.remove('rail-open')}
    function kb(a){try{return !!a&&a.matches(':focus-visible')}catch(e){return false}}
    s.addEventListener('pointerenter',function(e){if(e.pointerType==='touch'||!mq.matches)return;over=1;clearTimeout(t);t=setTimeout(op,300)});
    s.addEventListener('pointerleave',function(e){if(e.pointerType==='touch')return;over=0;clearTimeout(t);var a=document.activeElement;if(!(s.contains(a)&&kb(a)))cl()});
    s.addEventListener('focusin',function(e){if(mq.matches&&kb(e.target))op()});
    s.addEventListener('focusout',function(e){if(!s.contains(e.relatedTarget)&&!over)cl()});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
