/* Day 015 candidate: real module and shared engine executed in an isolated minimal DOM.
 * Run: node tests/day-015.cjs. No network or production access. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
class N{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.textContent='';this.disabled=false;this.hidden=false;this.className='';this.classList={add:()=>{}}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes;this.textContent=''}
 setAttribute(k,v){this.attrs[k]=String(v)}
 click(){if(!this.disabled)this.onclick?.()}
}
const doc={createElement:t=>new N(t),createElementNS:(_,t)=>new N(t)},w={};
for(const file of ['lesson-standard.js','lesson-engine.js','lesson-015.js'])new Function('window','document',fs.readFileSync(path.join(root,file),'utf8'))(w,doc);
const m=w.PhoenixLessons.get(15),meta=w.PhoenixLessonStandard.get(15);
assert.equal(m.stages.length,6);assert.equal(meta.goals.length,6);assert.equal(meta.glossary.length,18);assert.equal(meta.reading.length,13);
assert.equal(new Set(meta.reading.map(x=>x[1])).size,13);assert(meta.reading.every(x=>x[1].startsWith('https://')));
const key=m.quiz.map(q=>q.correct);assert.deepEqual(key,[1,2,0,3,1,2,3,0,2,1]);assert(m.quiz.every(q=>q.options.length===4&&new Set(q.options).size===4&&q.explanation));
const main=new N('main'),state={stage:1,best:0,done:false};const ctx={state:()=>state,favorite:()=>false,toggle(){},category:()=> 'Психологія',title:()=> 'Темперамент',catalog(){},profile(){},draft(){},note(){},account:()=>false,pending:()=>false,go(id,n){state.stage=n;w.PhoenixLessons.show(main,id,ctx,n)},exam(id,score,answers){assert.equal(id,15);assert.equal(score,answers.filter((x,i)=>x===key[i]).length);state.lastScore=score;state.best=Math.max(state.best,score);state.done=state.best>=7;w.PhoenixLessonStandard.remember(id,answers,score);return true}};
const go=n=>ctx.go(15,n);
const walk=n=>[n,...n.children.flatMap(walk)];
const has=(n,text)=>walk(n).some(e=>e.textContent===text);
const btn=(r,s)=>{const b=walk(r).find(n=>n.tag==='button'&&n.textContent===s);assert(b,'Missing button: '+s);return b};
const click=(r,s)=>{const x=btn(r,s);assert(!x.disabled,'Disabled: '+s);x.click()};
for(let i=1;i<=8;i++){go(i);assert(main.children.length>=2)}
go(3);
for(const group of [['Сангвінічний','Холеричний','Флегматичний','Меланхолічний'],['Активність','Регулярність','Реакція на новизну','Адаптивність','Поріг','Інтенсивність','Переважний настрій','Відволікання','Стійкість уваги'],['Негативна афективність','Екстраверсійність / surgency','Довільний контроль','Орієнтувальна чутливість']]){
 for(const name of group){click(main,name);assert.equal(btn(main,name).attrs['aria-pressed'],'true')}
}
assert(has(main,'Орієнтувальна чутливість'));assert(walk(main).some(n=>n.textContent.includes('не сучасне пояснення поведінки')));
go(4);
function curve(){
 const svg=walk(main).find(x=>x.tag==='svg'&&x.attrs.role==='img');assert(svg);
 const result=svg.attrs['aria-label'].split('; ').map((p,i)=>p.split(['А: ','Б: ','В: '][i])[1].split(', ').map(Number));
 const paths=walk(svg).filter(e=>e.tag==='polyline');assert.equal(paths.length,3);
 for(let i=0;i<3;i++)assert.deepEqual(paths[i].attrs.points.split(' ').map(x=>(142-Number(x.split(',')[1]))/14),result[i],'chart and text mismatch');
 return result;
}
const first=a=>a.findIndex(v=>v>0),last=a=>a.reduce((j,v,k)=>v>0?k:j,-1),peak=a=>Math.max(...a);
for(const stimulus of [1,3,6,8]){
 click(main,'Стимул: '+stimulus);const a=curve();assert(a.every(x=>x.length===11&&x.every(v=>v>=0&&v<=8)));
 if(stimulus===1)assert(a.every(x=>x.every(v=>v===0)));
 if(stimulus===3)assert(peak(a[0])>0&&peak(a[1])>0&&peak(a[2])===0);
 if(stimulus>=6){assert(first(a[0])<first(a[1]));assert.equal(peak(a[0]),peak(a[1]));assert(last(a[0])<last(a[1]));assert(peak(a[2])>0)}
 click(main,'Підготовка: вимкнена');const c=curve();
 for(let i=0;i<3;i++){assert.equal(first(c[i]),first(a[i]));assert.equal(peak(c[i]),peak(a[i]));assert(last(c[i])<=last(a[i]))}
 click(main,'Підготовка: увімкнена');assert.deepEqual(curve(),a);
}
for(const n of ['Перемикання уваги','Гальмування','Активація']){click(main,n);assert.equal(btn(main,n).attrs['aria-pressed'],'true')}
assert(has(main,'Додатково · Дослідницькі межі'));
assert(has(main,'А — суцільна')&&has(main,'Б — штрихова')&&has(main,'В — пунктирна'),'Explicit legend');
assert(btn(main,'Наступний прогноз').disabled);
assert(!walk(main).some(e=>String(e.textContent).startsWith('Прогноз збігся.')),'No forecast result before selection');
click(main,'А і Б');assert(has(main,'Прогноз збігся. А і Б мають поріг 2, а В — 5.'));assert(!btn(main,'Наступний прогноз').disabled);click(main,'Наступний прогноз');
click(main,'А і В');assert(walk(main).some(e=>String(e.textContent).startsWith('Прогноз не збігся.')));click(main,'Наступний прогноз');
click(main,'Скорочує спад, не змінюючи пік і початок');assert(walk(main).some(e=>String(e.textContent).startsWith('Без підготовки (А, Б, В):')));click(main,'Підсумок прогнозів');assert(has(main,'Збіглися перші прогнози: 2/3. Це навчальна вправа, не іспит і не тест особистості.'));
click(main,'Зробити нові прогнози');assert(btn(main,'Наступний прогноз').disabled);
assert(has(main,'Відкрито джерел: 1/3'));assert(!has(main,'Який висновок підтримують усі три записи?'));
click(main,'Самозвіт Іви');assert(has(main,'Відкрито джерел: 2/3'));click(main,'Повторний візит');assert(has(main,'Відкрито джерел: 3/3'));assert(has(main,'Який висновок підтримують усі три записи?'));click(main,'Шум міг вплинути на поведінку; потрібні зіставні умови та зворотний зв’язок');assert(walk(main).some(e=>String(e.textContent).startsWith('Правильно. Дані підтримують гіпотезу')));

go(5);assert(has(main,'Використано: 0/5 · залишок: 5'));
const costs=[2,1,2,1,2],names=['Тихий маршрут · 2','Попередня карта · 1','Активна майстерня · 2','Пункт перепочинку · 1','Гнучкі формати · 2'];
const features=['quiet','predict','active','rest','flex'],needs=[['quiet','rest'],['active','flex'],['predict','flex'],['rest','flex']],residents=['Іва','Марк','Міра','Лев'];let cases=0;
const conditions=['Звичайний день','Тихий маршрут недоступний','Пункт перепочинку недоступний','Гнучкі формати недоступні'],blocked=[null,'quiet','rest','flex'];let conditionCases=0;
for(let mask=0;mask<32;mask++){const ids=costs.map((_,i)=>i).filter(i=>mask&(1<<i));const cost=ids.reduce((n,i)=>n+costs[i],0);if(cost>5)continue;click(main,'Очистити план');for(const i of ids)click(main,names[i]);assert(has(main,'Використано: '+cost+'/5 · залишок: '+(5-cost)));for(let k=0;k<4;k++){click(main,conditions[k]);assert.equal(btn(main,conditions[k]).attrs['aria-pressed'],'true');const available=needs.map(ns=>ns.filter(f=>f!==blocked[k]&&ids.some(i=>features[i]===f)).length),base=needs.map(ns=>ns.filter(f=>ids.some(i=>features[i]===f)).length);for(let j=0;j<4;j++)assert(has(main,residents[j]+': доступні '+available[j]+' із 2 зазначених варіантів.'));assert(has(main,'Мають хоча б один заявлений маршрут: '+available.filter(n=>n>0).length+'/4'+(k?' · у звичайний день: '+base.filter(n=>n>0).length+'/4':'')));assert(has(main,'Використано: '+cost+'/5 · залишок: '+(5-cost)));conditionCases++}click(main,'Звичайний день');for(let i=0;i<5;i++)assert.equal(btn(main,names[i]).disabled,!ids.includes(i)&&cost+costs[i]>5);cases++}
click(main,'Один спільний гучний маршрут · 0');assert(has(main,'Використано: 0/5 · залишок: 5'));assert(has(main,'Марк: доступні 1 із 2 зазначених варіантів.'));assert(names.every(n=>btn(main,n).attrs['aria-pressed']==='false'));
click(main,'Пункт перепочинку · 1');assert(has(main,'Використано: 1/5 · залишок: 4'));assert.equal(btn(main,'Один спільний гучний маршрут · 0').attrs['aria-pressed'],'false');click(main,'Очистити план');assert(has(main,'Використано: 0/5 · залишок: 5'));
assert.equal(btn(main,'Звичайний день').attrs['aria-pressed'],'true');
const area=walk(main).find(e=>e.tag==='textarea'&&e.attrs['aria-label']==='Самостійна відповідь: схема реакції');assert(area);assert(btn(main,'Відкрити зразок розв’язання').disabled);area.value='2, 5, 3, 5';area.oninput();click(main,'Відкрити зразок розв’язання');assert(area.readOnly);assert(walk(main).some(e=>String(e.textContent).startsWith('Латентність — 2 кроки; пік — 5')));click(main,'Очистити відповідь');assert(!area.readOnly&&area.value===''&&btn(main,'Відкрити зразок розв’язання').disabled);
go(6);assert(has(main,'Словник термінів · 18'));assert(has(main,'Додаткове читання'));
function exam(correct){go(7);for(let i=0;i<10;i++){const q=m.quiz[i];const answer=q.options[i<correct?q.correct:(q.correct+1)%4];const next=i===9?'Завершити іспит':'Наступне запитання';assert(btn(main,next).disabled);click(main,answer);assert(!btn(main,next).disabled);click(main,next)}assert.equal(state.lastScore,correct)}
exam(6);assert(!state.done);click(main,'Повторити іспит');exam(7);assert(state.done&&state.best===7);click(main,'Повторити іспит');exam(10);assert(state.best===10);click(main,'Повторити іспит');exam(0);assert(state.done&&state.best===10);
console.log('PASS: 8 stages; 17 atlas selections; 8 curve configurations + exact chart equivalence; 3 control tabs; '+cases+' valid designs, '+conditionCases+' design-condition cases; 3 prediction challenges, source comparison and open response; 4 shared engine exam attempts (6/7/10/0).');
