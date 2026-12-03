/* Day 009: offline, no account data. */
function checkDialogue(files,log=console.log){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 class E{constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.disabled=false;this.hidden=false;this._text=''}append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v;this._text=''}setAttribute(k,v){this.attrs[k]=String(v)}get textContent(){return this._text+this.children.map(x=>x.textContent||'').join(' ')}set textContent(v){this._text=String(v);this.children=[]}}
 const doc={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)},w={};
 for(const p of ['lesson-standard.js','lesson-engine.js','lesson-009.js','week-prism.js'])new Function('window','document',files[p])(w,doc);
 const l=w.PhoenixLessons.get(9),m=w.PhoenixLessonStandard.get(9);
 assert(l.stages.length===6&&l.quiz.length===10&&m.glossary.length===11&&m.reading.length===5,'Content contract');
 assert(l.quiz.map(q=>q.correct).join(',')==='2,0,3,1,2,3,0,1,3,0','Answer contract');
 const h={element:(t,c,x)=>{const e=new E(t);if(x!==undefined)e.textContent=x;return e},paragraph:x=>{const e=new E('p');e.textContent=x;return e},action:(x,fn)=>{const e=new E('button');e.textContent=x;e.onclick=fn;return e},choice:(r,q,o,f)=>{r.append(h.paragraph(q));o.forEach((x,i)=>r.append(h.action(x,()=>r.append(h.paragraph(f(i))))))}};
 const walk=e=>[e,...e.children.flatMap(walk)],button=(r,x)=>walk(r).find(e=>e.tag==='button'&&e.textContent===x);
 for(const f of l.stages){const r=new E('div');f(r,h);assert(r.children.length>0,'Empty stage')}
 const a=new E('div');l.stages[2](a,h);button(a,'Відновлення').onclick();assert(a.textContent.includes('оновлений зміст'),'Atlas');
 const lab=new E('div');l.stages[3](lab,h);button(lab,'Сигнал 4').onclick();button(lab,'Не просить порад зараз').onclick();assert(lab.textContent.includes('Підтримано словами'),'Signal feedback');
 for(const x of ['Тобі бракує інформації для планування, правильно?','Дякую за уточнення. Тобі потрібна ясність щодо відповідальної людини?','Хочеш разом зважити варіанти чи вже маєш рішення?','Отже, твоя мета — зробити відповідальність зрозумілішою. Я згодна з метою, але бачу інший спосіб.']){const b=button(lab,x);assert(b,'Scene answer');b.onclick();assert(b.disabled,'Locked answer');(button(lab,'Далі →')||button(lab,'Підсумок →')).onclick()}
 assert(lab.textContent.includes('Підсумок: 4/4'),'Scenario complete');button(lab,'Повторити сценарій').onclick();assert(lab.textContent.includes('Репліка 1 / 4'),'Reset');button(lab,'Метааналіз 2024').onclick();assert(lab.textContent.includes('r = 0,39'),'Evidence');
 const practice=new E('div');l.stages[4](practice,h);for(const [i,t] of [false,true,false,true,false,false,false,true].entries()){const b=button(practice,t?'Наука':'Міф');b.onclick();assert(b.disabled,'Locked myth');button(practice,i===7?'Підсумок':'Далі').onclick()}assert(practice.textContent.includes('Підсумок: 8/8'),'Myths complete');button(practice,'Повторити міфи').onclick();assert(practice.textContent.includes('1 / 8'),'Myths reset');
 for(const done of [false,true])for(const pending of [false,true]){const r=new E('div');l.result(r,h,{done},pending);assert(r.textContent.includes(done&&!pending?'Ти відкриваєш грань «Діалог»':'ще закрита'),'Confirmed facet only')}
 for(const locked of [false,true]){const s=w.PhoenixPrism.status(n=>n<=9,()=>true,locked);assert(s.ready===2&&s.done===(locked?0:2)&&!s.eligible,'Prism partial publication')}
 log('PASS Day 009 · content, atlas, signal interpretation, dialogue repair, evidence, myths, confirmed facet and answer contract')
}
if(typeof module!=='undefined'){module.exports={checkDialogue};if(require.main===module){const fs=require('node:fs'),path=require('node:path');checkDialogue(Object.fromEntries(['lesson-standard.js','lesson-engine.js','lesson-009.js','week-prism.js'].map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')])))}}