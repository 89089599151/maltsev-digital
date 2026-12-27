'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-width:760px)');
const menu=$('.menu'),nav=$('#nav');
function setMenu(open){
 nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
}
menu.onclick=e=>{setMenu(!nav.classList.contains('open'));if(nav.classList.contains('open')&&!e.detail)nav.querySelector('a').focus()};
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))setMenu(false)});
mobile.addEventListener('change',()=>setMenu(false));
document.addEventListener('keydown',e=>{
 if(!nav.classList.contains('open'))return;
 if(e.key==='Escape'){setMenu(false);menu.focus()}
 if(e.key==='Tab'&&e.target===nav.lastElementChild&&!e.shiftKey){e.preventDefault();setMenu(false);menu.focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('nav,.menu'))setMenu(false)});
function openDialog(d){
 if(!d.open)d.showModal();
 d.scrollTop=0;
}
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
});
all('.privacy').forEach(b=>b.onclick=()=>openDialog($('#legal')));
let plan='start';
const packages=all('.plans details');
packages.forEach((section,i)=>{
 section.addEventListener('toggle',()=>{
  if(!section.open)return;
  plan=section.dataset.plan;
  packages.forEach(el=>{if(el!==section)el.open=false});
  $('.object').style.setProperty('--spin',i*40+'deg');
 });
});
const calc=$('#calc'),brief=$('#brief'),request=$('#request'),costForm=$('#costForm'),pages=$('#pages'),format=$('#package');
const rubles=new Intl.NumberFormat('ru-RU',{useGrouping:'always'});
const money=n=>rubles.format(n)+' ₽';
// Keep explicit choices independent from automatic upgrades and included options.
let requestedPlan=plan;
const extras=new Set();
let chosen=null,detailsText='',fromBrief=false;
for(const [id,[name,val]] of Object.entries(options)){
 const label=document.createElement('label');
 label.innerHTML='<input type="checkbox" name="extra" value="'+id+'"><span>'+name+'</span><small>'+money(val)+'</small>';
 $('#options').append(label);
}
const costFields=$('.costFields');
function indicateMore(){
 $('#moreOptions').hidden=costFields.scrollHeight-costFields.clientHeight-costFields.scrollTop<12;
}
new ResizeObserver(indicateMore).observe(costFields);
costFields.addEventListener('scroll',indicateMore,{passive:true});
function compute(){
 const quote=estimate(requestedPlan,Number(pages.value),[...extras]);
 const n=quote.pages;
 format.value=quote.plan;
 $('#minus').disabled=n<=1;$('#plus').disabled=n>=50;
 const limit=tariffs[quote.plan].pages;
 const auto=quote.plan!==requestedPlan;
 $('#limit').textContent=quote.plan==='start'?'Со второй страницы — тариф «Сайт компании».':
  (auto?'Со второй страницы — тариф «Сайт компании». ':'')+'Включено до '+limit+' страниц. Каждая следующая стоит 5 000 ₽.';
 all('#options input').forEach(box=>{
  box.disabled=quote.included.includes(box.value);
  box.checked=box.disabled||extras.has(box.value);
  box.closest('label').querySelector('small').textContent=box.disabled?'Включено':money(options[box.value][1]);
 });
 quote.duration=n>limit?'Срок уточним':quote.time;
 $('#time').textContent=quote.duration;
 $('output').textContent='от '+money(quote.cost);
 if(calc.open)indicateMore();
 return quote;
}
const defaultPages={start:1,business:5,premium:10};
function showCalc(){
 fromBrief=brief.open;
 if(fromBrief)brief.close();
 const saved=chosen&&(fromBrief||chosen.requestedPlan===plan);
 requestedPlan=saved?chosen.requestedPlan:plan;
 pages.value=saved?chosen.pages:defaultPages[requestedPlan];
 extras.clear();
 if(saved)chosen.selected.forEach(id=>extras.add(id));
 compute();openDialog(calc);
 costFields.scrollTop=0;
 indicateMore();
}
calc.addEventListener('close',()=>{if(fromBrief){fromBrief=false;if(!brief.open)showBrief()}});
all('[data-calc]').forEach(b=>b.onclick=showCalc);
format.onchange=()=>{requestedPlan=format.value;pages.value=defaultPages[requestedPlan];compute()};
costForm.addEventListener('input',({target})=>{
 if(target===format)return;
 if(target.name==='extra'){
  if(target.checked)extras.add(target.value);else extras.delete(target.value);
 }
 compute();
});
pages.onchange=()=>{pages.value=compute().pages};
$('#minus').onclick=()=>{pages.stepDown();compute()};$('#plus').onclick=()=>{pages.stepUp();compute()};
costForm.onsubmit=e=>{
 e.preventDefault();chosen={...compute(),requestedPlan};fromBrief=false;calc.close();
 const timing=chosen.duration===chosen.time?'Срок '+chosen.time:chosen.duration;
 detailsText=chosen.name+', '+chosen.pages+' стр.\nСтоимость от '+money(chosen.cost)+'\n'+timing;
 if(chosen.selected.length) detailsText+='\nДополнительно: '+chosen.selected.map(id=>options[id][0]).join(', ');
 $('#removeCost').hidden=false;
 $('#estimateInfo').textContent=detailsText;
 $('#estimateInfo').hidden=false;
 $('#addCost').textContent='Изменить расчёт';
 showBrief();
};
$('#removeCost').onclick=()=>{
 chosen=null;detailsText='';$('#estimateInfo').hidden=true;$('#estimateInfo').textContent='';
 $('#removeCost').hidden=true;$('#addCost').textContent='Добавить расчёт';$('#addCost').focus()
};
function showBrief(){
 $('#ready').hidden=true;request.hidden=false;$('#briefHead').textContent='Обсудить проект';
 openDialog(brief);
}
all('[data-contact]').forEach(b=>b.onclick=showBrief);
$('#back').onclick=()=>{showBrief();request.elements.person.focus()};
const fields=all('#request input:not([type=checkbox]), #request textarea');
for(let field of fields)field.oninput=()=>field.setCustomValidity('');
request.onsubmit=e=>{
 e.preventDefault();
 for(let field of fields){
  if(!field.value.trim()){field.setCustomValidity('Заполните это поле');field.reportValidity();return}
 }
 const [name,rawContact,task]=fields.map(x=>x.value.trim());
 const contact=rawContact.replace(/^(?:https?:\/\/)?t\.me\/([a-z][a-z0-9_]{3,31})\/?$/i,'@$1');
 const phone=/^\+?[\d\s()-]+$/.test(contact)&&/^\d{7,15}$/.test(contact.replace(/\D/g,''));
 const telegram=/^@?[a-z][a-z0-9_]{3,31}$/i.test(contact);
 const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
 if(!phone&&!telegram&&!email){
  const reply=request.elements.reply;
  reply.setCustomValidity('Введите @логин, ссылку t.me, почту или телефон с кодом страны.');
  reply.reportValidity();return;
 }
 const msg=['Здравствуйте, Сергей! Меня зовут '+name+'.',task,detailsText,'Связаться со мной: '+contact].filter(Boolean).join('\n\n');
 const links=makeLinks(msg);
 $('#ready textarea').value=msg;$('#openTG').href=links.tg;$('#openMail').href=links.mail;
 $('#briefHead').textContent='Сообщение готово';request.hidden=true;$('#ready').hidden=false;$('#feedback').textContent='';brief.scrollTop=0;$('#openTG').focus();
};
$('#copy').onclick=async()=>{
 const target=$('#ready textarea');
 try{await navigator.clipboard.writeText(target.value)}catch{
  target.focus();target.select();target.setSelectionRange(0,target.value.length);
  if(!document.execCommand?.('copy')){$('#feedback').textContent='Текст выделен. Выберите «Копировать».';return}
 }
 $('#feedback').textContent='Текст скопирован';
};
const viewer=$('#viewer'), slides=[
 ['home','Первый экран'],['mobile','Мобильная версия'],['services','Услуги и цены'],['calc','Расчёт стоимости']
];
let index=0;
const mini=$('#enlarge .caseScreen'),large=$('#viewer .caseScreen');
const notes=all('.workcopy p span');
function makeLayer(position){
 const [key,name]=slides[position];
 const img=new Image(1728,1092);
 img.className='caseStill';
 img.dataset.screen=key;
 img.alt=name;
 img.decoding='async';
 img.src='assets/case-'+key+'.webp?v='+(key==='home'?'portrait-1':'optics-1');
 return img;
}
function drawCase(box){
 // The two faded edges in the tilted preview use the neighbouring screenshots.
 const positions=box===mini?[0,-1,1]:[0];
 const keep=new Set();
 for(const offset of positions){
  const n=(index+offset+slides.length)%slides.length;
  const layer=box.querySelector('[data-screen="'+slides[n][0]+'"]')||makeLayer(n);
  layer.classList.toggle('before',offset<0);
  layer.classList.toggle('after',offset>0);
  if(!layer.parentNode)box.append(layer);
  keep.add(layer);
  if(!offset&&!reduce.matches)layer.animate([{opacity:.4},{opacity:1}],{duration:260});
 }
 for(const layer of [...box.children])if(!keep.has(layer))layer.remove();
}
const zoomButton=$('#zoom');
function setZoom(zoomed,x=.5,y=.5){
 viewer.classList.toggle('zoomed',zoomed);
 zoomButton.title=zoomed?'Показать целиком':'Приблизить';
 zoomButton.setAttribute('aria-label',zoomButton.title);
 large.scrollLeft=large.scrollWidth*x-large.clientWidth/2;
 large.scrollTop=large.scrollHeight*y-large.clientHeight/2;
}
function slide(delta){
 index=(index+delta+slides.length)%slides.length;
 const [,name]=slides[index];
 notes.forEach((note,i)=>note.setAttribute('aria-hidden',String(i!==index)));
 $('.caseTitle span').textContent=name;
 $('#enlarge').setAttribute('aria-label','Увеличить экран проекта «'+name+'»');
 $('#counter').textContent=[index+1,slides.length].map(n=>String(n).padStart(2,'0')).join(' / ');
 if(viewer.open){
  $('#viewer .gallerybar span').textContent=name;
  drawCase(large);
  setZoom(false);
 }else drawCase(mini);
}
all('.prev').forEach(b=>b.onclick=()=>slide(-1));all('.next').forEach(b=>b.onclick=()=>slide(1));
$('#enlarge').onclick=()=>{openDialog(viewer);slide(0)};
viewer.onclose=()=>{setZoom(false);large.replaceChildren();drawCase(mini)};
zoomButton.onclick=()=>setZoom(!viewer.classList.contains('zoomed'));
large.onclick=e=>{
 const rect=large.getBoundingClientRect();
 setZoom(!viewer.classList.contains('zoomed'),(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
};
viewer.onkeydown=e=>{
 if(e.target===large&&viewer.classList.contains('zoomed'))return;
 if(e.key==='ArrowRight')slide(1);
 if(e.key==='ArrowLeft')slide(-1);
};
for(const el of [large,$('figure')]){
 let start;
 el.addEventListener('touchstart',e=>{
  start=e.touches.length===1&&!viewer.classList.contains('zoomed')?e.touches[0]:null;
 },{passive:true});
 el.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>55&&Math.abs(dy)<45)slide(dx>0?-1:1);
  start=null;
 },{passive:true});
}
let seed=424;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
all('.stars').forEach(el=>{
 for(let i=0;i<72;i++){
  const p=document.createElement('i'),size=(i%11?1:2);
  p.style.cssText='left:'+rand()*100+'%;top:'+rand()*100+'%;width:'+size+'px;height:'+size+'px;opacity:'+(rand()*.53+.07);
  el.append(p);
 }
});
const sheets=all('.floating .pane'),hero=$('.hero'),floater=$('.floating');
let x=0,y=0,px=0,py=0,raf=0,visible=true;
function frame(){
 raf=0;
 if(reduce.matches||!visible){sheets.forEach(el=>el.style.removeProperty('transform'));return}
 px+=(x-px)*.078;py+=(y-py)*.078;
 const t=Math.max(0,Math.min(1,-hero.getBoundingClientRect().top/hero.offsetHeight));
 sheets.forEach((item,i)=>{
  const depth=i-1,dx=(depth*18+10)*px-depth*t*(mobile.matches?36:78);
  const dy=(depth*14+12)*py+t*(15-depth*57);
  item.style.transform='translate3d('+dx+'px,'+dy+'px,0) rotate('+(px*1.6+depth*t*8)+'deg)';
 });
 if(Math.abs(x-px)+Math.abs(y-py)>.002)queue();
}
function queue(){if(!raf)raf=requestAnimationFrame(frame)}
hero.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||mobile.matches||reduce.matches)return;x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5;queue()});
hero.addEventListener('pointerleave',()=>{x=y=0;queue()});
addEventListener('scroll',()=>{if(visible&&!reduce.matches)queue()},{passive:true});
reduce.addEventListener('change',queue);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;floater.style.animationPlayState=visible?'running':'paused';queue()}).observe(hero);
if(!reduce.matches)sheets.forEach((item,i)=>item.animate([{transform:'translate('+(i-1)*38+'px,'+(i-1)*26+'px) rotate('+(i-1)*8+'deg)'},{transform:'none'}],{duration:1300,easing:'cubic-bezier(.16,1,.3,1)'}));
// The heading remains available to screen readers during the visual reveal.
async function typeHeading(){
 const root=document.documentElement;
 if(!root.classList.contains('typing'))return;
 const title=$('#mainTitle');
 let timer;
 function finish(){
  clearTimeout(timer);
  root.classList.remove('typing');
  title.style.removeProperty('--edge');
  removeEventListener('resize',finish);
  reduce.removeEventListener('change',finish);
 }
 try{
  await document.fonts.load('380 64px Onest',title.textContent);
  if(reduce.matches||!root.classList.contains('typing')||scrollY>0)return finish();
  const range=document.createRange(),node=title.firstChild;
  const left=title.getBoundingClientRect().left;
  range.setStart(node,0);
  const edges=Array.from(node.data,(_,i)=>{
   range.setEnd(node,i+1);
   return range.getBoundingClientRect().right-left;
  });
  addEventListener('resize',finish);
  reduce.addEventListener('change',finish);
  let i=0;
  function next(){
   title.style.setProperty('--edge',edges[i]+'px');
   const delay=node.data[i]===' '?115:65;
   i++;
   timer=setTimeout(i===edges.length?finish:next,i===edges.length?155:delay);
  }
  next();
 }catch{finish()}
}
typeHeading();


