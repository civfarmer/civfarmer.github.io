/* Briefings: menu, motion, small interactive panels and the lake scene. No network calls. */
(function(){
  var D=document, root=D.documentElement;
  var LIVE=false; try{ LIVE=(D.currentScript&&D.currentScript.dataset.sky)==='live'; }catch(e){}
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(t,c,h){ var e=D.createElement(t); if(c) e.className=c; if(h!=null) e.innerHTML=h; return e; }
  function seen(node,fn,th){ if(!('IntersectionObserver' in window)){ fn(); return; }
    var io=new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ io.disconnect(); fn(); } }); },{threshold:th||0.25}); io.observe(node); }

  /* ---- slide-in menu on phones ---- */
  function menu(){
    var side=D.querySelector('.cfside'), btn=D.getElementById('bfmenu'); if(!side||!btn) return;
    var scrim=el('div','bf-scrim'); D.body.appendChild(scrim);
    var x=el('button','bf-close','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>');
    x.type='button'; x.setAttribute('aria-label','Close menu'); side.appendChild(x);
    function set(o){ side.classList.toggle('open',o); scrim.classList.toggle('on',o); btn.setAttribute('aria-expanded',o?'true':'false'); D.body.style.overflow=o?'hidden':''; if(o) x.focus(); }
    btn.addEventListener('click',function(){ set(!side.classList.contains('open')); });
    scrim.addEventListener('click',function(){ set(false); }); x.addEventListener('click',function(){ set(false); btn.focus(); });
    D.addEventListener('keydown',function(e){ if(e.key==='Escape') set(false); });
    window.addEventListener('resize',function(){ if(window.innerWidth>=1080) set(false); });
  }

  /* ---- reading progress and reveal ---- */
  function motion(){
    var art=D.querySelector('article.paper'); if(!art) return;
    if(!D.body.classList.contains('bf-index')){
      var bar=el('div','bf-progress'); D.body.appendChild(bar);
      var tick=function(){ var r=art.getBoundingClientRect(), tot=r.height-window.innerHeight*0.6; var p=tot>0?Math.min(1,Math.max(0,-r.top/tot)):0; bar.style.width=(p*100)+'%'; };
      window.addEventListener('scroll',tick,{passive:true}); window.addEventListener('resize',tick); tick();
    }
    if(still||!('IntersectionObserver' in window)) return;
    root.classList.add('bf-anim');
    var kids=[].slice.call(art.children).concat([].slice.call(art.querySelectorAll('.blist>li')));
    var io=new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ x.target.classList.add('in'); io.unobserve(x.target); } }); },{rootMargin:'0px 0px -8% 0px'});
    kids.forEach(function(k,i){ if(k.tagName==='SCRIPT') return; var r=k.getBoundingClientRect(); if(r.top<window.innerHeight*0.92) return;
      k.classList.add('rv'); if(k.parentNode.classList.contains('blist')) k.style.transitionDelay=(i%4*70)+'ms'; io.observe(k); });
  }

  /* ---- dated rows: mark what applies today ---- */
  function rows(){ var now=new Date();
    D.querySelectorAll('table.tt tr[data-d]').forEach(function(tr){ tr.classList.add(new Date(tr.getAttribute('data-d'))<=now?'now':'soon'); }); }

  /* ---- panels ---- */
  var LG=(document.documentElement.lang||'en').slice(0,2), LOC={fr:'fr-CH',de:'de-CH'}[LG]||'en-GB';
  var TX={fr:{'In numbers':'En chiffres','The timetable at a glance':'Le calendrier en un coup d\u2019\u0153il','Today':'Aujourd\u2019hui','applies now':'s\u2019applique d\u00e9j\u00e0','today':'aujourd\u2019hui','still to come':'\u00e0 venir'},
          de:{'In numbers':'In Zahlen','The timetable at a glance':'Der Zeitplan im \u00dcberblick','Today':'Heute','applies now':'gilt bereits','today':'heute','still to come':'noch ausstehend'}};
  function tx(k){ return (TX[LG]&&TX[LG][k])||k; }
  var V={};
  V.stats=function(box){
    var items=JSON.parse(box.getAttribute('data-items')); box.appendChild(el('p','vh',box.getAttribute('data-title')||tx('In numbers')));
    var g=el('div','stats'); box.appendChild(g);
    items.forEach(function(it){ var t=el('div','stat-t'); var b=el('b',null,'0'); t.appendChild(b); t.appendChild(el('span',null,it.l)); if(it.s) t.appendChild(el('i',null,it.s)); g.appendChild(t);
      var fmt=function(v){ return (it.d?v.toFixed(it.d):Math.round(v).toLocaleString(LOC))+(it.u||''); };
      if(still){ b.textContent=fmt(it.n); return; }
      seen(t,function(){ var t0=null,dur=1300; (function f(ts){ if(!t0) t0=ts; var p=Math.min(1,(ts-t0)/dur), e=1-Math.pow(1-p,3); b.textContent=fmt(it.n*e); if(p<1) requestAnimationFrame(f); })(performance.now()); });
    });
    if(box.getAttribute('data-foot')) box.appendChild(el('p','vf',box.getAttribute('data-foot')));
  };
  V.timeline=function(box){
    var items=JSON.parse(box.getAttribute('data-items')), now=new Date(), n=0, placed=false;
    box.appendChild(el('p','vh',tx('The timetable at a glance')));
    var ol=el('ol','tl');
    items.forEach(function(it){ var past=new Date(it.d)<=now;
      if(!past&&!placed){ placed=true; var td=el('li','today','<b>'+tx('Today')+'</b>'+now.toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'})); ol.appendChild(td); }
      if(past) n++; var k=it.t.lastIndexOf(' '); ol.appendChild(el('li',past?'now':'', '<b>'+it.t.slice(0,k)+' <span>'+it.t.slice(k+1)+'</span></b>'+it.l)); });
    box.appendChild(ol); ol.style.gridTemplateColumns='repeat('+ol.children.length+',minmax(0,1fr))';
    if(window.innerWidth<=760) ol.style.gridTemplateColumns='1fr';
    window.addEventListener('resize',function(){ ol.style.gridTemplateColumns=window.innerWidth<=760?'1fr':'repeat('+ol.children.length+',minmax(0,1fr))'; });
    box.appendChild(el('div','tlk','<span class="a">'+tx('applies now')+'</span><span class="c">'+tx('today')+'</span><span>'+tx('still to come')+'</span>'));
    var go=function(){ ol.classList.add('go'); [].forEach.call(ol.children,function(li,i){ li.style.transitionDelay=(still?0:i*110)+'ms'; });
      ol.style.setProperty('--done',(placed?((n+0.02)/ol.children.length*100):100)+'%'); };
    if(still) go(); else seen(ol,go,0.3);
  };
  V.routes=function(box){
    box.appendChild(el('p','vh','Which route reaches you?'));
    var opts=[['We sell or supply an AI system or model to customers in the EU','Article 2(1)(a): you are a provider placing it on the EU market'],
              ['What our system produces is used in the EU','Article 2(1)(c): the output route'],
              ['We import, distribute or build AI into a product sold in the EU','Article 2(1)(d) and (e): the supply chain']];
    var g=el('div','opts'), res=el('div','res','Tick what is true of your company.'); res.setAttribute('aria-live','polite'); var touched=false;
    opts.forEach(function(o){ var b=el('button',null,'<span>'+o[0]+'</span>'); b.type='button'; b.setAttribute('aria-pressed','false');
      b.addEventListener('click',function(){ touched=true; b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true'); upd(); }); g.appendChild(b); });
    function upd(){ var on=[]; [].forEach.call(g.children,function(b,i){ if(b.getAttribute('aria-pressed')==='true') on.push(opts[i][1]); });
      if(on.length){ res.className='res yes'; res.innerHTML='<b>Within the Act on these answers.</b><ul><li>'+on.join('</li><li>')+'</li></ul>'; }
      else { res.className='res'+(touched?' no':''); res.innerHTML=touched?'<b>None of the three routes on these answers.</b> Check the exclusions, and expect EU customers to ask anyway.':'Tick what is true of your company.'; } }
    box.appendChild(g); box.appendChild(res); box.appendChild(el('p','vf','A rough guide to Article 2. It does not settle your role or risk tier, and it is not a legal test.'));
  };
  V.loops=function(box){
    box.appendChild(el('p','vh','Three ways to place the person'));
    var g=el('div','loops');
    [['in','In the loop','The output waits for a yes.',true],['on','On the loop','It acts. A person watches and can stop it.',true],['out','Out of the loop','It acts. Nobody reviews each one.',false]].forEach(function(x){
      var c=el('div','loop '+x[0]); c.appendChild(el('h4',null,x[1]));
      c.appendChild(el('div','trk','<span class="nd ai">AI</span>'+(x[3]?'<span class="nd hu" title="Person">P</span>':'')+'<span class="nd fx" title="Effect">FX</span><span class="dot"></span>'));
      c.appendChild(el('p',null,x[2])); g.appendChild(c); });
    box.appendChild(g); box.appendChild(el('p','vf','AI is the system, P is the person, FX is the effect in the world.'));
  };
  V.fifty=function(box){
    box.appendChild(el('p','vh','Try the three ownership tests'));
    var sl=el('div','sl'), a=mk('Listed person A owns',25), b=mk('Listed person B owns',25);
    function mk(t,v){ var l=el('label',null,'<span>'+t+'</span>'), o=el('output',null,v+'%'), i=el('input'); i.type='range'; i.min=0; i.max=100; i.step=5; i.value=v; l.appendChild(o); l.appendChild(i); sl.appendChild(l); return {i:i,o:o}; }
    var bar=el('div','bar','<i class="a"></i><i class="b"></i>'), ver=el('div','ver'); ver.setAttribute('aria-live','polite');
    var cards=['United States','European Union','United Kingdom'].map(function(n){ var d=el('div',null,'<h4>'+n+'</h4><b></b><span></span>'); ver.appendChild(d); return d; });
    function put(d,hit,t,s){ d.className=hit?'hit':'miss'; d.children[1].textContent=t; d.children[2].textContent=s; }
    function upd(src){ var x=+a.i.value, y=+b.i.value; if(x+y>100){ if(src===a.i){ y=100-x; b.i.value=y; } else { x=100-y; a.i.value=x; } }
      a.o.textContent=x+'%'; b.o.textContent=y+'%'; bar.children[0].style.width=x+'%'; bar.children[1].style.width=y+'%';
      var tot=x+y, top=Math.max(x,y);
      put(cards[0],tot>=50,tot>=50?'Blocked':'Not blocked by the rule','Stakes added together: '+tot+'%. Test: 50% or more.');
      put(cards[1],tot>=50,tot>=50?'Treated as owned':'Ownership test not met','Stakes added together: '+tot+'%. Test: 50% or more.');
      put(cards[2],top>50,top>50?'Owned':'Ownership test not met','Largest single stake: '+top+'%. Test: more than 50%.'); }
    a.i.addEventListener('input',function(){ upd(a.i); }); b.i.addEventListener('input',function(){ upd(b.i); });
    box.appendChild(sl); box.appendChild(bar); box.appendChild(ver); upd();
    box.appendChild(el('p','vf','Ownership tests only. In the EU and the UK control is a separate test and can catch a company at any percentage. The UK adds stakes together only where the holders act under a joint arrangement.'));
  };
  V.tia=function(box){
    box.appendChild(el('p','vh','Do you need one? Two questions'));
    var st=el('div'); st.setAttribute('aria-live','polite'); box.appendChild(st);
    function ask(n,q,yes,no){ st.innerHTML=''; st.appendChild(el('span','step','Question '+n+' of 2')); st.appendChild(el('p','q',q));
      var yn=el('div','yn'), y=el('button',null,'Yes'), o=el('button',null,'No'); y.type=o.type='button'; y.onclick=yes; o.onclick=no; yn.appendChild(y); yn.appendChild(o); st.appendChild(yn); }
    function end(cls,h){ st.innerHTML=''; var r=el('div','res '+cls,h); st.appendChild(r); var yn=el('div','yn'), b=el('button','again','Start again'); b.type='button'; b.onclick=q1; yn.appendChild(b); st.appendChild(yn); }
    function q1(){ ask(1,'Does an adequacy decision cover the destination and this recipient?',
      function(){ end('yes','<b>No transfer impact assessment is required.</b> Keep a note of the adequacy decision you relied on, and watch for changes to it.'); }, q2); }
    function q2(){ ask(2,'Are you relying on standard contractual clauses, binding corporate rules or another Article 46 safeguard?',
      function(){ end('no','<b>A transfer impact assessment is required</b> before the transfer starts, and it should be kept under review.'); },
      function(){ end('','<b>That leaves the Article 49 exceptions.</b> No assessment of this kind is needed, but the exceptions are narrow and do not suit routine transfers.'); }); }
    q1(); box.appendChild(el('p','vf','The general EU rule, not advice on a particular transfer.'));
  };
  function panels(){ D.querySelectorAll('.viz[data-viz]').forEach(function(b){ try{ var f=V[b.getAttribute('data-viz')]; if(f) f(b); }catch(e){ b.innerHTML=''; } }); }

  /* ---- Geneva from the water: Mont Blanc, the Saleve, the quay, the Jet d'Eau, a paddle steamer ---- */
  function sky(live){
    var cvs=el('canvas','bf-sky'); cvs.setAttribute('aria-hidden','true'); D.body.appendChild(cvs);
    /* aircraft crossing the upper sky, where the page is otherwise empty; none when motion is reduced */
    if(live&&!still){ var air=el('div','bf-air'); air.setAttribute('aria-hidden','true');
      air.innerHTML='<div class="bf-plane a"><span class="trail"></span><svg viewBox="0 0 64 24" aria-hidden="true"><path d="M2 13.2 40 11c3-.2 12-.3 17 .6 3 .5 5 1.300 5 2.100s-2 1.500-5 1.900c-5 .7-14 .5-17 .3L26 15l-9 7h-4l5-7.400-9-.6-3 3H3l1.500-4L3 9h3l3 3 9-.5L13 4h4l10 7.200"/></svg></div><div class="bf-plane b"><span class="trail"></span><svg viewBox="0 0 64 24" aria-hidden="true"><path d="M2 13.2 40 11c3-.2 12-.3 17 .6 3 .5 5 1.300 5 2.100s-2 1.500-5 1.900c-5 .7-14 .5-17 .3L26 15l-9 7h-4l5-7.400-9-.6-3 3H3l1.500-4L3 9h3l3 3 9-.5L13 4h4l10 7.200"/></svg></div><div class="bf-plane c"><span class="trail"></span><svg viewBox="0 0 64 24" aria-hidden="true"><path d="M2 13.2 40 11c3-.2 12-.3 17 .6 3 .5 5 1.300 5 2.100s-2 1.500-5 1.900c-5 .7-14 .5-17 .3L26 15l-9 7h-4l5-7.400-9-.6-3 3H3l1.500-4L3 9h3l3 3 9-.5L13 4h4l10 7.200"/></svg></div><div class="bf-plane d"><span class="trail"></span><svg viewBox="0 0 64 24" aria-hidden="true"><path d="M2 13.2 40 11c3-.2 12-.3 17 .6 3 .5 5 1.300 5 2.100s-2 1.500-5 1.900c-5 .7-14 .5-17 .3L26 15l-9 7h-4l5-7.400-9-.6-3 3H3l1.500-4L3 9h3l3 3 9-.5L13 4h4l10 7.200"/></svg></div>';
      /* in December and January the first aircraft is Father Christmas in his sleigh, with a trail of gold */
      var mo=new Date().getMonth(); if(mo===11||mo===0||/[?&]snow=(1|fast)\b/.test(location.search)){ var pa=air.querySelector('.bf-plane.a'); if(pa){ pa.classList.add('sleigh'); var ps=pa.querySelector('svg'); if(ps) ps.outerHTML='<svg class="sl" viewBox="0 0 214 44" aria-hidden="true"><defs><symbol id="cfrd" viewBox="0 0 24 20" width="24" height="20" overflow="visible"><g><ellipse cx="10" cy="10" rx="7.2" ry="3.3"/><path d="M15.5 8.6 18.6 4.6 21.8 5 21.6 7.2 18.9 8.2 16.6 11.4z"/><path d="M3.4 9.2 1.2 8.1 3 10.6z"/><g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"><path d="M19.2 4.8 17.6 1.2M17.9 2.4 16 2.1M19.4 4.6 21.6 1.4M20.6 2.8 22.6 2.6"/><g><path d="M6 12 3.4 16.4 1.8 16.6M8.4 12.4 7 17.6"/><animateTransform attributeName="transform" type="rotate" values="24 7 12;-22 7 12;24 7 12" dur=".42s" begin="0s" repeatCount="indefinite"/></g><g><path d="M13.4 12.2 15.2 16.6 17 17M15 11.6 17.8 15.6"/><animateTransform attributeName="transform" type="rotate" values="-34 14 12;26 14 12;-34 14 12" dur=".42s" begin="0s" repeatCount="indefinite"/></g></g><animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur=".42s" begin="0s" repeatCount="indefinite"/></g></symbol><symbol id="cfrd2" viewBox="0 0 24 20" width="24" height="20" overflow="visible"><g><ellipse cx="10" cy="10" rx="7.2" ry="3.3"/><path d="M15.5 8.6 18.6 4.6 21.8 5 21.6 7.2 18.9 8.2 16.6 11.4z"/><path d="M3.4 9.2 1.2 8.1 3 10.6z"/><g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"><path d="M19.2 4.8 17.6 1.2M17.9 2.4 16 2.1M19.4 4.6 21.6 1.4M20.6 2.8 22.6 2.6"/><g><path d="M6 12 3.4 16.4 1.8 16.6M8.4 12.4 7 17.6"/><animateTransform attributeName="transform" type="rotate" values="24 7 12;-22 7 12;24 7 12" dur=".42s" begin="-.21s" repeatCount="indefinite"/></g><g><path d="M13.4 12.2 15.2 16.6 17 17M15 11.6 17.8 15.6"/><animateTransform attributeName="transform" type="rotate" values="-34 14 12;26 14 12;-34 14 12" dur=".42s" begin="-.21s" repeatCount="indefinite"/></g></g><animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur=".42s" begin="-.21s" repeatCount="indefinite"/></g></symbol></defs><g fill="none" stroke="currentColor" stroke-width=".9" opacity=".8"><path d="M60 22 C100 23 150 22 205 20"/><path d="M60 24 C100 27 150 27 200 25"/></g><g fill="currentColor"><use href="#cfrd2" transform="translate(84 13) scale(0.92)" opacity=".7"/><use href="#cfrd" transform="translate(110 13) scale(0.92)" opacity=".7"/><use href="#cfrd2" transform="translate(136 13) scale(0.92)" opacity=".7"/><use href="#cfrd" transform="translate(162 13) scale(0.92)" opacity=".7"/><use href="#cfrd" transform="translate(78 17) scale(1)"/><use href="#cfrd2" transform="translate(104 17) scale(1)"/><use href="#cfrd" transform="translate(130 17) scale(1)"/><use href="#cfrd2" transform="translate(156 17) scale(1)"/><use href="#cfrd" transform="translate(186 14) scale(1.02)"/></g><circle cx="208.3" cy="20.2" r="1.5" fill="#e0483d"/><ellipse cx="22" cy="17" rx="9" ry="6.5" fill="#8a6a3c"/><path d="M17 12.5c3-2 7-2 10 0" stroke="#d4b24c" stroke-width="1" fill="none"/><path d="M30 22 C30 13 35 10.5 41 11.5 L44 22z" fill="#b8322a"/><g><path d="M44.5 14.5 C50 10 55 7.5 60 7.8 C64 8 66 10 69 9" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><path d="M69 9 l1.6-1.6 .4 2.2 2-.6-1.4 1.6 1.2 1.6-2-.2-.8 2-.6-2.2-2 .2 1.6-1.4z" fill="#d4b24c" opacity="0"><animate attributeName="opacity" values="0;0;1;0;1;0;0" keyTimes="0;.74;.77;.81;.86;.9;1" dur="5.5s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="rotate" values="0 44.5 14.5;0 44.5 14.5;-32 44.5 14.5;12 44.5 14.5;-32 44.5 14.5;12 44.5 14.5;0 44.5 14.5" keyTimes="0;.7;.75;.79;.84;.88;1" dur="5.5s" repeatCount="indefinite"/></g><circle cx="41.5" cy="9" r="3" fill="#efd2b4"/><path d="M38.8 9.6c0 3 1.6 5 3.4 5s2.6-2 2.6-4.4z" fill="#f4f4f4"/><path d="M38.4 7.6 45 7 41 1.6z" fill="#b8322a"/><circle cx="40.6" cy="1.6" r="1.2" fill="#f4f4f4"/><path d="M38.2 7.6h6.9" stroke="#f4f4f4" stroke-width="1.3"/><path d="M8 32 C7 24 12 21 18 21.6 L50 21.6 C56 21.6 58 17 62 15.4 L64 17.2 C60.5 20.5 61 28.5 53 32z" fill="#a52a22"/><path d="M11 24.4 H55" stroke="#d4b24c" stroke-width="1.1"/><g fill="none" stroke="#d4b24c" stroke-width="1.5" stroke-linecap="round"><path d="M3 38 H58 C65 38 69 35 69 30.5 C69 28 67 27 65.5 28"/><path d="M16 32v6M44 32v6"/></g></svg>'; } }
      D.body.appendChild(air); }
    var ctx=cvs.getContext('2d'); if(!ctx) return; var w=0,h=0,T=null,anim=live&&!still;
    function tok(){ var cs=getComputedStyle(root), v=function(n,f){ return cs.getPropertyValue(n).trim()||f; };
      T={ink:v('--muted','#7d8ba3'),acc:v('--accent','#43b3a6'),gold:v('--gold','#d4b24c'),light:root.getAttribute('data-theme')==='light'}; }
    var jet=[],puffs=[],lastPuff=0, B=[], rnd=(function(s){ return function(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }; })(20261204);
    for(var i=0;i<26;i++) B.push({x:i/26+rnd()*0.012,w:0.026+rnd()*0.014,h:16+rnd()*30,m:rnd()>0.45,l:rnd()});
    function J(){ this.r(true); } J.prototype.r=function(first){ this.ice=Math.random(); this.x=w*0.744+(Math.random()*6-3); this.y=h-32; this.vx=0.15+Math.random()*0.5; this.vy=-(4+Math.random()*2.8); this.a=first?Math.random():0; this.l=0.5+Math.random()*0.6; this.s=0.6+Math.random()*1.5; };
    function size(){ w=cvs.width=cvs.clientWidth; h=cvs.height=cvs.clientHeight; if(!jet.length&&w&&h){ for(var q=0;q<170;q++) jet.push(new J()); for(var q2=0;q2<70;q2++){ var jb=new J(); jb.b=true; jet.push(jb); } } if(!anim){ for(var k=0;k<60;k++) step(); draw(performance.now()); } }
    function step(){ jet.forEach(function(p){ p.x+=p.vx; p.y+=p.vy; p.vy+=0.085; p.vx+=0.012; p.a+=0.011; if(p.a>=p.l||p.y>h-28) p.r(); }); }
    function poly(pts,base){ ctx.beginPath(); ctx.moveTo(0,base); pts.forEach(function(p){ ctx.lineTo(p[0]*w,h*p[1]); }); ctx.lineTo(w,base); ctx.closePath(); ctx.fill(); }
    function draw(ts){ if(!w||!h) return; if(!T) tok(); var t=ts/1000, base=h-30, L=T.light, FR=Math.max(0,Math.min(1,parseFloat(root.getAttribute('data-frost'))||0)); ctx.clearRect(0,0,w,h);
      /* sun or moon */
      var sx=w*0.86, sy=h*0.3; var g=ctx.createRadialGradient(sx,sy,2,sx,sy,70); g.addColorStop(0,L?'rgba(212,165,60,.55)':'rgba(230,220,190,.4)'); g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g; ctx.fillRect(sx-70,sy-70,140,140); ctx.globalAlpha=L?0.8:0.6; ctx.fillStyle=L?T.gold:'#e9e2c8'; ctx.beginPath(); ctx.arc(sx,sy,15,0,6.3); ctx.fill();
      /* Mont Blanc massif, far */
      var far=[[0,.6],[.07,.5],[.14,.55],[.24,.33],[.29,.4],[.36,.2],[.41,.3],[.46,.25],[.54,.4],[.64,.46],[.78,.42],[.9,.52],[1,.5]];
      ctx.globalAlpha=L?0.42:0.16; ctx.fillStyle=L?'#b3b8ad':T.ink; poly(far,base);
      ctx.globalAlpha=L?0.85:0.3; ctx.fillStyle=L?'#ffffff':'#dfe6f0';
      [[.24,.33],[.36,.2],[.46,.25]].forEach(function(p){ var x=p[0]*w,y=p[1]*h; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-w*0.022,y+h*0.07); ctx.lineTo(x-w*0.006,y+h*0.05); ctx.lineTo(x+w*0.004,y+h*0.075); ctx.lineTo(x+w*0.02,y+h*0.06); ctx.closePath(); ctx.fill(); });
      /* the Saleve: a long flat-topped cliff */
      ctx.globalAlpha=L?0.7:0.26; ctx.fillStyle=L?'#9aa08f':T.ink; poly([[.4,1],[.47,.63],[.52,.6],[.7,.585],[.88,.6],[.95,.66],[1,.7]],base);
      /* clouds */
      ctx.globalAlpha=L?0.5:0.13; ctx.fillStyle=L?'#ffffff':T.ink;
      [[.12,.2,1,.006],[.48,.12,.7,.004],[.7,.26,.9,.0075]].forEach(function(c){ var x=((c[0]+t*c[3])%1.3-0.15)*w, y=c[1]*h, s=c[2]*22; ctx.beginPath(); ctx.arc(x,y,s,Math.PI*.5,Math.PI*1.5); ctx.arc(x+s,y-s*.5,s,Math.PI,6.3); ctx.arc(x+s*2.2,y,s,Math.PI*1.5,Math.PI*.5); ctx.fill(); });
      /* gulls */
      ctx.globalAlpha=L?0.55:0.4; ctx.strokeStyle=T.ink; ctx.lineWidth=1.4;
      [[.05,.34,.017],[.3,.26,.013],[.62,.4,.02]].forEach(function(b,k){ var x=((b[0]+t*b[2])%1.2-0.1)*w, y=b[1]*h+Math.sin(t*1.3+k)*5, f=3+Math.sin(t*7+k*2)*2.5; ctx.beginPath(); ctx.moveTo(x-7,y-f); ctx.quadraticCurveTo(x-3,y-1,x,y); ctx.quadraticCurveTo(x+3,y-1,x+7,y-f); ctx.stroke(); });
      /* the quay */
      ctx.globalAlpha=L?0.85:0.4; ctx.fillStyle=L?'#868b7b':T.ink; ctx.fillRect(0,base-4,w,4);
      B.forEach(function(b){ var x=b.x*w, bw=Math.max(14,b.w*w), bh=b.h; ctx.fillRect(x,base-4-bh,bw,bh); if(b.m){ ctx.beginPath(); ctx.moveTo(x,base-4-bh); ctx.lineTo(x+bw*0.14,base-4-bh-7); ctx.lineTo(x+bw*0.86,base-4-bh-7); ctx.lineTo(x+bw,base-4-bh); ctx.closePath(); ctx.fill(); } });
      /* St Pierre: two towers and a spire */
      var cx=w*0.275-17; ctx.fillRect(cx,base-52,34,48); ctx.fillRect(cx-9,base-70,12,66); ctx.fillRect(cx+31,base-64,12,60);
      ctx.fillStyle=T.acc; ctx.globalAlpha=L?0.75:0.55; ctx.beginPath(); ctx.moveTo(cx+11,base-52); ctx.lineTo(cx+17,base-98); ctx.lineTo(cx+23,base-52); ctx.closePath(); ctx.fill();
      /* lit windows after dark */
      if(!L){ ctx.fillStyle=T.gold; B.forEach(function(b,k){ if(b.l>0.5){ ctx.globalAlpha=0.35+0.25*Math.sin(t*0.6+k); ctx.fillRect(b.x*w+4,base-4-b.h*0.6,2,2); ctx.fillRect(b.x*w+10,base-4-b.h*0.35,2,2); } }); }
      /* lake */
      ctx.globalAlpha=0.22; ctx.fillStyle=T.acc; ctx.fillRect(0,base,w,30);
      /* winter: the lake freezes while it snows (data-frost from assets/snow.js) */
      if(FR>0){ ctx.globalAlpha=FR*(L?0.75:0.6); ctx.fillStyle=L?'#eef4fa':'#dfe8f2'; ctx.fillRect(0,base,w,30); ctx.globalAlpha=FR*(L?0.45:0.5); ctx.strokeStyle=L?'#b9c3cc':'#ffffff'; ctx.lineWidth=0.8; for(var c=0;c<9;c++){ var cx0=((c*0.137+0.05)%1)*w, cy0=base+6+(c%4)*5; ctx.beginPath(); ctx.moveTo(cx0,cy0); ctx.lineTo(cx0+18+(c%3)*9,cy0+((c%2)?4:-3)); ctx.lineTo(cx0+30+(c%5)*7,cy0+((c%2)?1:2)); ctx.stroke(); } }
      ctx.globalAlpha=(L?0.5:0.35)*(1-FR); ctx.strokeStyle=L?'#ffffff':T.acc; ctx.lineWidth=1;
      for(var k=0;k<16;k++){ var lx=((k/16+t*0.006*(k%3+1))%1)*w, ly=base+5+(k%5)*5; ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(lx+14+(k%4)*5,ly); ctx.stroke(); }
      /* the Jet d'Eau, leaning with the wind */
      jet.forEach(function(p){ var ic=p.ice<FR*0.8; ctx.fillStyle=ic?(L?'#ffffff':'#eaf5ff'):(p.b?T.acc:(L?'#ffffff':T.acc)); ctx.globalAlpha=Math.max(0,1-p.a/p.l)*(ic?1:(p.b?(L?0.5:0.45):(L?0.95:0.8))); ctx.beginPath(); ctx.arc(p.x,p.y,p.s*(ic?1.5:1),0,6.3); ctx.fill(); if(ic&&p.ice<FR*0.12){ ctx.strokeStyle=L?'#c8a24a':'#ffffff'; ctx.lineWidth=0.9; var z=p.s*2.6; ctx.beginPath(); ctx.moveTo(p.x-z,p.y); ctx.lineTo(p.x+z,p.y); ctx.moveTo(p.x,p.y-z); ctx.lineTo(p.x,p.y+z); ctx.stroke(); } });
      /* frozen spray gathers as a small mound of ice where the jet meets the lake */
      if(FR>0.3){ var jx=w*0.744; ctx.globalAlpha=Math.min(1,(FR-0.3)*1.6); ctx.fillStyle=L?'#ffffff':'#eaf5ff'; ctx.beginPath(); ctx.moveTo(jx-22,base+4); ctx.quadraticCurveTo(jx,base-12*FR,jx+26,base+4); ctx.closePath(); ctx.fill(); }
      /* sailing boats */
      ctx.globalAlpha=L?0.9:0.6;
      [[.5,1],[.9,.8]].forEach(function(s,k){ var x=s[0]*w+Math.sin(t*0.2+k)*6*(1-FR), y=base+7+Math.sin(t*1.1+k*2)*1.2*(1-FR), z=s[1]; ctx.fillStyle=L?'#ffffff':'#dfe6f0'; ctx.beginPath(); ctx.moveTo(x,y-20*z); ctx.lineTo(x,y-2); ctx.lineTo(x+11*z,y-2); ctx.closePath(); ctx.fill();
        ctx.fillStyle=T.ink; ctx.fillRect(x-7*z,y-2,20*z,2.5); });
      /* paddle steamer, crossing right to left */
      var px=(1.12-((t/95)%1.3))*w, py=base+13, SA=1;
      /* winter: the steamer breaks a channel through the ice; open water behind it closes up again */
      if(FR>0.05){ var cl=Math.min(w*0.45,320), cg=ctx.createLinearGradient(px+62,0,px+70+cl,0); cg.addColorStop(0,'rgba(0,0,0,1)'); cg.addColorStop(1,'rgba(0,0,0,0)');
        /* the ice is taken away along the channel and the lake's own water colour put back, both on the same fade, so open water blends into the ice */
        var ca=Math.min(1,FR*1.4); ctx.save(); ctx.globalAlpha=ca; ctx.globalCompositeOperation='destination-out'; ctx.fillStyle=cg; ctx.fillRect(px+62,py-6,cl+8,9); ctx.restore();
        ctx.fillStyle=T.acc; var hx=String(ctx.fillStyle), hm=hx.charAt(0)==='#'?[parseInt(hx.slice(1,3),16),parseInt(hx.slice(3,5),16),parseInt(hx.slice(5,7),16)]:(hx.match(/\d+(\.\d+)?/g)||[67,179,166]).map(Number), rr=hm[0]|0, gg2=hm[1]|0, bb=hm[2]|0, wg=ctx.createLinearGradient(px+62,0,px+70+cl,0);
        wg.addColorStop(0,'rgba('+rr+','+gg2+','+bb+',0.22)'); wg.addColorStop(1,'rgba('+rr+','+gg2+','+bb+',0)'); ctx.globalAlpha=ca; ctx.fillStyle=wg; ctx.fillRect(px+62,py-6,cl+8,9);
        ctx.fillStyle=L?'#ffffff':'#e8f3ff'; for(var ic=0;ic<22;ic++){ var u=ic/22, ix=px+74+u*cl+((ic*37)%11)-5, iy=py-6+((ic%2)?8:-1)+Math.sin(t*1.6+ic)*0.6; ctx.globalAlpha=Math.min(1,FR*1.4)*(1-u)*(L?0.95:0.8); ctx.beginPath(); ctx.moveTo(ix,iy); ctx.lineTo(ix+3+(ic%3),iy-1); ctx.lineTo(ix+5+(ic%4),iy+1.5); ctx.lineTo(ix+1,iy+2); ctx.closePath(); ctx.fill(); }
        for(var sp=0;sp<7;sp++){ var sx2=px-1+((t*40+sp*13)%9), sy2=py-3-((t*30+sp*7)%8); ctx.globalAlpha=Math.min(1,FR*1.4)*0.8*(1-((t*30+sp*7)%8)/8); ctx.beginPath(); ctx.arc(sx2,sy2,1.1,0,6.3); ctx.fill(); } }
      ctx.globalAlpha=(L?0.95:0.7)*SA;
      ctx.fillStyle=L?'#ffffff':'#e6ebf2'; ctx.fillRect(px+10,py-12,52,6); ctx.fillRect(px+18,py-17,30,5);
      ctx.fillStyle=L?'#5b6156':T.ink; ctx.beginPath(); ctx.moveTo(px,py-6); ctx.lineTo(px+78,py-6); ctx.lineTo(px+72,py); ctx.lineTo(px+6,py); ctx.closePath(); ctx.fill();
      ctx.fillStyle=T.gold; ctx.fillRect(px+30,py-27,7,10); ctx.fillStyle='#b4533c'; ctx.fillRect(px+30,py-27,7,3);
      ctx.fillStyle=L?'#868b7b':T.ink; ctx.beginPath(); ctx.arc(px+40,py-5,8,Math.PI,6.3); ctx.fill();
      if(anim&&ts-lastPuff>650){ lastPuff=ts; puffs.push({x:px+33,y:py-29,a:0}); }
      ctx.fillStyle=L?'#ffffff':T.ink; puffs=puffs.filter(function(p){ return p.a<1; });
      puffs.forEach(function(p){ if(anim){ p.a+=0.006; p.y-=0.22; p.x+=0.28; } ctx.globalAlpha=(1-p.a)*(L?0.7:0.3)*SA; ctx.beginPath(); ctx.arc(p.x,p.y,3+p.a*9,0,6.3); ctx.fill(); });
      ctx.globalAlpha=(L?0.6:0.4)*SA; ctx.strokeStyle=L?'#ffffff':T.acc; ctx.beginPath(); ctx.moveTo(px+80,py+1); ctx.lineTo(px+128,py+3); ctx.stroke();
      ctx.globalAlpha=1; }
    function loop(ts){ if(!D.hidden){ step(); draw(ts); } requestAnimationFrame(loop); }
    window.addEventListener('resize',size); try{ new MutationObserver(function(){ T=null; if(!anim) draw(performance.now()); }).observe(root,{attributes:true,attributeFilter:['data-theme']}); }catch(e){}
    size(); if(anim) requestAnimationFrame(loop);
  }

  function boot(){ try{ menu(); }catch(e){} try{ rows(); }catch(e){} try{ panels(); }catch(e){} try{ motion(); }catch(e){} try{ sky(LIVE); }catch(e){} }
  if(D.readyState==='loading') D.addEventListener('DOMContentLoaded',boot); else boot();
})();
