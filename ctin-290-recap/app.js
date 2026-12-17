(()=>{'use strict';const $=s=>document.querySelector(s);const data=JSON.parse($('#lessonData').textContent);const state={attention:'equal',paths:'door',placement:'center',depth:'deep',context:'wide',trace:false,grid:false};
function part(id,sel){return $('#scene-'+id).querySelector(sel)}
function describe(id,text){$('#note-'+id).textContent=text;$('#scene-'+id).setAttribute('aria-label',text)}
function apply(id){if(id==='attention'){let v=state.attention;part(id,'.door').style.fill=v==='door'?'#fff9bc':'#9cae9b';part(id,'.friend-b').style.filter=v==='friend'?'drop-shadow(0 0 11px #fff49a)':'none';part(id,'.back').style.opacity=v==='friend'?'.45':'1';describe(id,v==='door'?'The doorway is now much lighter than the wall around it. Its contrast can give a small element stronger emphasis.':v==='friend'?'The blue friend is highlighted while the distant scenery is quieter. This changes emphasis without moving the character.':'A quieter doorway competes less strongly. Notice your own first look; the image does not force every viewer to agree.')}
if(id==='paths'){let door=state.paths==='door';part(id,'.path').setAttribute('d',door?'M90 420 526 260H585L285 420Z':'M90 420 434 302H488L285 420Z');part(id,'.trace').setAttribute('d',door?'M190 395 551 268':'M190 395 461 306');part(id,'.trace').style.opacity=state.trace?'1':'0';describe(id,door?'The path aims toward the doorway. The optional dashed overlay traces one possible route for your eye.':'The path now ends near the blue friend. The route and destination change together.')}
if(id==='placement'){let x=state.placement==='center'?360:480;part(id,'.friend-b').setAttribute('transform',`translate(${x} 240)`);part(id,'.grid').style.opacity=state.grid?'.55':'0';describe(id,x===360?'The blue friend is centered. Centering may create a strong emphasis; it is not automatically a mistake.':'The blue friend sits near the right third. More space opens on the left. Compare what that space contributes.')}
if(id==='depth'){let s=$('#sharp').value;['front','mid','back'].forEach(k=>part(id,'.'+k).style.filter=state.depth==='shallow'&&k!==s?'url(#soft-depth)':'none');describe(id,state.depth==='deep'?'Deep focus: near, middle, and far layers are sharp. The objects have not moved.':'Shallow focus: the '+({front:'foreground plant',mid:'middle-ground friends',back:'background house'}[s])+' stays sharp while the other layers soften. Position and sharpness are different variables.')}
if(id==='context'){let v=state.context;part(id,'.world').setAttribute('transform',v==='close'?'translate(-460 -220) scale(2.1)':'');part(id,'.back').style.opacity=v==='isolate'?'.26':'1';part(id,'.friend-a').style.opacity=v==='isolate'?'.36':'1';part(id,'.front').style.opacity=v==='isolate'?'.3':'1';part(id,'.friend-b').style.filter=v==='isolate'?'drop-shadow(0 0 12px #fff7a0)':'none';describe(id,v==='close'?'Closer framing: the blue friend is easier to inspect, but less of the route and setting is visible.':v==='isolate'?'Focal isolation: light and reduced background emphasis make the blue friend stand out. This illustrates the course shorthand “Blue Lock (visual).”':'A broad view shows the people, route, and destination together. It can establish their spatial relationship.')}
}
document.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',()=>{let id=b.dataset.demo;state[id]=b.dataset.value;document.querySelectorAll(`[data-demo="${id}"]`).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));apply(id)}));
$('#traceToggle').onclick=()=>{state.trace=!state.trace;$('#traceToggle').setAttribute('aria-pressed',state.trace);$('#traceToggle').textContent=state.trace?'Hide guide overlay':'Show guide overlay';apply('paths')};
$('#gridToggle').onclick=()=>{state.grid=!state.grid;$('#gridToggle').setAttribute('aria-pressed',state.grid);$('#gridToggle').textContent=state.grid?'Hide thirds grid':'Show thirds grid';apply('placement')};$('#sharp').onchange=()=>apply('depth');
$('#gap').oninput=()=>{let n=Number($('#gap').value);part('space','.friend-b').setAttribute('transform',`translate(${254+n} 240)`);$('#gapValue').textContent=n<140?'Closer together':n>260?'Farther apart':'Open space between them';describe('space',`The people are ${n<140?'closer together':n>260?'farther apart':'separated by open space'}. What reading does that suggest to you, and what else would you need to know?`)};
document.querySelectorAll('[data-q]').forEach(b=>b.addEventListener('click',()=>{let l=data.lessons.find(x=>x.id===b.dataset.q),i=Number(b.dataset.answer);document.querySelectorAll(`[data-q="${l.id}"]`).forEach(x=>{x.classList.remove('selected','chosen-fit');x.setAttribute('aria-pressed',String(x===b))});b.classList.add(i===l.correct?'chosen-fit':'selected');$('#feedback-'+l.id).textContent=l.feedback[i]}));
function studio(){let gap=Number($('#studioGap').value),v=$('#studioLight').value,p=$('#studioPalette').value;part('studio','.friend-b').setAttribute('transform',`translate(${254+gap} 240)`);part('studio','.door').style.fill=v==='door'?'#fff9bc':'#ead397';part('studio','.mid').style.filter=v==='together'?'drop-shadow(0 0 9px #fff6ac)':'none';part('studio','.back').style.opacity=v==='together'?'.65':'1';const svg=$('#scene-studio');const colors={garden:['#cceee7','#96c4b9','#f6dfb6','#526aa4','#f28159'],night:['#2d3558','#485878','#69748b','#474678','#c9a2be'],sun:['#ffdaa0','#dab586','#fbe9bb','#887dc0','#ef8054']}[p];svg.querySelector('rect').setAttribute('fill',colors[0]);part('studio','.back > path').setAttribute('fill',colors[1]);part('studio','.world > path').setAttribute('fill',colors[2]);part('studio','.back > rect').setAttribute('fill',colors[3]);part('studio','.back > path:nth-of-type(2)').setAttribute('fill',colors[4]);svg.setAttribute('aria-label',`Your scene: friends ${gap<140?'closer together':gap>260?'farther apart':'separated by open space'}; emphasis on ${v}; ${p} palette.`);}
// Keep two independent versions of the same shot. Only this device sees the drafts.
const tools=['studioGap','studioLight','studioPalette'];
const defaults=[['150','together','garden'],['305','door','night']];
const storeKey='ctin290-recap-takes-v1';
let takes=defaults.map(a=>a.slice()),current=0,pins=[null,null];
const validTake=t=>Array.isArray(t)&&t.length===3&&t.every((v,i)=>typeof v==='string'&&
  (i ? Array.from($('#'+tools[i]).options).some(o=>o.value===v) : /^\d+$/.test(v)&&Number(v)>=55&&Number(v)<=360));
try{
  const saved=JSON.parse(localStorage.getItem(storeKey));
  if(saved && Array.isArray(saved.takes) && saved.takes.length===2 && saved.takes.every(validTake)){
    takes=saved.takes;current=saved.current===1?1:0;
  }
}catch{}
const lab=$('#make .lab'), scene=$('#scene-studio');
$('#make .eyebrow').textContent='YOUR TURN · TWO SHOTS, ONE QUESTION';
const shotBar=document.createElement('div');
shotBar.className='shot-bar';
shotBar.innerHTML='<div class="shot-picks"><button id="shotA" type="button"><span>A</span> <span class="shot-thumb"></span></button><button id="shotB" type="button"><span>B</span> <span class="shot-thumb"></span></button></div>'+
  '<div class="shot-actions"><button id="duplicateShot"></button><button id="undoShot" hidden>Undo copy</button><button id="compareShots">Try a viewer test ↗</button></div>';
lab.prepend(shotBar);
const brief=document.createElement('p');
brief.className='shot-brief';
brief.textContent='Edit either shot. To isolate one choice, copy A to B, then change just the spacing, light or palette.';
shotBar.prepend(brief);
const after=document.createElement('div');
after.innerHTML='<p class="shot-diff" id="shotDiff" role="status"></p><button type="button" id="savePair">Save both shots as SVG</button><p id="shotStatus" class="micro"></p>';
lab.append(after);
const shortcut=document.createElement('a');
shortcut.className='quiet shot-shortcut';shortcut.href='#make';shortcut.textContent='Direct two versions of one scene →';
$('.hero .quiet').before(shortcut);

// Clone local SVG references too. Duplicate pattern IDs would make the exported
// pair and the browser resolve different definitions for the second shot.
function snapshot(id){
  const clone=scene.cloneNode(true);
  clone.id=id;
  clone.querySelectorAll('[id]').forEach(node=>{
    const old=node.id;node.id=id+'-'+old;
    clone.querySelectorAll('[fill],[filter],[style]').forEach(el=>{
      for(const attr of ['fill','filter','style']){
        const value=el.getAttribute(attr);
        if(value && value.includes('#'+old))el.setAttribute(attr,value.replaceAll('#'+old,'#'+node.id));
      }
    });
  });
  return clone;
}
const buttons=[$('#shotA'),$('#shotB')];
let undo=null;
function remember(){
  try{localStorage.setItem(storeKey,JSON.stringify({takes,current}));$('#shotStatus').textContent='Both shots stay in this browser. Save a copy to take them with you.';}
  catch{$('#shotStatus').textContent='Storage is unavailable here. Save both shots before you leave.';}
}
function selectShot(i){
  current=i;
  tools.forEach((id,k)=>$('#'+id).value=takes[i][k]);
  buttons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===i));b.setAttribute('aria-label','Edit shot '+('AB'[j]));});
  $('#duplicateShot').textContent=i?'Copy B to A':'Copy A to B';
  studio();
}
function thumbnail(i){
  const s=snapshot('preview-'+i);s.setAttribute('aria-hidden','true');
  buttons[i].querySelector('.shot-thumb').replaceChildren(s);
}
function differences(){
  const changes=['spacing','emphasis','palette'].filter((_,i)=>takes[0][i]!==takes[1][i]);
  $('#shotDiff').textContent=changes.length?'You changed '+changes.join(' + ')+'. What pulls your eye first?':'Both frames match. Change one thing and see where your eye goes.';
}
function refresh(){
  takes[current]=tools.map(id=>$('#'+id).value);
  pins[current]=null;
  studio();thumbnail(current);differences();remember();
}
tools.forEach(id=>$('#'+id).addEventListener('input',refresh));
buttons.forEach((b,i)=>b.onclick=()=>{selectShot(i);remember();});
$('#duplicateShot').onclick=()=>{
  const dest=1-current;
  undo={index:dest,take:takes[dest].slice(),pin:pins[dest]};
  takes[dest]=takes[current].slice();selectShot(dest);refresh();
  $('#undoShot').hidden=false;
};
$('#undoShot').onclick=()=>{
  if(!undo)return;
  takes[undo.index]=undo.take;selectShot(undo.index);refresh();pins[current]=undo.pin;
  $('#undoShot').hidden=true;undo=null;buttons[current].focus();
};
const initial=current;
[0,1].forEach(i=>{selectShot(i);thumbnail(i);});selectShot(initial);differences();remember();

