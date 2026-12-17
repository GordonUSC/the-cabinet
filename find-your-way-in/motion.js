/* Shared motion for both editions. Content is fully visible without this file. */
(function(){
  var d=document.documentElement, reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.classList.remove('nojs'); d.classList.add('js'); if(reduce) d.classList.add('calm');
  var vids=[].slice.call(document.querySelectorAll('video[data-loop]'));
  vids.forEach(function(v){ if(reduce||('IntersectionObserver' in window)){v.removeAttribute('autoplay');v.pause();return}
    v.muted=true; var p=v.play(); if(p&&p.catch)p.catch(function(){}); });
  if(!('IntersectionObserver' in window)){[].forEach.call(document.querySelectorAll('.rv,.door'),function(x){x.classList.add('in','open')});return}
  // play loops only while on screen
  var vio=new IntersectionObserver(function(es){es.forEach(function(e){ if(d.classList.contains('calm')){e.target.pause();return;} if(e.isIntersecting){var p=e.target.play();if(p&&p.catch)p.catch(function(){})}else e.target.pause()})},{threshold:.05});
  vids.forEach(function(v){vio.observe(v)});
  // staggered reveals
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in','open');io.unobserve(e.target)}})},{threshold:.2,rootMargin:'0px 0px -6% 0px'});
  [].forEach.call(document.querySelectorAll('.rv,.door'),function(x){io.observe(x)});
  // count-up numbers
  [].forEach.call(document.querySelectorAll('[data-count]'),function(el){
    var to=+el.getAttribute('data-count'), suf=el.getAttribute('data-suffix')||'';
    var cio=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;cio.disconnect(); if(d.classList.contains('calm')){return}
      var t0=performance.now(),dur=1400;(function f(t){var k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=Math.round(to*e).toLocaleString()+suf;if(k<1)requestAnimationFrame(f)})(t0)},{threshold:.6});
    cio.observe(el)});
  // hero parallax and fade
  var hero=document.querySelector('.hero .media'); if(hero&&!reduce&&window.matchMedia('(min-width: 900px)').matches){var tick=false;
    addEventListener('scroll',function(){if(d.classList.contains('calm')||tick)return;tick=true;requestAnimationFrame(function(){var y=scrollY;hero.style.transform='translate3d(0,'+(y*.35)+'px,0) scale(1.04)';tick=false})},{passive:true})}
})();
/* interaction layer: wish, door finder, reply cards */
(function(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TO='gbellamyai@gmail.com';
  function openDoor(id){var d=document.getElementById(id);if(!d)return;
    [].forEach.call(document.querySelectorAll('.door.pick'),function(x){x.classList.remove('pick')});
    d.classList.add('open','in','pick'); d.scrollIntoView({behavior:document.documentElement.classList.contains('calm')?'auto':'smooth',block:'start'});
    setTimeout(function(){d.classList.remove('pick')},4000); try{d.focus({preventScroll:true})}catch(e){}}
  [].forEach.call(document.querySelectorAll('a[href^="#"]'),function(a){a.addEventListener('click',function(e){var id=a.getAttribute('href').slice(1);if(document.getElementById(id)&&document.getElementById(id).classList.contains('door')){e.preventDefault();openDoor(id);history.replaceState(null,'','#'+id)}})});
  // confetti
  var cv=document.getElementById('confetti'),cx=cv&&cv.getContext&&cv.getContext('2d');
  function burst(){if(!cx||document.documentElement.classList.contains('calm'))return;var W=cv.width=innerWidth*devicePixelRatio,H=cv.height=innerHeight*devicePixelRatio;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
    var C=['#ff3d8b','#ff8a3d','#ffd166','#7ee0b5','#1fb6d6','#b9a6ff','#fff7ee'],P=[];
    for(var i=0;i<180;i++)P.push({x:W/2,y:H*.62,vx:(Math.random()-.5)*26*devicePixelRatio,vy:-(Math.random()*24+10)*devicePixelRatio,r:(Math.random()*6+4)*devicePixelRatio,c:C[i%C.length],a:Math.random()*6,s:(Math.random()-.5)*.4});
    var t0=performance.now();(function f(t){var k=(t-t0)/1300;cx.clearRect(0,0,W,H);P.forEach(function(p){p.vy+=.7*devicePixelRatio;p.vx*=.985;p.x+=p.vx;p.y+=p.vy;p.a+=p.s;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.globalAlpha=Math.max(0,1-k);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()});if(k<1)requestAnimationFrame(f);else cx.clearRect(0,0,W,H)})(t0)}
  var w=document.querySelector('.wish'); if(w){w.hidden=false;w.addEventListener('click',function(){burst();w.classList.add('done');w.textContent='✨ 56 candles out. Now tap your way in above.';var f=document.querySelector('.nav');setTimeout(function(){f&&f.scrollIntoView({behavior:document.documentElement.classList.contains('calm')?'auto':'smooth',block:'center'})},reduce?0:1400)})}
  // One visitor can say yes to several invitations without sending several notes.
  const forms=Array.from(document.querySelectorAll('form.reply'));
  if(!forms.length)return;
  const hero=document.querySelector('.hero-in');
  const stageNames=forms.map(f=>f.dataset.door);
  const picks=forms.flatMap(f=>Array.from(f.querySelectorAll('input[name=pick]')));
  const selected=()=>picks.filter(x=>x.checked);
  const panel=document.createElement('dialog');
  panel.className='invite-note';
  panel.setAttribute('aria-labelledby','noteTitle');
  panel.innerHTML='<div class="invite-bar"><span>Gordon Bellamy ★ 56</span><button type="button" id="closeNote">Close ×</button></div>'+
    '<h2 id="noteTitle">Count me in.</h2>'+
    '<p class="invite-intro">One note for everything you’d like to do together.</p>'+
    '<div id="chosenWays"></div><div id="noteFields">'+
    '<label>Your name<input id="visitorName" autocomplete="name" maxlength="70" placeholder="First and last name"></label>'+
    '<label>A detail to make it happen <small>Optional</small><textarea id="visitorDetail" rows="2" maxlength="450" placeholder="Where, when or what could we try together?"></textarea></label>'+
    '<label>Your note to Gordon’s team<textarea id="visitorNote" rows="6" readonly></textarea></label>'+
    '<p class="invite-to">To <a href="mailto:'+TO+'">'+TO+'</a></p>'+
    '<div class="invite-actions"><a class="btn" id="composeNote">Open email draft</a><button class="btn alt" id="copyNote" type="button">Copy note</button></div>'+
    '<p id="replyStatus" role="status"></p><p class="invite-help">Review and send in your email app. Your entries stay on this page until you copy the note or open a draft. We don’t save a copy on this site.</p></div>'+
    '<button id="moreWays" type="button">Choose another way in</button>';
  document.body.append(panel);
  const get=id=>document.getElementById(id);
  const name=get('visitorName'),detail=get('visitorDetail'),preview=get('visitorNote'),link=get('composeNote');
  const dock=document.createElement('button');dock.hidden=true;dock.className='invite-dock';dock.type='button';
  dock.setAttribute('aria-haspopup','dialog');document.body.append(dock);
  const quick=document.createElement('div');quick.className='invite-fast';
  quick.innerHTML='<p>What fits your life right now?</p><div></div><small>Pick one to start a note. Add more anytime.</small>';
  hero.querySelector('.lede').after(quick);
  const openLabel='Review my note';
  const selectedIn=f=>Array.from(f.querySelectorAll('input[name=pick]:checked'));
  let lastTrigger;
  function writeNote(){
    const active=forms.filter(f=>selectedIn(f).length);
    const who=name.value.trim(), extra=detail.value.trim();
    const lines=active.map(f=>f.dataset.door+' — '+selectedIn(f).map(x=>x.value).join(', '));
    const body=['Hi Gordon!', 'Here’s what I’m interested in.', lines.join('\n'), extra, who].filter(Boolean).join('\n\n');
    preview.value=body;get('replyStatus').textContent='';
    const sub='Birthday door '+(active[0]?.dataset.door||'')+': '+who;
    const href='mailto:'+TO+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
    if(!active.length || !who || href.length>1900){
      link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.tabIndex=0;
      if(href.length>1900)get('replyStatus').textContent='This note may be too long for an email link. Copy it into a new message instead.';
    }else{link.href=href;link.removeAttribute('aria-disabled');link.removeAttribute('tabindex');}
  }
  function sync(){
    const n=selected().length;
    dock.hidden=!n;dock.textContent=openLabel+'  ·  '+n+(n===1?' choice':' choices')+'  ↗';
    document.body.classList.toggle('has-invites',!!n);
    const list=get('chosenWays');list.replaceChildren();
    forms.forEach((f,i)=>{
      const items=selectedIn(f),count=f.querySelector('.rt');
      count.textContent='I’m in for'+(items.length?'  /  '+items.length+' selected':'');
      if(!items.length)return;
      const section=document.createElement('div');
      section.className='invite-group';
      section.style.setProperty('--tag',getComputedStyle(f.closest('.door')).getPropertyValue('--c'));
      const title=document.createElement('b');title.textContent=stageNames[i];section.append(title);
      for(const pick of items){
        const chip=document.createElement('button');chip.type='button';chip.textContent=pick.value+' ×';
        chip.setAttribute('aria-label','Remove '+pick.value+' from '+stageNames[i]);
        chip.onclick=()=>{
          const index=[...list.querySelectorAll('button')].indexOf(chip);pick.checked=false;sync();
          const left=list.querySelectorAll('button');
          (left[Math.min(index,left.length-1)]||get('moreWays')).focus();
        };
        section.append(chip);
      }
      list.append(section);
    });
    if(!n)list.textContent='Your note is empty. Pick a way to spend time together.';
    get('noteFields').hidden=!n;
    writeNote();
  }
  function openNote(trigger){
    lastTrigger=trigger;sync();
    if(typeof panel.showModal==='function')panel.showModal();else panel.setAttribute('open','');
    panel.scrollTop=0;get('closeNote').focus({preventScroll:true});
  }
  function closeNote(){
    if(typeof panel.close==='function')panel.close();else panel.removeAttribute('open');
    if(lastTrigger&&!lastTrigger.hidden)lastTrigger.focus({preventScroll:true});else quick.querySelector('button').focus();
  }
  dock.onclick=()=>openNote(dock);
  get('closeNote').onclick=closeNote;
  get('moreWays').onclick=()=>{closeNote();const nav=hero.querySelector('.nav');nav.scrollIntoView({block:'center'});nav.querySelector('a').focus({preventScroll:true});};
  for(const [id,value,label] of [
    ['reconnect','A call','20 min · Catch up'],
    ['usc','Mentor a team','1 hour · Mentor a team'],
    ['ggp','Make an intro','Make an intro']
  ]){
    const pick=Array.from(get(id).querySelectorAll('[name=pick]')).find(x=>x.value===value);
    if(!pick)continue;
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.setAttribute('aria-haspopup','dialog');
    button.onclick=()=>{pick.checked=true;openNote(button);};
    quick.querySelector('div').append(button);
  }
  forms.forEach(f=>{
    f.querySelector('.nl').remove();
    const submit=f.querySelector('[type=submit]');submit.textContent=openLabel;submit.setAttribute('aria-haspopup','dialog');
    f.querySelector('.hint').textContent='Combine choices from any stage. You decide when to send.';
    f.hidden=false;
    f.onchange=()=>{f.querySelector('.ok').textContent='';sync();};
    f.onsubmit=e=>{
      e.preventDefault();
      if(!selected().length){f.querySelector('.ok').textContent='Pick at least one way to join.';f.querySelector('input').focus();return;}
      openNote(submit);
    };
  });
  function checkName(){
    if(name.value.trim())return true;
    get('replyStatus').textContent='Please add your name so Gordon knows who’s in.';name.focus();return false;
  }
  name.oninput=detail.oninput=writeNote;
  link.onclick=e=>{if(!checkName()||!link.hasAttribute('href'))e.preventDefault();};
  link.onkeydown=e=>{if(!link.hasAttribute('href')&&e.key==='Enter')link.click();};
  get('copyNote').onclick=async()=>{
    if(!checkName())return;
    try{await navigator.clipboard.writeText(preview.value);get('replyStatus').textContent='Copied. Paste your note into a message to '+TO+'.';}
    catch{preview.focus();preview.select();get('replyStatus').textContent='Your note is selected. Choose Copy, then paste it into your email app.';}
  };
  sync();window.addEventListener('pageshow',e=>{if(e.persisted)sync();});

})();

/* pause motion */
(function(){var b=document.querySelector('.pause'),d=document.documentElement;if(!b)return;b.hidden=false;
  function set(on){d.classList.toggle('calm',on);b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'Play motion':'Pause motion';
    [].forEach.call(document.querySelectorAll('video[data-loop]'),function(v){var rect=v.getBoundingClientRect();if(on||rect.bottom<=0||rect.top>=innerHeight)v.pause();else{var p=v.play();if(p&&p.catch)p.catch(function(){})}})}
  var mq=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');if(mq&&mq.matches)set(true);
  if(mq&&mq.addEventListener)mq.addEventListener('change',function(e){set(e.matches)});
  b.addEventListener('click',function(){set(!d.classList.contains('calm'))});
  window.__calm=function(){return d.classList.contains('calm')};
})();
