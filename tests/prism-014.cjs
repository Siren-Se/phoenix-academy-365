/* Day 014 · isolated synthetic DOM and educational contract. */
function checkDemocracy(files,log=console.log){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 class E{constructor(t='',c='',x=''){this.tag=t;this.className=c;this.textContent=String(x);this.children=[];this.style={};this.attrs={};this.value=''}append(...e){this.children.push(...e)}replaceChildren(...e){this.children=e;this.textContent=''}setAttribute(k,v){this.attrs[k]=String(v)}}
 const w={},doc={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)};for(const p of ['lesson-standard.js','lesson-engine.js','lesson-014.js','week-prism.js'])new Function('window','document',files[p])(w,doc);
 const m=w.PhoenixLessons.get(14),std=w.PhoenixLessonStandard.get(14),h={element:(t,c,x)=>new E(t,c,x),paragraph:x=>new E('p','',x),action:(t,fn)=>Object.assign(new E('button','',t),{click:fn}),choice:(r,q,o,fn)=>{const n=new E('choice','',q),f=new E('p');n.append(...o.map((x,i)=>h.action(x,()=>{f.textContent=fn(i)})),f);r.append(n)}};
 const walk=n=>[n,...n.children.flatMap(walk)],has=(r,t)=>walk(r).some(x=>x.textContent===t),btn=(r,t)=>{const x=walk(r).find(x=>x.tag==='button'&&x.textContent===t);assert(x,'Missing '+t);return x};
 assert(m.stages.length===6&&m.quiz.length===10&&std.goals.length===6&&std.glossary.length===14&&std.reading.length===9,'Content');assert(m.quiz.map(q=>q.correct).join(',')==='1,3,0,2,1,3,0,2,3,1','Exam key');assert(m.quiz.every(q=>q.options.length===4&&new Set(q.options).size===4&&q.explanation),'Exam questions');for(const stage of m.stages){const r=new E();stage(r,h);assert(r.children.length,'Empty stage')}
 const atlas=new E();m.stages[2](atlas,h);for(const name of ['Представництво','Права','Верховенство права','Участь']){btn(atlas,name).click();assert(walk(atlas).some(e=>e.tag==='h3'&&e.textContent===name),'Atlas '+name)}
 const lab=new E();m.stages[3](lab,h);const methods=['Відносна більшість','Два тури','10 мандатів','Попарне порівняння'],expected=[
 ['Перемагає A · 35/100','Другий тур: A 35 · B 65. Перемагає B.','Мандати: A 4 · B 3 · C 3','Попарний переможець: B'],
 ['Нічия: A, B, C. Потрібне наперед визначене правило.','Нічия за місце у фіналі. Без додаткового правила результат не визначено.','Мандати: A 4 · B 3 · C 3','Немає кандидата, який перемагає кожного іншого. Порядок голосувань може вплинути на рішення.'],
 ['Перемагає A · 55/100','A має абсолютну більшість у першому турі.','Мандати: A 6 · B 2 · C 2','Попарний переможець: A']
 ];
 for(const [i,p] of ['Місто · 100 голосів','Цикл · 9 голосів','Переконлива більшість · 100 голосів'].entries()){btn(lab,p).click();for(const [j,method] of methods.entries()){btn(lab,method).click();assert(has(lab,expected[i][j]),'Voting '+i+'/'+j)}}
 let checks=0;for(const [root,keys] of [[atlas,[0,1,2,0]],[lab,[0,1,2,0,1,2]]]){const cards=walk(root).filter(n=>n.tag==='choice');assert(cards.length===keys.length,'Cases');cards.forEach((c,i)=>{for(let j=0;j<3;j++){c.children[j].click();assert(c.children[3].textContent.startsWith(j===keys[i]?'Правильно. ':'Перевір ще раз. '),'Feedback');checks++}c.children[keys[i]].click()});assert(has(root,'Опрацьовано: '+keys.length+'/'+keys.length),'Progress')}
 const practice=new E();m.stages[4](practice,h);const mission=practice.children.find(x=>x.attrs['aria-live']==='polite'&&x.children.some(c=>c.textContent==='1 · Мандат'));assert(mission,'Mission');
 for(const [i,k] of [1,2,0,1,2].entries()){const next=()=>btn(mission,i===4?'Відновити протокол':'Наступний етап');assert(next().disabled,'Initially locked');const opts=mission.children.find(x=>x.className==='options').children;for(let j=0;j<3;j++){opts[j].click();assert(next().disabled===(j!==k),'Gate '+i+'/'+j)}opts[k].click();next().click()}
 assert(has(mission,'Протокол ради відновлено · 5/5'),'Protocol');const area=walk(mission).find(x=>x.tag==='textarea');assert(area.readOnly&&area.value.includes('5. Пояснити'),'Read-only protocol');btn(mission,'Почати справу знову').click();assert(has(mission,'1 · Мандат')&&!walk(mission).some(x=>x.tag==='textarea'),'Reset');
 for(const [done,pending] of [[false,false],[true,true],[true,false]]){const r=new E();m.result(r,h,{done},pending);assert(has(r,done&&!pending?'Картка навички «Архітектор спільних рішень»':'Грань «Спільнота» відкриється після підтвердження зарахування.'),'Reward gate')}
 for(let mask=0;mask<128;mask++){const s=w.PhoenixPrism.status(()=>true,n=>Boolean(mask&(1<<(n-8))),false);assert(s.eligible===(mask===127)&&s.items[6].name==='Спільнота','Prism gate '+mask)}
 log('PASS Day 014 · 12 voting configurations, '+checks+' civic answers, five protocol stages and 128 Prism completion patterns');
}
module.exports={checkDemocracy};
