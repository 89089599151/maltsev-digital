'use strict';
const tariffs = {
  start: {name:'Лендинг', cost:29000, pages:1, time:'7–10 рабочих дней'},
  business:{name:'Сайт компании',cost:69000,pages:8,time:'3–4 недели'},
  premium:{name:'Индивидуальный сайт',cost:129000,pages:15,time:'5–7 недель'}
};
const options = {
  copy:['Тексты для сайта',12000],motion:['Анимация и 3D',19000],
  lang:['Версия на втором языке',15000],crm:['CRM или онлайн-оплата',14000],support:['Поддержка на 3 месяца',9000]
};
function estimate(plan,n,extras){
  const pages=Math.max(1,Math.min(50,Math.trunc(n)||1));
  if(plan==='start' && pages>1) plan='business';
  const base=tariffs[plan];
  const included=plan==='premium'?['motion','crm']:[];
  let selected=Object.keys(options).filter(key=>extras.includes(key)&&!included.includes(key));
  const total=base.cost+Math.max(pages-base.pages,0)*5000+selected.reduce((sum,key)=>sum+options[key][1],0);
  return {...base,plan,pages,cost:total,selected,included};
}
function makeLinks(text){
 const body=encodeURIComponent(text);
 return {tg:'https://t.me/mltsv_srg?text='+body,mail:'mailto:sergey_maltsev_00@vk.com?subject='+encodeURIComponent('Разработка сайта')+'&body='+body};
}
if(typeof module!=='undefined'&&module.exports)module.exports={estimate,makeLinks};
