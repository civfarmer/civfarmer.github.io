/* Winter snow, 1 December to 31 January only. Falls slowly behind the page, so it never covers text,
   and settles in a bank along the bottom of the window that a finger or the mouse wipes away.
   While it snows, the lake scene (where a page has one) slowly freezes: this script sets data-frost
   on <html> from 0 to 1 and the scene reads it. Off for anyone who asks for reduced motion. No network calls. Add ?snow=1 to see it out of season, or ?snow=fast to see the freeze in seconds. */
(function(){
  var D=document, root=D.documentElement, now=new Date(), m=now.getMonth();
  var forced=/[?&]snow=(1|fast)\b/.test(location.search), fast=/[?&]snow=fast\b/.test(location.search);
  if(!(forced||m===11||m===0)) return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var off=false, me=D.currentScript, FROST_ONLY=!!(me&&me.hasAttribute('data-frost-only'));

  function boot(){
    /* the name frosts over as the lake freezes: a layer of rime grows down from the top of each letter.
       Each element keeps its own colour underneath, so the name stays as readable as before. */
    var st=D.createElement('style');
    /* ice: a copy of the words laid exactly over them, filled with clear blue ice, cracked through, with a shine on top
       and a slightly rough edge. Icicles hang under headings while they are frozen. */
    var TX='url(/assets/img/frost.webp)',
        FILL='linear-gradient(180deg,rgba(240,249,255,.96) 0%,rgba(175,214,246,.66) 38%,rgba(118,172,228,.55) 70%,rgba(205,232,255,.85) 100%)',
        FILLL='linear-gradient(180deg,rgba(228,242,253,.98) 0%,rgba(142,188,230,.96) 42%,rgba(84,140,202,.96) 74%,rgba(168,208,240,.98) 100%)';
    st.textContent='.cf-frost,.cf-hf{position:relative}'+
      '.cf-frost::after,.cf-hf::after{content:attr(data-cf-frost);position:absolute;left:0;top:0;right:0;bottom:0;padding:inherit;box-sizing:border-box;white-space:inherit;overflow:visible;text-overflow:inherit;pointer-events:none;'+
      '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;text-shadow:none;'+
      'background-image:'+TX+','+FILL+';background-size:96px 96px,100% 100%;background-repeat:repeat,no-repeat;'+
      '-webkit-text-stroke:.035em rgba(236,247,255,.95);'+
      'filter:url(#cf-rime) drop-shadow(0 0 2px rgba(170,215,255,.7)) drop-shadow(0 0 7px rgba(130,190,245,.3));opacity:var(--cf-frost,0)}'+
      '.cf-frost::after{background-size:58px 58px,100% 100%;-webkit-text-stroke-width:.04em;filter:url(#cf-rime-s) drop-shadow(0 0 1.5px rgba(170,215,255,.75))}'+
      'html[data-theme="light"] .cf-frost::after,html[data-theme="light"] .cf-hf::after{background-image:'+TX+','+FILLL+';-webkit-text-stroke-color:rgba(52,102,162,.9);'+
        'filter:url(#cf-rime) drop-shadow(0 -1px 0 rgba(255,255,255,.95)) drop-shadow(0 1px 2px rgba(30,70,120,.35))}'+
      'html[data-theme="light"] .cf-frost::after{-webkit-text-stroke-width:.03em;filter:url(#cf-rime-s) drop-shadow(0 -.5px 0 rgba(255,255,255,.95)) drop-shadow(0 .5px 1px rgba(30,70,120,.35))}'+
      /* headings: the ice creeps up the letters, holds, melts away, and after a pause freezes again, for as long as the heading is in view */
      '.cf-hf::after{opacity:0;-webkit-mask-image:linear-gradient(to top,#000 42%,transparent 58%);mask-image:linear-gradient(to top,#000 42%,transparent 58%);'+
        '-webkit-mask-size:100% 300%;mask-size:100% 300%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:0 0;mask-position:0 0}'+
      '.cf-hf.cf-run::after{animation:cf-ice 24s ease-in-out infinite}'+
      '@keyframes cf-ice{0%{opacity:1;-webkit-mask-position:0 0;mask-position:0 0}'+
        '26%{opacity:1;-webkit-mask-position:0 100%;mask-position:0 100%}'+
        '52%{opacity:1;-webkit-mask-position:0 100%;mask-position:0 100%}'+
        '78%{opacity:0;-webkit-mask-position:0 100%;mask-position:0 100%}'+
        '79%,100%{opacity:0;-webkit-mask-position:0 0;mask-position:0 0}}'+
      /* icicles grow once the letters have frozen, drip as they melt, and are gone before the next freeze */
      '.cf-icl{position:absolute;display:block;pointer-events:none;height:.45em;background-repeat:no-repeat;background-size:100% 100%;transform-origin:50% 0;transform:scaleY(0);opacity:0}'+
      '.cf-hf.cf-run .cf-icl{animation:cf-icl 24s ease-in-out infinite}'+
      '@keyframes cf-icl{0%,16%{transform:scaleY(0);opacity:0}32%{transform:scaleY(.65);opacity:.95}50%{transform:scaleY(1);opacity:.95}60%{transform:scaleY(1.06) translateY(.03em);opacity:.6}68%,100%{transform:scaleY(1.1) translateY(.08em);opacity:0}}';
    var sv=D.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('aria-hidden','true'); sv.setAttribute('width','0'); sv.setAttribute('height','0');
    sv.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
    sv.innerHTML='<filter id="cf-rime" x="-5%" y="-25%" width="110%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.9" xChannelSelector="R" yChannelSelector="G"/></filter>'+
      '<filter id="cf-rime-s" x="-5%" y="-25%" width="110%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>';
    (D.body||D.documentElement).appendChild(sv);
    D.head.appendChild(st);
    var nameSel='.nm, .heroname'+(/^\/CV\//i.test(location.pathname)?', .stage h1':'');
    /* the frost is a second copy of the name laid exactly over it, so the name itself, its colour and its shadow are untouched */
    function frostNames(){ D.querySelectorAll(nameSel).forEach(function(n){ n.classList.add('cf-frost'); n.setAttribute('data-cf-frost',(n.innerText||n.textContent||'').replace(/[ \t\r\n]+/g,' ').trim()); }); }
    frostNames(); setTimeout(frostNames,1500); addEventListener('resize',function(){ setTimeout(frostNames,60); });
    /* headings frost over as they come into view and then gently thaw; again each time they come back into view */

    function icicleSVG(w,hgt){ var x=4+Math.random()*8, d='', hi=''; while(x<w-4){ var iw=2+Math.random()*3.5, il=hgt*(Math.random()<0.3?0.7+Math.random()*0.3:0.2+Math.random()*0.4);
        d+='M'+(x-iw/2).toFixed(1)+' 0 L'+(x+iw/2).toFixed(1)+' 0 L'+(x+0.6).toFixed(1)+' '+(il-1.5).toFixed(1)+' Q'+x.toFixed(1)+' '+il.toFixed(1)+' '+(x-0.6).toFixed(1)+' '+(il-1.5).toFixed(1)+' Z';
        hi+='M'+(x-iw/4).toFixed(1)+' 1 L'+(x-0.3).toFixed(1)+' '+(il*0.7).toFixed(1); x+=Math.random()<0.35?4+Math.random()*4:14+Math.random()*30; }
      var lt=root.getAttribute('data-theme')==='light', f=lt?'rgba(120,170,222,.9)':'rgba(200,230,255,.78)', sk=lt?'rgba(52,102,162,.8)':'rgba(240,248,255,.9)';
      return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+hgt+'" viewBox="0 0 '+w+' '+hgt+'" preserveAspectRatio="none"><path d="'+d+'" fill="'+f+'" stroke="'+sk+'" stroke-width=".6"/><path d="'+hi+'" stroke="rgba(255,255,255,.85)" stroke-width=".7" fill="none"/></svg>')+'")'; }
    function hangIcicles(h){ h.querySelectorAll('.cf-icl').forEach(function(x){ x.remove(); });
      var rg=D.createRange(); rg.selectNodeContents(h); var hb=h.getBoundingClientRect(), fs=parseFloat(getComputedStyle(h).fontSize)||24, rs=rg.getClientRects(), lines=[];
      for(var i=0;i<rs.length;i++){ var r=rs[i]; if(r.width<4) continue; var L=null; for(var j=0;j<lines.length;j++) if(Math.abs(lines[j].b-r.bottom)<fs*0.4){ L=lines[j]; break; }
        if(L){ L.l=Math.min(L.l,r.left); L.r=Math.max(L.r,r.right); } else lines.push({l:r.left,r:r.right,b:r.bottom}); }
      lines.forEach(function(L){ var w=Math.round(L.r-L.l), hg=Math.round(fs*0.45); if(w<10) return; var sp=D.createElement('span'); sp.className='cf-icl'; sp.setAttribute('aria-hidden','true');
        sp.style.cssText='left:'+(L.l-hb.left).toFixed(1)+'px;top:'+(L.b-hb.top-fs*0.2).toFixed(1)+'px;width:'+w+'px;background-image:'+icicleSVG(w,hg); h.appendChild(sp); }); }
    var hSel='main h1, main h2, article h1, article h2, .hero h1, .hero h2, section h1, section h2, .stage h1';
    function frostHeads(){ D.querySelectorAll(hSel).forEach(function(h){ if(h.closest('nav,header .cfbar,.cfside,.side,.topbar,footer,dialog,button,.cf-frost')||h.classList.contains('cf-frost')) return;
        if(!h.classList.contains('cf-hf')){ var pc=getComputedStyle(h,'::after').content; if(pc&&pc!=='none'&&pc!=='normal') return; }
        var t=(h.innerText||'').replace(/[ \t\r\n]+/g,' ').trim(); if(!t||t.length>140) return; h.setAttribute('data-cf-frost',t);
        if(!h.classList.contains('cf-hf')){ h.classList.add('cf-hf'); if(io) io.observe(h); else h.classList.add('cf-run'); } hangIcicles(h); }); }
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ var h=e.target;
        if(e.isIntersecting&&e.intersectionRatio>0.6){ if(!h.classList.contains('cf-run')){ void h.offsetWidth; h.classList.add('cf-run'); } }
        else if(!e.isIntersecting){ h.classList.remove('cf-run'); } }); },{threshold:[0,0.6]}):null;
    try{ new MutationObserver(function(){ frostHeads(); }).observe(root,{attributes:true,attributeFilter:['data-theme']}); }catch(e){}
    frostHeads(); setTimeout(frostHeads,1500); addEventListener('resize',function(){ setTimeout(frostHeads,80); });
    var lastF=-1; function setFrost(v){ root.setAttribute('data-frost',v.toFixed(3)); if(Math.abs(v-lastF)>0.008||v===0||v===1){ lastF=v; root.style.setProperty('--cf-frost',v.toFixed(3)); } }
    if(FROST_ONLY){ var fo=0; try{ var sv0=JSON.parse(sessionStorage.getItem('cf-snow-state')||'null'); if(sv0) fo=sv0.f||0; }catch(e){}
      setFrost(fo); var tmr=setInterval(function(){ fo=Math.min(1,fo+0.004); setFrost(fo); if(fo>=1) clearInterval(tmr); },500);
      addEventListener('pagehide',function(){ try{ var sv1=JSON.parse(sessionStorage.getItem('cf-snow-state')||'null')||{b:[]}; sv1.f=fo; sessionStorage.setItem('cf-snow-state',JSON.stringify(sv1)); }catch(e){} });
      return; }
    var cv=D.createElement('canvas'); cv.className='cf-snow'; cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:fixed;left:0;top:0;width:100%;z-index:-1;pointer-events:none';
    D.body.appendChild(cv);
    var x=cv.getContext('2d'); if(!x) return;
    var restored=null, dpr=Math.min(2,window.devicePixelRatio||1), W=0, H=0, COL=3, bank=[], flakes=[], frost=0, t0=performance.now(), lastT=t0;
    /* where the page has the lake scene the bank stays low, so the frozen lake and the steamer stay in view */
    var lake=!!D.querySelector('.bf-sky');
    function maxBank(){ return lake?(W<700?9:13):(W<700?22:32); }
    function size(){ var oldW=W, old=bank; W=innerWidth; H=(window.visualViewport&&visualViewport.height)||innerHeight; cv.style.height=H+'px'; cv.width=W*dpr; cv.height=H*dpr; x.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.ceil(W/COL)+2; bank=new Array(n); for(var i=0;i<n;i++) bank[i]=old.length?old[Math.min(old.length-1,Math.floor(i*old.length/n))]:5+Math.sin(i*0.21)*1.5;
      var want=Math.min(CAP,Math.round(W*H/AREA)); while(flakes.length<want) flakes.push(flake(true)); flakes.length=want; }
    /* more and faster snow on the home page and the card than on Briefings */
    var P=location.pathname, KIND=/\/briefings\//.test(P)?'b':(/^\/CV\//i.test(P)?'c':'h'), AREA={b:9000,c:5200,h:3800}[KIND], CAP={b:150,c:240,h:330}[KIND], SPD={b:1,c:1.45,h:1.85}[KIND];
    var TINTS=['#ffffff','#ffffff','#ffffff','#e4f2ff','#d3e9fd','#c6e2fb'], glints=[];
    function flake(any){ var g=Math.random()<(fast?0.06:0.014); return {x:Math.random()*W, y:any?Math.random()*H:-6, r:g?4.2+Math.random()*1.6:0.9+Math.random()*2.1, v:((g?0.13:0.16)+Math.random()*0.3)*SPD, ph:Math.random()*6.3, sw:0.25+Math.random()*0.45, c:TINTS[(Math.random()*TINTS.length)|0], g:g, rot:Math.random()*6.3}; }
    /* now and then a gold six-armed crystal, in the site's own gold, which glints for a while where it lands */
    function crystal(f,t){ x.save(); x.translate(f.x,f.y); x.rotate(f.rot+t*0.25); x.strokeStyle='#d4b24c'; x.lineWidth=1.1; x.globalAlpha=0.95; x.beginPath(); for(var a=0;a<6;a++){ var c=Math.cos(a*1.0472), s2=Math.sin(a*1.0472), r=f.r; x.moveTo(0,0); x.lineTo(c*r,s2*r); x.moveTo(c*r*0.55,s2*r*0.55); x.lineTo(c*r*0.55+Math.cos(a*1.0472+0.7)*r*0.35,s2*r*0.55+Math.sin(a*1.0472+0.7)*r*0.35); x.moveTo(c*r*0.55,s2*r*0.55); x.lineTo(c*r*0.55+Math.cos(a*1.0472-0.7)*r*0.35,s2*r*0.55+Math.sin(a*1.0472-0.7)*r*0.35); } x.stroke(); x.restore(); }
    function add(xp,r){ var c=Math.round(xp/COL), mb=maxBank(), amt=r*2.4*(fast?3:1);
      for(var k=-3;k<=3;k++){ var j=c+k; if(j<0||j>=bank.length) continue; var g=amt*Math.exp(-(k*k)/4.5); bank[j]=Math.min(mb,bank[j]+g); } }
    function smooth(){ var p=bank[0]; for(var i=1;i<bank.length-1;i++){ var cur=bank[i], a=(p+bank[i+1])/2; bank[i]=cur*0.92+a*0.08; p=cur; } }
    function wipe(px,py){ var c=Math.round(px/COL); if(c<0||c>=bank.length||py<H-bank[c]-22) return; var R=Math.round(26/COL);
      for(var k=-R;k<=R;k++){ var j=c+k; if(j<0||j>=bank.length) continue; var f=1-Math.abs(k)/(R+1); bank[j]=Math.max(0,bank[j]-maxBank()*0.14*f); } }
    function frame(ts){ requestAnimationFrame(frame); if(D.hidden) return;
      var dt=Math.min(3,(ts-lastT)/16.7); lastT=ts; x.clearRect(0,0,W,H);
      if(off){ if(frost>0){ frost=Math.max(0,frost-0.004*dt); setFrost(frost); } return; }
      frost=Math.min(1,frost+0.00022*dt*(fast?10:1)); setFrost(frost);
      var t=ts/1000;
      var LT=root.getAttribute('data-theme')==='light'||(!root.getAttribute('data-theme')&&!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches));
      x.fillStyle='#ffffff'; x.strokeStyle='rgba(120,135,155,.35)'; x.lineWidth=0.7;
      for(var i=0;i<flakes.length;i++){ var f=flakes[i]; f.y+=f.v*dt; f.x+=Math.sin(t*0.7+f.ph)*f.sw*0.5*dt;
        if(f.x<-4) f.x+=W+8; else if(f.x>W+4) f.x-=W+8;
        var c=Math.max(0,Math.min(bank.length-1,Math.round(f.x/COL)));
        if(f.y>=H-bank[c]-f.r*0.5){ if(f.g) glints.push({x:f.x,t:ts}); else add(f.x,f.r); flakes[i]=flake(false); continue; }
        if(f.g){ crystal(f,t); continue; }
        x.fillStyle=LT?'#ffffff':f.c; x.globalAlpha=0.6+f.r*0.17; x.beginPath(); x.arc(f.x,f.y,f.r,0,6.283); x.fill(); if(LT){ x.strokeStyle=f.c==='#ffffff'?'rgba(120,135,155,.32)':'rgba(140,185,230,.6)'; x.lineWidth=f.c==='#ffffff'?0.7:1.1; x.stroke(); } }
      x.globalAlpha=1;
      smooth();
      /* the bank: solid white, a soft shadow under its top edge and a fine line along it (softer in light mode) */
      x.beginPath(); x.moveTo(0,H); for(var j=0;j<bank.length;j++) x.lineTo(j*COL,H-bank[j]); x.lineTo(W,H); x.closePath();
      x.fillStyle=LT?'#ffffff':'#e9f3fd'; x.fill();
      x.save(); x.clip(); for(var s2=0;s2<bank.length;s2++){ var top=H-bank[s2]; x.fillStyle=LT?'rgba(150,165,185,.16)':'rgba(150,190,232,.22)'; x.fillRect(s2*COL,top,COL,2); x.fillStyle=LT?'rgba(150,165,185,.07)':'rgba(150,190,232,.1)'; x.fillRect(s2*COL,top+2,COL,4); } x.restore();
      x.strokeStyle=LT?'rgba(140,170,205,.38)':'rgba(160,200,240,.65)'; x.lineWidth=LT?1.1:1.4; x.beginPath(); for(var q=0;q<bank.length;q++){ var yy=H-bank[q]+0.8; if(q) x.lineTo(q*COL,yy); else x.moveTo(0,yy); } x.stroke();
      glints=glints.filter(function(g){ return ts-g.t<25000; });
      glints.forEach(function(g,k){ var c=Math.max(0,Math.min(bank.length-1,Math.round(g.x/COL))); if(bank[c]<3) return; var gy=H-bank[c]+2, tw=0.5+0.5*Math.sin(ts/260+k*1.7), sz=2+tw*2.5; x.globalAlpha=(1-(ts-g.t)/25000)*(0.45+0.55*tw); x.strokeStyle='#d4b24c'; x.lineWidth=1.2; x.beginPath(); x.moveTo(g.x-sz,gy); x.lineTo(g.x+sz,gy); x.moveTo(g.x,gy-sz); x.lineTo(g.x,gy+sz); x.stroke(); }); x.globalAlpha=1; }
    var SKEY='cf-snow-state';
    try{ var sv=JSON.parse(sessionStorage.getItem(SKEY)||'null'); if(sv&&sv.b&&sv.b.length){ restored=sv; } }catch(e){}
    function save(){ try{ var mb=maxBank(); sessionStorage.setItem(SKEY,JSON.stringify({b:bank.map(function(v){ return Math.round(v/mb*100)/100; }),f:Math.round(frost*1000)/1000})); }catch(e){} }
    addEventListener('pagehide',save); D.addEventListener('visibilitychange',function(){ if(D.hidden) save(); });
    function pt(e){ var p=e.touches?e.touches[0]:e; if(p) wipe(p.clientX,p.clientY); }
    addEventListener('mousemove',pt,{passive:true}); addEventListener('touchmove',pt,{passive:true}); addEventListener('touchstart',pt,{passive:true});
    addEventListener('resize',size); if(window.visualViewport) visualViewport.addEventListener('resize',size); size();
    if(restored){ var mb=maxBank(), rb=restored.b; for(var i=0;i<bank.length;i++) bank[i]=Math.max(bank[i],(rb[Math.min(rb.length-1,Math.floor(i*rb.length/bank.length))]||0)*mb); frost=Math.min(1,restored.f||0); setFrost(frost); }
    requestAnimationFrame(frame);
  }
  function go(){ setTimeout(boot,60); }
  if(D.readyState==='complete') go(); else addEventListener('load',go);
})();