const viewer=document.createElement('dialog');
viewer.className='shot-viewer';viewer.setAttribute('aria-labelledby','viewerTitle');
viewer.innerHTML='<div class="shot-head"><h2 id="viewerTitle">What did you notice first?</h2><button id="leaveTest">Return to studio</button></div>'+
  '<p>Look at each frame. Tap where your eye landed first, then tell the maker what drew you there.</p>'+
  '<div class="shot-duo"></div><p id="pinStatus" role="status"></p><button id="resetPins">Clear marks</button>';
document.body.append(viewer);
function mark(svg,point){
  svg.querySelector('.gaze')?.remove();
  if(!point)return;
  const g=document.createElementNS(svg.namespaceURI,'g');g.setAttribute('class','gaze');
  g.setAttribute('transform','translate('+point[0]+' '+point[1]+')');
  for(const [r,c,sw] of [[19,'#16272d',7],[19,'#fff',3],[4,'#ffca45',7]]){
    const circle=document.createElementNS(svg.namespaceURI,'circle');
    for(const [k,v] of Object.entries({r,stroke:c,'stroke-width':sw,fill:'none'}))circle.setAttribute(k,v);
    g.append(circle);
  }
  svg.append(g);
}
function pinText(){
  const n=pins.filter(Boolean).length;
  $('#pinStatus').textContent=n===2?'Both marked. What made your eye move or stay put?':n?'One marked. Try the other frame.':'Use a pointer, or press the arrow keys in each frame to place a mark.';
}
function openTest(){
  const container=viewer.querySelector('.shot-duo');container.replaceChildren();
  for(let i=0;i<2;i++){
    const b=document.createElement('button');b.className='shot-target';b.type='button';
    const svg=buttons[i].querySelector('svg').cloneNode(true);
    svg.id='viewer-'+i;
    svg.querySelectorAll('[id]').forEach(n=>{const old=n.id;n.id='viewer-'+old;svg.querySelectorAll('[fill]').forEach(e=>e.setAttribute('fill',e.getAttribute('fill').replace('#'+old,'#'+n.id)));});
    svg.removeAttribute('aria-label');mark(svg,pins[i]);
    b.setAttribute('aria-label','Place first look on frame '+('AB'[i]));
    b.append(svg,document.createTextNode('Frame '+('AB'[i])));container.append(b);
    function set(x,y){
      pins[i]=[Math.max(0,Math.min(720,Math.round(x))),Math.max(0,Math.min(420,Math.round(y)))];
      mark(svg,pins[i]);pinText();
    }
    b.onclick=e=>{
      if(e.detail===0){if(!pins[i])set(360,210);return;}
      const rect=svg.getBoundingClientRect();
      if(e.clientY>=rect.top && e.clientY<=rect.bottom)set((e.clientX-rect.left)*720/rect.width,(e.clientY-rect.top)*420/rect.height);
    };
    b.onkeydown=e=>{
      const step={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if(!step)return;
      e.preventDefault();const [x,y]=pins[i]||[360,210];set(x+step[0]*15,y+step[1]*15);
    };
  }
  pinText();viewer.showModal();
}
$('#resetPins').onclick=()=>{pins=[null,null];viewer.querySelectorAll('.gaze').forEach(n=>n.remove());pinText();};
$('#compareShots').onclick=openTest;$('#viewerMode').onclick=openTest;$('#viewerMode').textContent='Show both frames without notes';
$('#leaveTest').onclick=()=>viewer.close();
viewer.onclose=()=>{
  $('#shotStatus').textContent=pins.some(Boolean)?'First looks marked. Open the viewer again or save both shots to keep the marks.':'Back in the studio. Try changing one choice.';
};
$('#savePair').onclick=()=>{
  const ns='http://www.w3.org/2000/svg',pair=document.createElementNS(ns,'svg');
  pair.setAttribute('viewBox','0 0 1488 500');pair.setAttribute('width','1488');pair.setAttribute('height','500');
  const page=document.createElementNS(ns,'rect');page.setAttribute('width','100%');page.setAttribute('height','100%');page.setAttribute('fill','#fffdf6');pair.append(page);
  buttons.forEach((b,i)=>{
    const s=b.querySelector('svg').cloneNode(true),x=16+736*i;
    for(const [k,v] of Object.entries({x,y:16,width:720,height:420}))s.setAttribute(k,v);
    s.removeAttribute('aria-hidden');mark(s,pins[i]);pair.append(s);
    const title=document.createElementNS(ns,'text');title.setAttribute('x',x);title.setAttribute('y',476);
    title.setAttribute('fill','#17272d');title.setAttribute('font-size',24);title.setAttribute('font-family','sans-serif');
    title.textContent='CTIN 290   /   Frame '+('AB'[i]);pair.append(title);
  });
  download(new XMLSerializer().serializeToString(pair),'image/svg+xml','My-CTIN-290-pair.svg');
};

function download(text,type,name){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$('#saveScene').onclick=()=>{let s=$('#scene-studio').cloneNode(true);s.setAttribute('xmlns','http://www.w3.org/2000/svg');download(new XMLSerializer().serializeToString(s),'image/svg+xml','My-CTIN-290-scene.svg')};
const fields=['intent','change','noticed'];fields.forEach(id=>{try{$('#'+id).value=localStorage.getItem('ctin290-recap-'+id)||''}catch(e){}$('#'+id).addEventListener('input',()=>{try{localStorage.setItem('ctin290-recap-'+id,$('#'+id).value);$('#saveState').textContent='Notes saved in this browser only. Use “Save my reflection” to keep a separate copy. Nothing is submitted.'}catch(e){$('#saveState').textContent='Browser storage is unavailable. Use “Save my reflection” before leaving to keep your notes.'}})});
$('#saveReflection').onclick=()=>download('CTIN 290 · My visual experiment\nOptional reflection, not submitted or graded.\n\n'+takes.map((t,i)=>'Frame '+('AB'[i])+' · spacing '+t[0]+' · '+t[1]+' · '+t[2]).join('\n')+'\n\n'+fields.map((id,i)=>['My intention','I changed / because','My viewer noticed / I now notice'][i]+':\n'+$('#'+id).value).join('\n\n'),'text/plain;charset=utf-8','My-CTIN-290-reflection.txt');
$('#termSearch').oninput=()=>{let q=$('#termSearch').value.trim().toLowerCase(),n=0;document.querySelectorAll('.term-entry').forEach(e=>{e.hidden=!e.textContent.toLowerCase().includes(q);if(!e.hidden)n++});$('#termResult').textContent=q?(n?`${n} matching terms. Open one to explore.`:'No term found. Try a shorter word, like “focus” or “space”.'):'Open any term for its meaning and a place to try it.'};
document.querySelectorAll('.load-video').forEach(b=>b.onclick=()=>{const slot=b.parentElement.querySelector('.video-slot');if(slot.firstChild){slot.replaceChildren();b.textContent='Play here';return}const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(b.dataset.video)+'?cc_load_policy=1&rel=0';frame.title=b.dataset.title+' video player';frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;slot.append(frame);b.textContent='Close player'});
$('#printGuide').onclick=()=>window.print();$('#offlineSave').onclick=async()=>{const note=$('#offlineStatus');if(!('serviceWorker'in navigator)||!/^https?:$/.test(location.protocol)){note.textContent='Use the downloadable PDF for phone access or open the downloaded HTML in a desktop browser. Offline browser storage is unavailable here.';return}try{note.textContent='Saving the guide and illustrated PDF for this browser…';await navigator.serviceWorker.register('./sw.js');const reg=await navigator.serviceWorker.ready;const ready=await caches.open('ctin290-recap-v1');await ready.addAll(['./','./style.css','./app.js','./assets/bigwalk4.jpg','./assets/wilmot1.jpg','./CTIN-290-Visual-Field-Guide.pdf']);note.textContent='Saved for offline use in this browser. Videos still need internet. Keep the downloaded PDF too: devices can clear browser storage.'}catch(e){note.textContent='This browser could not save the full offline copy. Download the PDF or complete pack instead; the guide is still available online.'}};
['attention','paths','placement','depth','context'].forEach(apply);
})();
