// 종합 시안의 공용 동작(메뉴 · 복사 · 옆으로 넘기는 띠 · 케이스 단계)
(function(){
  var root=document.documentElement, site=document.getElementById('site');
  var mb=document.getElementById('menuBtn'), mn=document.getElementById('mnav'), cur=document.getElementById('curName');
  function menu(open){ mn.hidden=!open; mb.setAttribute('aria-expanded',open); root.classList.toggle('menu-open',open); mb.querySelector('.sr').textContent=open?'메뉴 닫기':'메뉴 열기'; }
  mb.addEventListener('click',function(){ menu(mn.hidden); });
  addEventListener('keydown',function(e){ if(e.key==='Escape' && !mn.hidden) menu(false); });
  mn.addEventListener('click',function(e){ if(e.target.closest('a')) menu(false); });
  function onScroll(){ site.classList.toggle('ontop', root.classList.contains('v-blog') && scrollY < 420); }
  function head(){ root.style.setProperty('--head', Math.ceil(site.getBoundingClientRect().height)+'px'); }
  head(); addEventListener('resize',head);
  addEventListener('scroll',onScroll,{passive:true}); onScroll();
  document.querySelectorAll('.copy').forEach(function(b){ b.addEventListener('click',function(){
    function done(){ b.classList.add('done'); setTimeout(function(){b.classList.remove('done');},1600); }
    function sel(){ var r=document.createRange(); r.selectNodeContents(b); var s=getSelection(); s.removeAllRanges(); s.addRange(r); }
    try{ navigator.clipboard.writeText(b.dataset.v).then(done,sel); }catch(e){ sel(); }
  });});
  // 옆으로 넘기는 띠: 들어올 때 오른쪽에서 차례로 미끄러지고(ease-out), 한 번 살짝 밀렸다 돌아온다
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, narrow=matchMedia('(max-width:640px)');
  function easeOut(t){return 1-Math.pow(1-t,3);}
  function nudge(el){ if(el.scrollWidth<=el.clientWidth+4) return; var snap=el.style.scrollSnapType; el.style.scrollSnapType='none';
    var d=Math.min(64,el.scrollWidth-el.clientWidth), t0=null, dur=1100;
    function f(t){ if(!t0) t0=t; var p=Math.min(1,(t-t0)/dur); var x=p<.45?easeOut(p/.45)*d:d*(1-easeOut((p-.45)/.55)); el.scrollLeft=x; if(p<1) requestAnimationFrame(f); else el.style.scrollSnapType=snap; }
    requestAnimationFrame(f); }
  function edges(el){ var m=el.scrollWidth-el.clientWidth; el.classList.toggle('end',m>4&&el.scrollLeft>=m-4); el.classList.toggle('mid',el.scrollLeft>4&&el.scrollLeft<m-4); }
  document.querySelectorAll('.xs').forEach(function(el){
    [].forEach.call(el.children,function(c,i){c.style.setProperty('--i',i);});
    el.addEventListener('scroll',function(){edges(el);},{passive:true});
    if(reduce||!narrow.matches||!('IntersectionObserver' in window)) return;
    el.classList.add('ready');
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; io.disconnect();
      el.classList.add('in'); setTimeout(function(){ nudge(el); },900+el.children.length*90); }); },{threshold:.35});
    io.observe(el);
  });
  // 테마 버튼: Auto → Light → Dark. 판이 실제로 바뀌면 버튼에서 원이 퍼지며 새 판이 드러난다
  var tb=document.getElementById('themeBtn'), tl=document.getElementById('themeLabel'), T=window.__theme;
  if(tb&&T){
    var NAME={auto:'Auto',light:'Light',dark:'Dark'}, NEXT={auto:'light',light:'dark',dark:'auto'};
    function hm(t){ return t?new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):''; }
    function paint(s,anim){ var m=T.mode; tl.textContent=NAME[m]; if(anim){ tl.classList.remove('swap'); void tl.offsetWidth; tl.classList.add('swap'); }
      var now=root.dataset.theme==='dark'?'다크':'라이트';
      var tip=m==='auto'?('자동 · 지금 '+now+(s&&s.rise?' · 일출 '+hm(s.rise)+' · 일몰 '+hm(s.set):'')):(m==='light'?'라이트 고정':'다크 고정');
      tb.title=tip+' (누르면 '+NAME[NEXT[m]]+')'; tb.setAttribute('aria-label','테마: '+tip+'. 누르면 '+NAME[NEXT[m]]); }
    paint(T.apply(),false);
    tb.addEventListener('click',function(){
      var before=root.dataset.theme, s;
      function run(){ s=T.set(NEXT[T.mode]); }
      var b=tb.getBoundingClientRect(), x=b.left+b.width/2, y=b.top+b.height/2;
      var probe=NEXT[T.mode], willChange=probe==='auto'?null:(probe!==before);
      if(document.startViewTransition && !reduce && willChange!==false){
        var vt=document.startViewTransition(run);
        vt.ready.then(function(){ if(root.dataset.theme===before) return;
          var R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
          root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+R+'px at '+x+'px '+y+'px)']},{duration:620,easing:'cubic-bezier(.22,.61,.36,1)',pseudoElement:'::view-transition-new(root)'}); });
        vt.updateCallbackDone.then(function(){ paint(s,true); });
      } else { run(); paint(s,true); }
    });
    setInterval(function(){ if(T.mode==='auto') paint(T.apply(),false); },60000);
  }
  var steps=document.querySelectorAll('#portfolio .step'), bars=document.querySelectorAll('.cprog i');
  if('IntersectionObserver' in window){
    var so=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; var i=+e.target.dataset.i;
      steps.forEach(function(s,k){s.classList.toggle('on',k<=i);}); bars.forEach(function(b,k){b.classList.toggle('on',k<=i);}); }); },{rootMargin:'-45% 0px -45% 0px'});
    steps.forEach(function(s){so.observe(s);});
  }
})();
