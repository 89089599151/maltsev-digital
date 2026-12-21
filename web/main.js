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
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
let chosen=null,detailsText='',fromBrief=false;
for(const [id,[name,val]] of Object.entries(options)){
 const label=document.createElement('label');
 label.innerHTML='<input type="checkbox" name="extra" value="'+id+'"><span>'+name+'</span><small>'+money(val)+'</small>';
 $('#options').append(label);
}
function compute(){
 let n=Number(pages.value)||1;
 const selection=all('#options input').filter(x=>x.checked).map(x=>x.value);
 const quote=estimate(format.value,n,selection);
 if(quote.plan!==format.value)format.value=quote.plan;
 $('#minus').disabled=n<=1;$('#plus').disabled=n>=50;
 const limit=tariffs[quote.plan].pages;
 $('#limit').textContent=quote.plan==='start'?'От двух страниц действует тариф «Сайт компании».':'В пакете до '+limit+' страниц. Каждая следующая стоит 5 000 ₽.';
 all('#options input').forEach(box=>{
  box.disabled=quote.included.includes(box.value);
  box.closest('label').querySelector('small').textContent=box.disabled?'Включено':money(options[box.value][1]);
 });
 $('#time').textContent=n>limit?'Срок уточним':quote.time;
 $('output').textContent='от '+money(quote.cost);
 return quote;
}
function showCalc(){
 fromBrief=brief.open;
 if(fromBrief)brief.close();
 const saved=chosen&&(fromBrief||chosen.plan===plan);
 format.value=saved?chosen.plan:plan;
 pages.value=saved?chosen.pages:({start:1,business:5,premium:10})[format.value];
 all('#options input').forEach(x=>x.checked=!!saved&&chosen.selected.includes(x.value));
 compute();openDialog(calc);
 $('.costFields').scrollTop=0;
}
calc.addEventListener('close',()=>{if(fromBrief){fromBrief=false;if(!brief.open)showBrief()}});
all('[data-calc]').forEach(b=>b.onclick=showCalc);
format.onchange=()=>{pages.value=({start:1,business:5,premium:10})[format.value];compute()};
costForm.addEventListener('input',e=>{if(e.target!==format)compute()});
pages.onchange=()=>{pages.value=compute().pages;compute()};
$('#minus').onclick=()=>{pages.stepDown();compute()};$('#plus').onclick=()=>{pages.stepUp();compute()};
costForm.onsubmit=e=>{
 e.preventDefault();chosen=compute();fromBrief=false;calc.close();
 detailsText=chosen.name+' · '+chosen.pages+' стр. · от '+money(chosen.cost);
 if(chosen.selected.length) detailsText+='\nДополнительно: '+chosen.selected.map(id=>options[id][0]).join(', ');
 $('#removeCost').hidden=false;
 $('#addCost').textContent='Изменить расчёт · от '+money(chosen.cost);
 showBrief();
};
$('#removeCost').onclick=()=>{
 chosen=null;detailsText='';$('#removeCost').hidden=true;$('#addCost').textContent='Добавить расчёт';$('#addCost').focus()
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
 const reply=request.elements.reply;
 if(!/^(?:@?[a-zA-Z][a-zA-Z0-9_]{3,31}|[^\s@]+@[^\s@]+\.[^\s@]+|\+?[\d\s()\-]{7,26})$/.test(reply.value.trim())||(/^[\d\s()+-]+$/.test(reply.value.trim())&&reply.value.replace(/\D/g,'').length<7)){reply.setCustomValidity('Укажите логин, телефон или почту');reply.reportValidity();return}
 const [name,contact,task]=fields.map(x=>x.value.trim());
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
// Snapshot only the sections used by the case, before visitors interact with the form.
function section(selector){
 const el=$(selector).cloneNode(true);
 el.querySelectorAll('img').forEach(img=>img.loading='eager');
 el.querySelectorAll('[style]').forEach(node=>{if(!node.closest('.stars'))node.removeAttribute('style')});
 return el.outerHTML;
}
function caseContent(){
 compute();
 const heroView=section('header')+section('.hero'),servicesView=section('#services');
 const calcView=calc.cloneNode(true);
 calcView.setAttribute('open','');
 const style=$('head style,head link[rel="stylesheet"]').outerHTML;
 const start='<!doctype html><html lang="ru"><head><meta charset="utf-8">'+style+
 '<style>html,body{scrollbar-gutter:auto;overflow:hidden;height:100%;scroll-behavior:auto}body{display:grid;align-content:center}*{transition:none!important}details[open]>* ,dialog[open]{animation:none!important}#calc{position:fixed;inset:0;margin:auto;box-shadow:0 0 0 200vw #030911bd}body:has(#calc) .services{filter:blur(7px)}@media(max-width:760px){.services{padding:10px 0}.object{width:53vw}.plans summary{padding-block:15px}.plans .pill{margin-top:20px}#about{min-height:100vh}}</style></head><body inert>'+section('.symbols');
 return {start,home:heroView,services:servicesView,calc:servicesView+calcView.outerHTML,about:section('#about')};
}
let views;
const scaler=new ResizeObserver(entries=>{
 for(const {target,contentRect} of entries)if(contentRect.width)target.style.setProperty('--scale',contentRect.width/1440);
});
// Phones use flat captures, including the expanded view. A live mobile slide
// otherwise embeds three documents inside the transformed carousel.
const stills=matchMedia('(max-width:760px), (pointer:coarse) and (hover:none)');
function makeLayer(position){
 const [key,name]=slides[position];
 if(stills.matches){
  const img=new Image(1296,819);
  img.className='caseStill still-'+key;
  img.alt='';
  img.decoding='async';
  img.src='assets/case-'+key+'.webp';
  return img;
 }
 const layer=document.createElement('span');
 layer.className='caseLayer '+key;
 // Keep a still visible until all embedded pages have loaded.
 const mobileView=key==='mobile';
 const parts=mobileView?['home','services','about']:[key];
 let pending=parts.length;
 layer.style.backgroundImage='url("assets/case-'+key+'.webp")';
 layer.classList.add('loading');
 for(const part of parts){
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox','allow-same-origin');
  frame.tabIndex=-1;
  frame.title=name;
  frame.width=mobileView?390:1440;frame.height=mobileView?822:910;
  frame.onload=()=>{
   if(--pending)return;
   layer.classList.remove('loading');
   layer.style.removeProperty('background-image');
  };
  frame.srcdoc=views.start+views[part]+'</body></html>';
  layer.append(frame);
 }
 return layer;
}
function drawCase(box){
 // Keep existing iframes mounted when a neighbouring screen becomes active.
 const positions=box===mini?[0,-1,1]:[0];
 const keep=new Set();
 let current;
 for(const offset of positions){
  const n=(index+offset+slides.length)%slides.length;
  const layer=box.querySelector((stills.matches?'.still-':'.caseLayer.')+slides[n][0])||makeLayer(n);
  layer.classList.toggle('before',offset<0);
  layer.classList.toggle('after',offset>0);
  if(!offset)current=layer;
  if(!layer.parentNode)box.append(layer);
  keep.add(layer);
 }
 for(const layer of [...box.children])if(!keep.has(layer))layer.remove();
 if(!stills.matches){
  box.style.setProperty('--scale',box.clientWidth/1440);
  scaler.observe(box);
 }
 if(!reduce.matches)current.animate([{opacity:.3},{opacity:1}],{duration:320});
}
const mini=$('#enlarge .caseScreen'),large=$('#viewer .caseScreen');
stills.addEventListener('change',()=>{
 for(const box of [mini,large]){
  if(!box.firstChild)continue;
  scaler.unobserve(box);
  box.replaceChildren();
  drawCase(box);
 }
});
function slide(delta){
 index=(index+delta+slides.length)%slides.length;
 const [,name]=slides[index];
 $('.caseTitle span').textContent=name;
 $('#counter').textContent=[index+1,slides.length].map(n=>String(n).padStart(2,'0')).join(' / ');
 $('#viewer .gallerybar span').textContent=name;
 drawCase(viewer.open?large:mini);
}
all('.prev').forEach(b=>b.onclick=()=>slide(-1));all('.next').forEach(b=>b.onclick=()=>slide(1));
$('#enlarge').onclick=()=>{openDialog(viewer);slide(0)};
viewer.onclose=()=>{large.replaceChildren();drawCase(mini)};
viewer.onkeydown=e=>{if(e.key==='ArrowRight')slide(1);if(e.key==='ArrowLeft')slide(-1)};
for(const el of [viewer,$('figure')]){
 let x,y;
 el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dy)<45)slide(dx>0?-1:1)},{passive:true});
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
views=caseContent();
// The heading is always present for screen readers and for the static case preview.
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

