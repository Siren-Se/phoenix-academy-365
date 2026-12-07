/* Day 011 · isolated DOM and independent arithmetic; synthetic data only. */
function checkResources(files,log=console.log){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 class E{constructor(tag='',cls='',t=''){this.tag=tag;this.className=cls;this.textContent=String(t);this.children=[];this.style={};this.attrs={};this.value=''}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n;this.textContent=''}setAttribute(k,v){this.attrs[k]=String(v)}}
 const doc={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)},w={};for(const p of ['lesson-standard.js','lesson-engine.js','lesson-011.js','week-prism.js'])new Function('window','document',files[p])(w,doc);
 const mod=w.PhoenixLessons.get(11),std=w.PhoenixLessonStandard.get(11),fmt=v=>new Intl.NumberFormat('uk-UA',{maximumFractionDigits:0}).format(v)+' грн';
 const h={element:(t,c,x)=>new E(t,c,x),paragraph:x=>new E('p','',x),action:(x,f)=>Object.assign(new E('button','',x),{onclick:f}),choice:(r,q,o,f)=>{const e=new E('choice','',q);e.append(...o.map((x,i)=>h.action(x,()=>f(i))));r.append(e)}};
 const walk=n=>[n,...n.children.flatMap(walk)],button=(r,t)=>{const a=walk(r).find(x=>x.tag==='button'&&x.textContent===t);assert(a,'Missing button '+t);return a};
 const has=(r,t)=>walk(r).some(x=>x.textContent===t);
 assert(mod.stages.length===6&&mod.quiz.length===10&&std.reading.length===11,'Content contract');assert(mod.quiz.map(q=>q.correct).join(',')==='1,2,0,3,1,2,0,3,1,2','Exam key');
 for(const f of mod.stages){const root=new E();f(root,h);assert(root.children.length,'Empty stage')}
 let routes=0,covered=0,deficit=0,gap=0;
 for(const advance of [0,2000])for(const rent of [3,15])for(const flex of [4000,2000,0])for(const bonus of [0,6000,12000]){
  const root=new E();mod.stages[4](root,h);button(root,advance?'Погодити ранні 2 000 грн':'Залишити зарплату 10 числа').onclick();button(root,rent===15?'Перенести оренду на 15 число':'Залишити оренду 3 числа').onclick();button(root,'Гнучкі витрати: '+fmt(flex)).onclick();button(root,'Фактично отримано '+fmt(bonus)).onclick();
  const end=bonus-7000-flex;let bal=2000,min=2000;for(const [,v] of [[2,advance],[rent,-10000],[5,-3000],[10,18000-advance],[12,-2000],[12,-2500],[18,bonus],[20,-9500],[27,-flex]].sort((a,b)=>a[0]-b[0])){bal+=v;min=Math.min(min,bal)}
  assert(bal===end&&has(root,'Прогноз кінцевого залишку: '+fmt(end)),'Final total');assert(walk(root).some(x=>x.tag==='svg'&&x.attrs['aria-label']==='Прогноз залишку: мінімум '+fmt(min)+', кінець '+fmt(end)),'Accessible chart');assert(walk(root).some(x=>String(x.textContent).startsWith(min<0?'Перший касовий розрив:':'За заданими припущеннями платежі покриті')),'Gap status');if(end<0)deficit++;else if(min<0)gap++;else covered++;button(root,'Повторити справу').onclick();assert(has(root,'СПРАВА · 1 / 4'),'Case reset');routes++
 }
 assert(routes===36&&covered===3&&gap===9&&deficit===24,'Scenario distribution');
 const lab=new E();mod.stages[3](lab,h);for(const rent of [3,15])for(const pay of [2,10]){button(lab,'Оренда: '+rent+' число').onclick();button(lab,'Зарплата: '+pay+' число').onclick();const min=rent===3&&pay===10?-11000:rent===15&&pay===10?-1000:2000;assert(walk(lab).some(x=>x.tag==='svg'&&x.attrs['aria-label']==='Прогноз залишку: мінімум '+fmt(min)+', кінець '+fmt(5000)),'Calendar chart')}
 const inputs=walk(lab).filter(x=>x.tag==='input'),area=walk(lab).find(x=>x.tag==='textarea');assert(inputs.length===10&&has(lab,'Вільні кошти після розподілу: '+fmt(2800)),'Budget defaults');button(lab,'Показати заповнений шаблон').onclick();assert(!area.hidden&&area.value.includes(fmt(2800)),'Filled template');
 for(const v of ['','1.2','-1','100000001','NaN','Infinity','0','100000000']){inputs[0].value=v;inputs[0].oninput();assert(area.hidden&&area.value==='','Stale template cleared');button(lab,'Показати заповнений шаблон').onclick();assert(area.hidden!==['0','100000000'].includes(v),'Validation '+v)}
 button(lab,'Показати порожній шаблон').onclick();assert(!area.hidden&&area.value.includes('__________')&&!area.value.includes(fmt(30000)),'Blank template');button(lab,'Очистити форму').onclick();assert(inputs.every(x=>x.value===''),'Clear form');button(lab,'Повернути приклад').onclick();assert(inputs[0].value==='30000','Reset form');const fresh=new E();mod.stages[3](fresh,h);assert(walk(fresh).find(x=>x.id==='budget011-income').value==='30000','Fresh private form');
 const myths=new E();mod.stages[4](myths,h);const choices=walk(myths).filter(x=>x.tag==='choice');assert(choices.length===10,'Myth count');[false,true,false,false,true,false,false,true,false,true].forEach((v,i)=>choices[i].children[v?0:1].onclick());assert(has(myths,'Перевірено 10/10 · Правильно 10/10'),'Myth score');choices[0].children[0].onclick();assert(has(myths,'Перевірено 10/10 · Правильно 9/10'),'Myth revision');
 for(const [done,pending,expected] of [[false,false,false],[true,true,false],[true,false,true]]){const root=new E();mod.result(root,h,{done},pending);assert(has(root,'Картка навички «Архітектор бюджету»')===expected,'Confirmed reward')}
 for(const locked of [false,true]){const s=w.PhoenixPrism.status(n=>n<=11,()=>true,locked);assert(s.ready===4&&s.done===(locked?0:4)&&!s.eligible,'Fourth facet, future lock')}
 log('PASS Day 011 · 36 case routes, 4 cash calendars, 8 validation cases, templates, 10 myths, reward and exam contract')
}
module.exports={checkResources};
if(require.main===module){const fs=require('node:fs'),path=require('node:path');checkResources(Object.fromEntries(['lesson-standard.js','lesson-engine.js','lesson-011.js','week-prism.js'].map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')])))}