new IntersectionObserver(([entry],observer)=>{
 if(entry.isIntersecting){if(!mini.firstChild)drawCase(mini);observer.disconnect()}
},{rootMargin:'500px'}).observe(mini);
function route(){
 const hash=location.hash.slice(1);
 if(['plans','pricing'].includes(hash))$('#services').scrollIntoView();
 if(hash==='process'){const d=all('.faqList details')[1];d.open=true;d.scrollIntoView()}
 if(hash==='calculator'){document.querySelector('#services').scrollIntoView();showCalc()}
 if(hash==='privacy')openDialog($('#legal'));
 if(hash==='request')showBrief();
 const preselect=new URLSearchParams(location.search).get('plan');
 if(preselect&&Object.hasOwn(tariffs,preselect)&&(!hash||hash==='contacts')){plan=preselect;showCalc()}
}
addEventListener('hashchange',route);route();

// Ease discrete mouse-wheel steps without changing the page's scroll container.
function setupWheelScroll(){
 const enabled=matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
 let raf=0,from=0,to=0,start=0,last=0,previousFrame=0,precisionUntil=0;
 function stop(){
  cancelAnimationFrame(raf);
  raf=0;
 }
 function tick(){
  raf=0;
  if(Math.abs(scrollY-last)>1||document.querySelector('dialog[open]'))return;
  previousFrame=performance.now();
  const t=Math.min(1,(previousFrame-start)/320);
  const top=to+(from-to)*(1-t)**3;
  window.scrollTo({top,behavior:'instant'});
  last=scrollY;
  if(t<1&&Math.abs(to-last)>.5)raf=requestAnimationFrame(tick);
 }
 function wheel(e){
  const mode=e.deltaMode,dy=e.deltaY,now=performance.now();
  if(!e.cancelable||e.defaultPrevented||!dy||e.deltaX||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
     document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable],nav.open')){
   stop();return;
  }
  // Leave small, fractional and momentum deltas in the same gesture to the OS.
  if(mode===0&&(Math.abs(dy)<40||Math.abs(dy-Math.round(dy))>.01||now<precisionUntil)){
   precisionUntil=now+120;
   stop();return;
  }
  const delta=dy*(mode===1?16:mode===2?innerHeight:1);
  const max=document.documentElement.scrollHeight-document.documentElement.clientHeight;
  const current=scrollY;
  const carry=raf&&Math.abs(current-last)<=1&&(to-current)*delta>0;
  const end=Math.max(0,Math.min(max,(carry?to:current)+delta));
  if(end===current){stop();return}
  e.preventDefault();
  from=last=current;
  to=end;
  // A new step just before paint must not erase the elapsed frame time.
  if(!carry)previousFrame=now;
  start=Math.max(previousFrame,now-32);
  if(!raf)raf=requestAnimationFrame(tick);
 }
 function sync(){
  stop();
  if(enabled.matches)window.addEventListener('wheel',wheel,{passive:false});
  else window.removeEventListener('wheel',wheel);
 }
 for(const event of ['pointerdown','touchstart','keydown','hashchange','pagehide','resize']){
  window.addEventListener(event,stop,{passive:true,capture:true});
 }
 enabled.addEventListener('change',sync);
 sync();
}
setupWheelScroll();

