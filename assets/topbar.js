/* Phones and tablets: one top bar on every section page, the same as the home page's, with the animated portrait mark beside the name.
   Left: the mark (links to the contact card) and the name (links home). Right: language, CV, light or dark, menu.
   The page's own older header rows are hidden at these widths by chrome.css; this bar takes their place. No network calls. */
(function(){
  var d=document, R=d.documentElement;
  if(R.classList.contains('embed')) return;            /* a page shown inside a lightbox carries no site chrome */
  R.classList.add('cfbar-on');                       /* set before first paint, so the old rows never flash */
  var MOON='M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z';
  function el(t,c){ var e=d.createElement(t); if(c) e.className=c; return e; }
  function build(){
    var side=d.querySelector('.cfside');
    if(!side||!d.body){ R.classList.remove('cfbar-on'); return; }
    if(d.querySelector('.cfbar')) return;
    var lang=(R.getAttribute('lang')||'en').slice(0,2);
    var bar=el('header','cfbar');

    /* the mark: the same animated code-and-portrait as the desktop menu; a plain portrait where a page has none */
    var who=el('div','cfbar-who'), qr=side.querySelector('.railqr'), face=side.querySelector('.cfbrand img'), mark=null;
    if(qr){ mark=qr.cloneNode(true); }
    else if(face){ mark=el('a','cfbar-face'); mark.href='https://civfarmer.com/CV/'; mark.target='_blank'; mark.rel='noopener';
      mark.setAttribute('aria-label','Christopher Farmer, contact card'); var im=el('img'); im.src=face.getAttribute('src'); im.alt=''; mark.appendChild(im); }
    if(mark){ var box=el('span','cfbar-mark'); box.appendChild(mark); who.appendChild(box); }

    var first=side.querySelector('nav a[href]'), nm=side.querySelector('.cfbrand .nm');
    var name=el('a','cfbar-nm'); name.href=first?first.getAttribute('href').replace(/#.*$/,''):'/';
    name.textContent='Christopher Farmer'; /* the phone top bar shows the short name; the full name stays in the menu */
    name.setAttribute('aria-label','Christopher Farmer, '+({fr:'accueil',de:'Startseite'}[lang]||'home'));
    who.appendChild(name); bar.appendChild(who);

    var acts=el('div','cfbar-acts');
    var dd=d.querySelector('.langdd.sub'), gap=null;
    if(dd){ gap=el('span','cfbar-lang'); acts.appendChild(gap); }
    var cvsrc=side.querySelector('.cfcv');
    if(cvsrc){ var cv=el('a','cfbar-btn cfbar-cv'); cv.href=cvsrc.getAttribute('href'); cv.target='_blank'; cv.rel='noopener'; cv.textContent='CV';
      cv.setAttribute('aria-label',({fr:'Ouvrir le CV',de:'Lebenslauf öffnen'}[lang]||'Open CV')); acts.appendChild(cv); }
    var th=el('button','cfbar-btn'); th.type='button';
    var tl=(side.querySelector('.cftheme')||{getAttribute:function(){return null;}}).getAttribute('aria-label')||'Toggle theme';
    th.title=tl; th.setAttribute('aria-label',tl);
    th.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="'+MOON+'"/></svg>';
    th.addEventListener('click',function(){ var t=d.getElementById('theme'); if(t){ t.click(); return; }
      var n=R.getAttribute('data-theme')==='light'?'dark':'light'; R.setAttribute('data-theme',n); try{ localStorage.setItem('cf-theme',n); }catch(e){} });
    acts.appendChild(th);

    /* the menu button drives whichever drawer the page already has; pages without one get a plain drawer here */
    var mb=el('button','cfbar-btn cfbar-menu'); mb.type='button'; mb.setAttribute('aria-label',({de:'Menü'}[lang]||'Menu')); mb.setAttribute('aria-expanded','false');
    mb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    var old=d.getElementById('cfburger')||d.getElementById('bfmenu'), scrim=null;
    function sync(){ mb.setAttribute('aria-expanded',side.classList.contains('open')?'true':'false'); }
    function own(o){ side.classList.toggle('open',o); scrim.classList.toggle('on',o); d.body.style.overflow=o?'hidden':''; sync(); }
    if(!old){ R.classList.add('cfbar-own'); scrim=el('div','cfbar-scrim'); d.body.appendChild(scrim);
      scrim.addEventListener('click',function(){ own(false); });
      d.addEventListener('keydown',function(e){ if(e.key==='Escape'&&side.classList.contains('open')) own(false); });
      side.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('a')) own(false); });
      window.addEventListener('resize',function(){ if(window.innerWidth>=1080&&side.classList.contains('open')) own(false); }); }
    mb.addEventListener('click',function(){ if(old){ old.click(); sync(); } else own(!side.classList.contains('open')); });
    try{ new MutationObserver(sync).observe(side,{attributes:true,attributeFilter:['class']}); }catch(e){}
    acts.appendChild(mb); bar.appendChild(acts);
    d.body.insertBefore(bar,d.body.firstChild);

    /* the language menu stays where it is in the page and is placed into the gap left for it in the bar */
    function fit(){ if(!dd||!gap) return; var w=dd.offsetWidth; if(w) gap.style.width=w+'px';
      var g=gap.getBoundingClientRect(); if(g.width) R.style.setProperty('--cfbar-lang-right',Math.max(0,Math.round(R.clientWidth-g.right))+'px'); }
    fit(); window.addEventListener('resize',fit); window.addEventListener('load',fit); setTimeout(fit,600);
    if(window.__cfThemeIcon) try{ window.__cfThemeIcon(); }catch(e){}
    else window.addEventListener('load',function(){ if(window.__cfThemeIcon) try{ window.__cfThemeIcon(); }catch(e){} });
  }
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded',build); else build();
})();
/* winter (1 December to 31 January): pages without the snow still get the frost on the name and headings */
(function(){ var m=new Date().getMonth(); if(!(m===11||m===0||/[?&]snow=(1|fast)\b/.test(location.search))) return;
  if(document.querySelector('script[src*="snow.js"]')) return;
  var s=document.createElement('script'); s.src='/assets/snow.js'; s.defer=true; s.setAttribute('data-frost-only','1'); document.head.appendChild(s); })();
