/* PHOENIX · Week 03 scaffold. Progress only; no mission, reward, RPC or persisted city state. */
(function(){
'use strict';
const districts=['Доступний простір','Діалог','Стимули до участі','Резерв','Історичні альтернативи','Рада запитань','Хартія'];
function status(published,completed,locked=false){
 const items=districts.map((name,i)=>{const day=i+15,ready=published(day)===true;return {day,name,ready,done:ready&&!locked&&completed(day)===true}});
 return {items,ready:items.filter(x=>x.ready).length,done:items.filter(x=>x.done).length,locked:!!locked};
}
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n};
function render(root,s){
 root.replaceChildren();root.append(el('h3','','Архітектура вибору'),el('p','','Сім занять — сім складників міста. Кожен зарахований урок додає складник до майбутнього Поліса.'));
 const svg=(t,a)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(a))n.setAttribute(k,String(v));return n};
 const art=svg('svg',{viewBox:'0 0 280 148',role:'img','aria-label':s.locked?'Поліс: перевіряємо прогрес':'Поліс: зараховано '+s.done+' із 7 складників',width:'280',height:'148'});
 const positions=[[140,30],[210,55],[210,105],[140,125],[70,105],[70,55],[140,78]];
 art.append(svg('path',{d:'M140 30 210 55 210 105 140 125 70 105 70 55 Z M140 30V125 M70 55L210 105 M70 105L210 55',stroke:'#817968','stroke-width':2,fill:'none','stroke-dasharray':'3 5'}));
 for(let i=0;i<7;i++){
  const [x,y]=positions[i],item=s.items[i],bg=item.done?'#d7b17a':item.ready?'#51435d':'#25222d',stroke=item.done?'#f7e5bb':item.ready?'#c0a2ec':'#736b7b';
  art.append(svg('rect',{x:x-19,y:y-15,width:38,height:30,rx:5,fill:bg,stroke,'stroke-width':item.done?2:1.5}));
  const txt=svg('text',{x,y:y+5,'text-anchor':'middle',fill:item.done?'#211b32':'#f1e4e9','font-size':13});txt.textContent=item.done?'✓':String(item.day);art.append(txt);
 }
 root.append(art);
 const list=el('ul','polis-districts');
 for(const item of s.items){const li=el('li','');li.append(el('span','',item.day+' · '+item.name),el('span','mini muted',s.locked&&item.ready?'Перевірка':item.done?'Зараховано':item.ready?'Доступно':'Готується'));list.append(li)}
 root.append(list,el('p','mini muted',s.locked?'Перевіряємо прогрес акаунта…':'Опубліковано '+s.ready+'/7 · Зараховано '+s.done+'/7'),el('h4','','Фінальна операція «Поліс»'),el('p','mini muted',s.done===7&&!s.locked?'Усі сім складників зараховано. Операція ще готується.':'🔒 Після семи зарахованих занять і публікації операції.'));
}
window.PhoenixPolis={status,render};
})();
