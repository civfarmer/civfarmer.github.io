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
        FILLL='linear-gradient(180deg,rgba(255,255,255,.95) 0%,rgba(236,245,253,.55) 16%,rgba(190,215,238,.16) 40%,rgba(160,195,230,.1) 62%,rgba(225,238,250,.5) 86%,rgba(255,255,255,.92) 100%)';
    st.textContent='.cf-frost,.cf-hf{position:relative}'+
      '.cf-frost::after,.cf-hf::after{content:attr(data-cf-frost);position:absolute;left:0;top:0;right:0;bottom:0;padding:inherit;box-sizing:border-box;white-space:inherit;overflow:visible;text-overflow:inherit;pointer-events:none;'+
      '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;text-shadow:none;'+
      'background-image:'+TX+','+FILL+';background-size:96px 96px,100% 100%;background-repeat:repeat,no-repeat;'+
      '-webkit-text-stroke:.035em rgba(236,247,255,.95);'+
      'filter:url(#cf-rime) drop-shadow(0 0 2px rgba(170,215,255,.7)) drop-shadow(0 0 7px rgba(130,190,245,.3));}'+
      '.cf-frost::after{background-size:58px 58px,100% 100%;-webkit-text-stroke-width:.04em;filter:url(#cf-rime-s) drop-shadow(0 0 1.5px rgba(170,215,255,.75))}'+
      'html[data-theme="light"] .cf-frost::after,html[data-theme="light"] .cf-hf::after{background-image:'+TX+','+FILLL+';background-blend-mode:normal;-webkit-text-stroke:.05em rgba(250,253,255,.97);'+
        'filter:url(#cf-rime) drop-shadow(0 1px .6px rgba(25,55,95,.55)) drop-shadow(0 0 2.5px rgba(70,120,180,.35))}'+
      'html[data-theme="light"] .cf-frost::after{background-image:'+TX+',linear-gradient(180deg,rgba(240,248,255,.8) 0%,rgba(150,195,238,.5) 30%,rgba(60,115,185,.55) 64%,rgba(30,75,140,.62) 100%);background-size:46px 46px,100% 100%;-webkit-text-stroke:.03em rgba(255,255,255,.92);filter:url(#cf-rime-s) drop-shadow(0 .7px .3px rgba(22,52,95,.85)) drop-shadow(0 0 1.5px rgba(70,130,200,.5))}'+
      'html[data-theme="light"] .heroname.cf-frost::after{-webkit-text-stroke-width:.035em}'+
      /* headings: the ice creeps up the letters, holds, melts away, and after a pause freezes again, for as long as the heading is in view */
      /* headings and the name: the ice climbs the letters in three stages, holds, melts back in three stages, then freezes again */
      '.cf-hf::after,.cf-frost::after{opacity:0;-webkit-mask-image:linear-gradient(to top,#000 42%,transparent 58%);mask-image:linear-gradient(to top,#000 42%,transparent 58%);-webkit-mask-size:100% 300%;mask-size:100% 300%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:0 0%;mask-position:0 0%}'+
      '.cf-hf.cf-run::after{animation:cf-ice 30s ease-in-out infinite}.cf-frost::after{animation:cf-ice 30s ease-in-out infinite}'+
      '@keyframes cf-ice{0%{opacity:1;-webkit-mask-position:0 0%;mask-position:0 0%}7%,14%{opacity:1;-webkit-mask-position:0 46%;mask-position:0 46%}21%,28%{opacity:1;-webkit-mask-position:0 73%;mask-position:0 73%}35%,56%{opacity:1;-webkit-mask-position:0 100%;mask-position:0 100%}62%,68%{opacity:.85;-webkit-mask-position:0 73%;mask-position:0 73%}74%,80%{opacity:.6;-webkit-mask-position:0 46%;mask-position:0 46%}88%,100%{opacity:0;-webkit-mask-position:0 0%;mask-position:0 0%}}'+
      /* icicles grow once the letters have frozen, drip as they melt, and are gone before the next freeze */
      '.cf-icl{position:absolute;display:block;pointer-events:none;z-index:1;background-repeat:no-repeat;background-size:100% 100%;transform-origin:50% 0;transform:scaleY(0);opacity:0}'+
      '.cf-hf.cf-run .cf-icl,.cf-icl.cf-icl-s{animation:cf-icl 30s ease-in-out infinite}'+
      '.cf-hf,.cf-flk-host{isolation:isolate}.cf-flk{position:absolute;display:block;pointer-events:none;z-index:-1;background-repeat:no-repeat;background-size:100% 100%;opacity:0}'+
      '.cf-hf.cf-run .cf-flk,.cf-flk.cf-flk-s{animation:cf-flk 30s ease-in-out infinite}'+
      '@keyframes cf-flk{0%,4%{opacity:0;transform:translateY(-.12em) rotate(-4deg)}35%,58%{opacity:1;transform:none}88%,100%{opacity:0;transform:translateY(.1em) rotate(4deg)}}'+
      '@keyframes cf-icl{0%,30%{transform:scaleY(0);opacity:0}38%{transform:scaleY(.55);opacity:.95}46%,56%{transform:scaleY(1);opacity:.95}64%{transform:scaleY(1.06) translateY(.03em);opacity:.6}74%,100%{transform:scaleY(1.1) translateY(.08em);opacity:0}}';
    var sv=D.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('aria-hidden','true'); sv.setAttribute('width','0'); sv.setAttribute('height','0');
    sv.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
    sv.innerHTML='<filter id="cf-rime" x="-5%" y="-25%" width="110%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.9" xChannelSelector="R" yChannelSelector="G"/></filter>'+
      '<filter id="cf-rime-s" x="-5%" y="-25%" width="110%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>';
    (D.body||D.documentElement).appendChild(sv);
    D.head.appendChild(st);
    var nameSel='.nm, .heroname'+(/^\/CV\//i.test(location.pathname)?', .stage h1':'');
    /* the frost is a second copy of the name laid exactly over it, so the name itself, its colour and its shadow are untouched */
    /* headings frost over as they come into view and then gently thaw; again each time they come back into view */

    /* icicles hang from the bottoms of the letters themselves: each letter is drawn once on a small canvas to find where
       its strokes meet the baseline, and an icicle is grown from some of those stroke ends. */
    var inkCache={}, icv=D.createElement('canvas'), ictx=icv.getContext('2d');
    function stems(ch,font){ var k=font+'|'+ch; if(inkCache[k]) return inkCache[k];
      var S=3; ictx.font=font; var m=ictx.measureText(ch), w=Math.ceil(m.width)+8, asc=Math.ceil(m.fontBoundingBoxAscent||m.actualBoundingBoxAscent||20), dsc=Math.ceil(m.fontBoundingBoxDescent||6);
      icv.width=w*S; icv.height=(asc+dsc+4)*S; ictx.setTransform(S,0,0,S,0,0); ictx.font=font; ictx.fillStyle='#000'; ictx.textBaseline='alphabetic'; ictx.fillText(ch,4,asc+2);
      var row=Math.round((asc+2-0.6)*S), dat=ictx.getImageData(0,row,w*S,1).data, runs=[], st=-1;
      for(var x=0;x<=w*S;x++){ var on=x<w*S&&dat[x*4+3]>110; if(on&&st<0) st=x; if(!on&&st>=0){ runs.push({c:(st+x)/2/S-4,w:(x-st)/S}); st=-1; } }
      return (inkCache[k]={runs:runs,dsc:m.fontBoundingBoxDescent||dsc}); }
    function hangIcicles(el,host){ host=host||el; host.querySelectorAll('.cf-icl[data-for="'+(el._cfId||(el._cfId=String(Math.random()).slice(2)))+'"],.cf-flk[data-for="'+(el._cfId||(el._cfId=String(Math.random()).slice(2)))+'"]').forEach(function(x){ x.remove(); });
      var hb=host.getBoundingClientRect(), fs=parseFloat(getComputedStyle(el).fontSize)||24, lines=[], tw=D.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), t, rg=D.createRange();
      while((t=tw.nextNode())){ var pe=t.parentElement; if(!pe||pe.closest('.cf-icl')||!pe.offsetParent&&getComputedStyle(pe).position!=='fixed') continue;
        var cs=getComputedStyle(pe), font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily, txt=t.nodeValue;
        for(var i=0;i<txt.length;i++){ var ch=txt[i]; if(/\s/.test(ch)) continue; rg.setStart(t,i); rg.setEnd(t,i+1); var r=rg.getClientRects()[0]; if(!r||r.width<1) continue;
          var sm=stems(ch,font), base=r.bottom-sm.dsc, L=null;
          for(var j=0;j<lines.length;j++) if(Math.abs(lines[j].base-base)<fs*0.3){ L=lines[j]; break; }
          if(!L){ L={base:base,l:r.left,r:r.right,ic:[]}; lines.push(L); } L.l=Math.min(L.l,r.left); L.r=Math.max(L.r,r.right);
          sm.runs.forEach(function(rn){ if(Math.random()<0.6) L.ic.push({x:r.left+rn.c,w:rn.w}); }); } }
      var lt=root.getAttribute('data-theme')==='light';
      lines.forEach(function(L){ if(!L.ic.length) return; var w=Math.ceil(L.r-L.l)+4, hg=Math.max(6,Math.round(fs*0.5)), d='', hi='', cap='';
        L.ic.forEach(function(c){ var x=c.x-L.l+2, tw2=Math.min(c.w*0.95,fs*0.16), il=hg*(Math.random()<0.3?0.65+Math.random()*0.35:0.22+Math.random()*0.4);
          d+='M'+(x-tw2/2).toFixed(2)+' 0 C'+(x-tw2/2).toFixed(2)+' '+(il*0.35).toFixed(2)+' '+(x-0.5).toFixed(2)+' '+(il*0.7).toFixed(2)+' '+x.toFixed(2)+' '+il.toFixed(2)+' C'+(x+0.5).toFixed(2)+' '+(il*0.7).toFixed(2)+' '+(x+tw2/2).toFixed(2)+' '+(il*0.35).toFixed(2)+' '+(x+tw2/2).toFixed(2)+' 0 Z';
          hi+='M'+(x-tw2/5).toFixed(2)+' '+(hg*0.04).toFixed(2)+' L'+(x-0.25).toFixed(2)+' '+(il*0.72).toFixed(2);
          cap+='M'+(x-tw2/2-0.6).toFixed(2)+' 0 h'+(tw2+1.2).toFixed(2); });
        var f=lt?'rgba(225,238,250,.88)':'rgba(205,232,255,.8)', sk=lt?'rgba(70,105,145,.75)':'rgba(240,248,255,.92)';
        var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+hg+'" viewBox="0 0 '+w+' '+hg+'"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+f+'"/><stop offset="1" stop-color="'+(lt?'rgba(170,205,235,.75)':'rgba(170,215,255,.55)')+'"/></linearGradient></defs>'+
          '<path d="'+d+'" fill="url(#g)" stroke="'+sk+'" stroke-width=".55"/><path d="'+hi+'" stroke="rgba(255,255,255,.95)" stroke-width=".6" fill="none" stroke-linecap="round"/><path d="'+cap+'" stroke="'+(lt?'#fff':'rgba(240,248,255,.95)')+'" stroke-width="1.2"/></svg>';
        var sp=D.createElement('span'); sp.className='cf-icl'+(host!==el||el.classList.contains('cf-frost')?' cf-icl-s':''); sp.setAttribute('aria-hidden','true'); sp.setAttribute('data-for',el._cfId);
        sp.style.cssText='left:'+(L.l-2-hb.left-host.clientLeft).toFixed(1)+'px;top:'+(L.base-hb.top-host.clientTop-fs*0.03).toFixed(1)+'px;width:'+w+'px;height:'+hg+'px;background-image:url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
        if(!lt) host.appendChild(sp);
        /* faint snowflakes drift behind the words: the only decoration in light mode, a lighter touch alongside the icicles in dark mode */
        var fw=Math.ceil(L.r-L.l+fs*0.8), fh=Math.round(fs*1.35), fl='', n=Math.max(3,Math.round(fw/(fs*0.9)));
        for(var q=0;q<n;q++){ var cx=fs*0.4+(q+Math.random()*0.8)*(fw-fs*0.8)/n, cy=fh*(0.15+Math.random()*0.75), R=Math.max(3.2+Math.random()*1.6,fs*(0.09+Math.random()*0.13)), rot=Math.random()*60, arms='';
          for(var k=0;k<6;k++){ var an=(rot+k*60)*Math.PI/180, ex=cx+Math.cos(an)*R, ey=cy+Math.sin(an)*R, bx=cx+Math.cos(an)*R*0.55, by=cy+Math.sin(an)*R*0.55;
            arms+='M'+cx.toFixed(1)+' '+cy.toFixed(1)+'L'+ex.toFixed(1)+' '+ey.toFixed(1);
            [-1,1].forEach(function(sg){ var a2=an+sg*0.75; arms+='M'+bx.toFixed(1)+' '+by.toFixed(1)+'l'+(Math.cos(a2)*R*0.32).toFixed(1)+' '+(Math.sin(a2)*R*0.32).toFixed(1); }); }
          fl+='<path d="'+arms+'" stroke-width="'+Math.max(0.6,R*0.11).toFixed(2)+'" opacity="'+(0.55+Math.random()*0.45).toFixed(2)+'"/>'; }
        var fsvg='<svg xmlns="http://www.w3.org/2000/svg" width="'+fw+'" height="'+fh+'" viewBox="0 0 '+fw+' '+fh+'"><g fill="none" stroke="'+(lt?(fs<24?'rgba(95,140,195,.22)':'rgba(95,140,195,.42)'):'rgba(205,232,255,.3)')+'" stroke-linecap="round">'+fl+'</g></svg>';
        var fk=D.createElement('span'); fk.className='cf-flk'+(sp.className.indexOf('cf-icl-s')>=0?' cf-flk-s':''); fk.setAttribute('aria-hidden','true'); fk.setAttribute('data-for',el._cfId);
        fk.style.cssText='left:'+(L.l-fs*0.4-hb.left-host.clientLeft).toFixed(1)+'px;top:'+(L.base-fs*1.05-hb.top-host.clientTop).toFixed(1)+'px;width:'+fw+'px;height:'+fh+'px;background-image:url("data:image/svg+xml,'+encodeURIComponent(fsvg)+'")';
        host.insertBefore(fk,host.firstChild); }); }
    function frostNames(){ D.querySelectorAll(nameSel).forEach(function(n){ n.classList.add('cf-frost'); n.setAttribute('data-cf-frost',(n.innerText||n.textContent||'').replace(/[ \t\r\n]+/g,' ').trim());
      var hp=n.parentElement; if(hp){ if(getComputedStyle(hp).position==='static') hp.style.position='relative'; hp.classList.add('cf-flk-host'); try{ hangIcicles(n,hp); }catch(e){} } }); }
    if(D.fonts&&D.fonts.ready) D.fonts.ready.then(function(){ setTimeout(function(){ frostNames(); frostHeads(); },50); });
    frostNames(); setTimeout(frostNames,1500); addEventListener('resize',function(){ setTimeout(frostNames,60); });
    var hSel='main h1, main h2, article h1, article h2, .hero h1, .hero h2, section h1, section h2, .stage h1';
    function frostHeads(){ D.querySelectorAll(hSel).forEach(function(h){ if(h.closest('nav,header .cfbar,.cfside,.side,.topbar,footer,dialog,button,.cf-frost')||h.classList.contains('cf-frost')) return;
        if(!h.classList.contains('cf-hf')){ var pc=getComputedStyle(h,'::after').content; if(pc&&pc!=='none'&&pc!=='normal') return; }
        var t=(h.innerText||'').replace(/[ \t\r\n]+/g,' ').trim(); if(!t||t.length>140) return; h.setAttribute('data-cf-frost',t);
        if(!h.classList.contains('cf-hf')){ h.classList.add('cf-hf'); if(io) io.observe(h); else h.classList.add('cf-run'); } try{ hangIcicles(h); }catch(e){} }); }
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ var h=e.target;
        if(e.isIntersecting&&e.intersectionRatio>0.6){ if(!h.classList.contains('cf-run')){ void h.offsetWidth; h.classList.add('cf-run'); } }
        else if(!e.isIntersecting){ h.classList.remove('cf-run'); } }); },{threshold:[0,0.6]}):null;
    try{ new MutationObserver(function(){ frostHeads(); frostNames(); }).observe(root,{attributes:true,attributeFilter:['data-theme']}); }catch(e){}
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
