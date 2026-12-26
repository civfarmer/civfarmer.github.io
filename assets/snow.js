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
    /* ice: each word is drawn once onto a canvas as clear, cracked ice with a rimed edge, and that picture sits exactly over
       the real text. Only the picture's outline moves as it freezes and thaws, so the animation stays smooth on phones. */
    st.textContent='.cf-frost,.cf-hf{position:relative}'+
      '.cf-icew{position:absolute;display:block;pointer-events:none;overflow:hidden;left:calc(-1*var(--cf-pad,0px));top:calc(-1*var(--cf-pad,0px) - var(--cf-h,40px)*.26);width:var(--cf-w,0);height:calc(var(--cf-h,40px)*1.26);-webkit-mask:url("'+"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20200%20100%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22f%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23fff%22%20stop-opacity%3D%220%22/%3E%3Cstop%20offset%3D%22.07%22%20stop-color%3D%22%23fff%22%20stop-opacity%3D%22.6%22/%3E%3Cstop%20offset%3D%22.14%22%20stop-color%3D%22%23fff%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath%20fill%3D%22url%28%23f%29%22%20d%3D%22M0%209%20L8%204%20L15%2011%20L23%203%20L31%209%20L38%205%20L46%2012%20L55%204%20L63%2010%20L70%202%20L79%209%20L88%205%20L95%2012%20L104%203%20L112%2010%20L120%205%20L128%2011%20L137%203%20L145%209%20L153%204%20L161%2012%20L170%205%20L178%2010%20L186%203%20L194%209%20L200%206%20L200%20100%20L0%20100%20Z%22/%3E%3C/svg%3E"+'") no-repeat 0 0/100% 100%;mask:url("'+"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20200%20100%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22f%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23fff%22%20stop-opacity%3D%220%22/%3E%3Cstop%20offset%3D%22.07%22%20stop-color%3D%22%23fff%22%20stop-opacity%3D%22.6%22/%3E%3Cstop%20offset%3D%22.14%22%20stop-color%3D%22%23fff%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath%20fill%3D%22url%28%23f%29%22%20d%3D%22M0%209%20L8%204%20L15%2011%20L23%203%20L31%209%20L38%205%20L46%2012%20L55%204%20L63%2010%20L70%202%20L79%209%20L88%205%20L95%2012%20L104%203%20L112%2010%20L120%205%20L128%2011%20L137%203%20L145%209%20L153%204%20L161%2012%20L170%205%20L178%2010%20L186%203%20L194%209%20L200%206%20L200%20100%20L0%20100%20Z%22/%3E%3C/svg%3E"+'") no-repeat 0 0/100% 100%;transform:translate3d(0,calc(var(--cf-h,40px)*1.02),0);will-change:transform}'+
      '.cf-stale>.cf-icew,.cf-stale>.cf-icl,.cf-stale+.cf-icl{visibility:hidden}'+
      '.cf-icei{position:absolute;display:block;left:0;top:calc(var(--cf-h,40px)*.26);width:100%;height:var(--cf-h,40px);background:var(--cf-ice,none) no-repeat 0 0/100% 100%;transform:translate3d(0,calc(var(--cf-h,40px)*-1.02),0);will-change:transform}'+
      '.cf-hf.cf-run .cf-icew,.cf-frost .cf-icew{animation:cf-icew 22s infinite;animation-delay:var(--cf-dl,0s)}.cf-hf.cf-run .cf-icei,.cf-frost .cf-icei{animation:cf-icei 22s infinite;animation-delay:var(--cf-dl,0s)}'+
      '@keyframes cf-icew{0%{transform:translate3d(0,calc(var(--cf-h,40px)*1.02),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}20%{transform:translate3d(0,calc(var(--cf-h,40px)*0.72),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}38%,56%{transform:translate3d(0,calc(var(--cf-h,40px)*0.00),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}74%{transform:translate3d(0,calc(var(--cf-h,40px)*0.68),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}90%,100%{transform:translate3d(0,calc(var(--cf-h,40px)*1.02),0)}}@keyframes cf-icei{0%{transform:translate3d(0,calc(var(--cf-h,40px)*-1.02),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}20%{transform:translate3d(0,calc(var(--cf-h,40px)*-0.72),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}38%,56%{transform:translate3d(0,calc(var(--cf-h,40px)*-0.00),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}74%{transform:translate3d(0,calc(var(--cf-h,40px)*-0.68),0);animation-timing-function:cubic-bezier(.4,0,.6,1)}90%,100%{transform:translate3d(0,calc(var(--cf-h,40px)*-1.02),0)}}'+
      /* icicles grow once the letters have frozen, drip as they melt, and are gone before the next freeze */
      '.cf-icl{position:absolute;display:block;pointer-events:none;z-index:1;background-repeat:no-repeat;background-size:100% 100%;transform-origin:50% 0;transform:scaleY(0);opacity:0}'+
      '.cf-hf.cf-run .cf-icl,.cf-icl.cf-icl-s{animation:cf-icl 22s ease-in-out infinite;animation-delay:var(--cf-dl,0s)}'+
      '.cf-hf,.cf-flk-host{isolation:isolate}.cf-flk{position:absolute;display:block;pointer-events:none;z-index:-1;background-repeat:no-repeat;background-size:100% 100%;opacity:0}'+
      '.cf-hf.cf-run .cf-flk,.cf-flk.cf-flk-s{animation:cf-flk 22s ease-in-out infinite;animation-delay:var(--cf-dl,0s)}'+
      '@keyframes cf-flk{0%,3%{opacity:0;transform:translateY(-.12em) rotate(-4deg)}38%,58%{opacity:1;transform:none}90%,100%{opacity:0;transform:translateY(.1em) rotate(4deg)}}'+
      '@keyframes cf-icl{0%,26%{transform:scaleY(0);opacity:0}38%{transform:scaleY(.7);opacity:.95}50%{transform:scaleY(1);opacity:.95}64%{transform:scaleY(1.06) translateY(.03em);opacity:.55}76%,100%{transform:scaleY(1.1) translateY(.08em);opacity:0}}';
    D.head.appendChild(st);

    var TXI=new Image(), txReady=false; TXI.onload=function(){ txReady=true; setTimeout(function(){ frostNames(); frostHeads(); },30); }; TXI.src='/assets/img/frost.webp';
    function iceStyle(el){ var lt=root.getAttribute('data-theme')==='light', nm=el.classList.contains('cf-frost'), big=el.classList.contains('heroname');
      if(!lt) return {g:[[0,'rgba(240,249,255,.96)'],[.38,'rgba(175,214,246,.66)'],[.7,'rgba(118,172,228,.55)'],[1,'rgba(205,232,255,.85)']],tx:.9,sw:nm?.04:.035,sc:'rgba(236,247,255,.95)',sh:'rgba(150,205,255,.8)',sb:nm?.14:.1,sy:0};
      if(nm&&!big) return {g:[[0,'rgba(240,248,255,.8)'],[.3,'rgba(150,195,238,.5)'],[.64,'rgba(60,115,185,.55)'],[1,'rgba(30,75,140,.62)']],tx:.7,sw:.03,sc:'rgba(255,255,255,.92)',sh:'rgba(22,52,95,.85)',sb:.05,sy:.04};
      return {g:[[0,'rgba(255,255,255,.95)'],[.16,'rgba(236,245,253,.55)'],[.4,'rgba(190,215,238,.16)'],[.62,'rgba(160,195,230,.1)'],[.86,'rgba(225,238,250,.5)'],[1,'rgba(255,255,255,.92)']],tx:.75,sw:big?.035:.05,sc:'rgba(250,253,255,.97)',sh:'rgba(25,55,95,.6)',sb:.05,sy:.05}; }
    function renderIce(el){ var hb=el.getBoundingClientRect(); if(hb.width<2||hb.height<2) return; if(el.offsetWidth&&Math.abs(hb.width/el.offsetWidth-1)>0.01){ el._cfKeyL=null; return; }
      var fs=parseFloat(getComputedStyle(el).fontSize)||16, pad=Math.ceil(fs*0.35), W=Math.ceil(hb.width+pad*2), H=Math.ceil(hb.height+pad*2), R=Math.min(window.devicePixelRatio||1,2);
      var cv=D.createElement('canvas'); cv.width=Math.ceil(W*R); cv.height=Math.ceil(H*R); var c=cv.getContext('2d'); c.scale(R,R);
      var ic=D.createElement('canvas'); ic.width=cv.width; ic.height=cv.height; var x2=ic.getContext('2d'); x2.scale(R,R);
      var S=iceStyle(el), chars=[], tw=D.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), t, rg=D.createRange();
      while((t=tw.nextNode())){ var pe=t.parentElement; if(!pe||pe.closest('.cf-icl,.cf-flk,.cf-icew')) continue; var cs=getComputedStyle(pe); if(cs.display==='none'||cs.visibility==='hidden') continue;
        var font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily, txt=t.nodeValue;
        for(var i=0;i<txt.length;i++){ var ch=txt[i]; if(/\s/.test(ch)) continue; rg.setStart(t,i); rg.setEnd(t,i+1); var r=rg.getClientRects()[0]; if(!r||r.width<1) continue;
          var f2=parseFloat(cs.fontSize)||fs; chars.push({ch:ch,font:font,x:r.left-hb.left+pad,y:r.bottom-stems(ch,font).dsc-hb.top+pad,top:r.top-hb.top+pad,bot:r.bottom-hb.top+pad,fs:f2}); } }
      if(!chars.length) return;
      x2.textBaseline='alphabetic';
      chars.forEach(function(q){ var g=x2.createLinearGradient(0,q.top,0,q.bot); S.g.forEach(function(st){ g.addColorStop(st[0],st[1]); }); x2.font=q.font; x2.fillStyle=g; x2.fillText(q.ch,q.x,q.y); });
      if(txReady){ x2.save(); x2.globalCompositeOperation='source-atop'; x2.globalAlpha=S.tx; var pt=x2.createPattern(TXI,'repeat'); var k=(el.classList.contains('cf-frost')?0.24:0.38)*Math.max(1,fs/40);
        if(pt&&pt.setTransform&&window.DOMMatrix) pt.setTransform(new DOMMatrix([k,0,0,k,0,0])); x2.fillStyle=pt; x2.fillRect(0,0,W,H); x2.restore(); }
      /* rime: the outline is stroked a few times with tiny random offsets, which roughens it into crystals */
      var rnd=(function(sd){ return function(){ sd=(sd*16807)%2147483647; return sd/2147483647; }; })(7);
      x2.strokeStyle=S.sc; x2.lineJoin='round';
      chars.forEach(function(q){ x2.font=q.font; var lw=q.fs*S.sw;
        for(var p2=0;p2<4;p2++){ x2.globalAlpha=p2<3?0.45:0.85; x2.lineWidth=p2<3?lw:lw*0.55; var j=p2<3?q.fs*0.022:0; x2.strokeText(q.ch,q.x+(rnd()-0.5)*2*j,q.y+(rnd()-0.5)*2*j); }
        /* granular frost: dotted strokes, a little wider and jittered, so the edge looks furred with tiny crystals */
        x2.lineCap='round'; for(var p3=0;p3<3;p3++){ var u=Math.max(0.5,lw*0.5); x2.setLineDash([0.01,u*(2.5+rnd()*3.5)]); x2.lineDashOffset=rnd()*10; x2.globalAlpha=0.6; x2.lineWidth=lw*(0.9+p3*0.25);
          var j3=q.fs*0.03; x2.strokeText(q.ch,q.x+(rnd()-0.5)*2*j3,q.y+(rnd()-0.5)*2*j3); }
        x2.setLineDash([]); x2.lineCap='butt'; });
      x2.globalAlpha=1;
      c.shadowColor=S.sh; c.shadowBlur=Math.max(1.2,fs*S.sb); c.shadowOffsetY=fs*S.sy; c.drawImage(ic,0,0,W,H);
      var url; try{ url=cv.toDataURL('image/png'); }catch(e){ return; }
      el._cfKeyL=layoutKey(el); el.classList.remove('cf-stale');
      var w=el.querySelector(':scope>.cf-icew'); if(!w){ w=D.createElement('span'); w.className='cf-icew'; w.setAttribute('aria-hidden','true'); var inn=D.createElement('span'); inn.className='cf-icei'; w.appendChild(inn); el.appendChild(w); }
      el.style.setProperty('--cf-pad',pad+'px'); el.style.setProperty('--cf-w',W+'px'); el.style.setProperty('--cf-h',H+'px'); w.firstChild.style.setProperty('--cf-ice','url('+url+')'); }
    function clock(el){ el.style.setProperty('--cf-dl','-'+((Date.now()%22000)/1000).toFixed(2)+'s'); }

    /* where the words sit inside their element; if this changes (a section slides in, the menu opens, the window or font changes)
       the ice is redrawn so it never drifts off the letters */
    function layoutKey(el){ var hb=el.getBoundingClientRect(); if(hb.width<2||hb.height<2||getComputedStyle(el).visibility==='hidden') return 'hidden';
      var rg=D.createRange(), tw=D.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), t, a=null, z=null;
      while((t=tw.nextNode())){ var pe=t.parentElement; if(!pe||pe.closest('.cf-icl,.cf-flk,.cf-icew')) continue; var v=t.nodeValue, i=v.search(/\S/); if(i<0) continue;
        if(!a){ rg.setStart(t,i); rg.setEnd(t,i+1); a=rg.getClientRects()[0]; } var j=v.length-1; while(j>=0&&/\s/.test(v[j])) j--; rg.setStart(t,j); rg.setEnd(t,j+1); z=rg.getClientRects()[0]||z; }
      if(!a||!z) return 'hidden';
      var sx=el.offsetWidth?hb.width/el.offsetWidth:1;
      return [Math.round(hb.width),Math.round(hb.height),Math.round(a.left-hb.left),Math.round(a.top-hb.top),Math.round(z.right-hb.left),Math.round(z.bottom-hb.top),sx.toFixed(2),root.getAttribute('data-theme')].join(','); }
    function recheck(){ D.querySelectorAll('.cf-hf,.cf-frost').forEach(function(el){ var k=layoutKey(el); if(k==='hidden'||k===el._cfKeyL) return;
      el.classList.add('cf-stale'); /* hide the ice until it is redrawn, so it never shows off the letters */
      if(k.split(',')[6]!=='1.00'){ return; } /* mid-animation (scaled): wait for it to settle */
      if(el.classList.contains('cf-frost')) frostOne(el); else { try{ hangIcicles(el); }catch(e){} try{ renderIce(el); }catch(e){} } }); }
    setInterval(recheck,600);
    ['transitionend','animationend'].forEach(function(ev){ D.addEventListener(ev,function(e){ if(e.target&&e.target.classList&&/cf-/.test(e.target.className)) return; clearTimeout(recheck._t); recheck._t=setTimeout(recheck,60); },true); });
    D.addEventListener('click',function(){ setTimeout(recheck,120); setTimeout(recheck,700); },true);
    addEventListener('resize',function(){ clearTimeout(recheck._r); recheck._r=setTimeout(recheck,150); });
    var nameSel='.nm, .heroname, .cfbar-nm'+(/^\/CV\//i.test(location.pathname)?', .stage h1':'');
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
      while((t=tw.nextNode())){ var pe=t.parentElement; if(!pe||pe.closest('.cf-icl,.cf-flk,.cf-icew')||!pe.offsetParent&&getComputedStyle(pe).position!=='fixed') continue;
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
    var seen=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; var n=e.target, r=n.getBoundingClientRect(), k=Math.round(r.width)+'x'+Math.round(r.height)+(root.getAttribute('data-theme')||'');
        if(n._cfKey!==k){ n._cfKey=k; frostOne(n); } }); }):null;
    function frostOne(n){ var hp=n.parentElement; clock(n); if(hp){ if(getComputedStyle(hp).position==='static') hp.style.position='relative'; hp.classList.add('cf-flk-host'); clock(hp); try{ hangIcicles(n,hp); }catch(e){} } try{ renderIce(n); }catch(e){} }
    function frostNames(){ D.querySelectorAll(nameSel).forEach(function(n){ if(!n.classList.contains('cf-frost')&&seen) seen.observe(n); n.classList.add('cf-frost'); n.setAttribute('data-cf-frost',(n.innerText||n.textContent||'').replace(/[ \t\r\n]+/g,' ').trim()); n._cfKey=null; frostOne(n); }); }
    if(D.fonts&&D.fonts.ready) D.fonts.ready.then(function(){ setTimeout(function(){ frostNames(); frostHeads(); },50); });
    /* a name inside a closed menu can't be measured; draw its ice once the menu is opened */
    D.addEventListener('click',function(){ setTimeout(function(){ D.querySelectorAll('.cf-frost').forEach(function(n){ if(!n.querySelector(':scope>.cf-icew')) frostOne(n); }); },420); },true);
    addEventListener('load',function(){ setTimeout(function(){ frostNames(); frostHeads(); },100); });
    frostNames(); setTimeout(frostNames,700); setTimeout(frostNames,1500); addEventListener('resize',function(){ setTimeout(frostNames,60); });
    var hSel='main h1, main h2, article h1, article h2, .hero h1, .hero h2, section h1, section h2, .stage h1';
    function frostHeads(){ D.querySelectorAll(hSel).forEach(function(h){ if(h.closest('nav,header .cfbar,.cfside,.side,.topbar,footer,dialog,button,.cf-frost')||h.classList.contains('cf-frost')) return;
        if(!h.classList.contains('cf-hf')){ var pc=getComputedStyle(h,'::after').content; if(pc&&pc!=='none'&&pc!=='normal') return; }
        var t=(h.innerText||'').replace(/[ \t\r\n]+/g,' ').trim(); if(!t||t.length>140) return; h.setAttribute('data-cf-frost',t);
        if(!h.classList.contains('cf-hf')){ h.classList.add('cf-hf'); if(io) io.observe(h); else { clock(h); h.classList.add('cf-run'); } } try{ hangIcicles(h); }catch(e){} try{ renderIce(h); }catch(e){} }); }
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ var h=e.target;
        if(e.isIntersecting&&e.intersectionRatio>0.6){ if(!h.classList.contains('cf-run')){ clock(h); void h.offsetWidth; h.classList.add('cf-run'); } }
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
