/* Day 010: isolated DOM, no network or personal data. */
function checkBiology(files,log=console.log){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 class E{constructor(tag="",cls="",t=""){this.tag=tag;this.className=cls;this.textContent=t;this.children=[];this.style={};this.attrs={}}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}setAttribute(k,v){this.attrs[k]=String(v)}}
 const document={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)},w={};for(const p of ['lesson-standard.js','lesson-engine.js','lesson-010.js','week-prism.js'])new Function('window','document',files[p])(w,document);
 const mod=w.PhoenixLessons.get(10),std=w.PhoenixLessonStandard.get(10);
 assert(mod.stages.length===6&&mod.quiz.length===10&&std.reading.length===17,'Content contract');
 assert(mod.quiz.map(q=>q.correct).join(',')==='1,2,1,0,3,2,1,3,0,2','Exam contract');
 const h={element:(t,c,x)=>new E(t,c,x),paragraph:x=>new E('p','',x),action:(x,fn)=>Object.assign(new E('button','',x),{onclick:fn}),choice:(root,q,opts,fn)=>{const n=new E('choice','',q);n.append(...opts.map((x,i)=>Object.assign(new E('button','',x),{onclick:()=>fn(i)})));root.append(n)}};
 const walk=n=>[n,...n.children.flatMap(walk)],button=(n,t)=>{const a=walk(n).find(x=>x.tag==='button'&&x.textContent===t);assert(a,'Missing button '+t);return a};
 for(const stage of mod.stages){const root=new E();stage(root,h);assert(root.children.length,'Empty stage')}
 const keys=[1,0,2,1];for(let code=0;code<81;code++){const root=new E();mod.stages[4](root,h);const frame=root.children.find(x=>x.className==='brain-card'&&x.attrs['aria-live']==='polite');let first=0;for(let stage=0;stage<4;stage++){const v=Math.floor(code/3**stage)%3;frame.children.find(x=>x.className==='options').children[v].onclick();if(v!==keys[stage]){button(frame,'Переглянути гіпотезу').onclick();frame.children.find(x=>x.className==='options').children[keys[stage]].onclick()}else first++;button(frame,stage===3?'Відкрити протокол':'Наступний доказ').onclick()}assert(walk(frame).some(x=>x.textContent.includes('Точних перших рішень: '+first+'/4.')),'Case score');button(frame,'Пройти справу знову').onclick();assert(walk(frame).some(x=>x.textContent==='АРХІВ · 0/4 ПЕЧАТКИ'),'Case reset')}
 const atlas=new E();mod.stages[2](atlas,h);for(const [i,name] of ['Гіпоталамус','Гіпофіз','Епіфіз','Щитоподібна залоза','Прищитоподібні залози','Наднирники','Підшлункова залоза','Статеві залози','Нирки'].entries()){const t=(i+1)+'. '+name,b=button(atlas,t);b.onclick();assert(b.attrs['aria-pressed']==='true'&&walk(atlas).some(x=>x.tag==='h4'&&x.textContent===t),'Map '+t)}
 const lab=new E();mod.stages[3](lab,h);for(const c of [0,2,4,8,16,32])for(const k of [2,4,8]){button(lab,'C = '+c).onclick();button(lab,'K = '+k).onclick();const bars=walk(lab).filter(x=>x.tag==='progress');assert(bars.length===2&&Math.abs(bars[0].value-c/(c+k))<1e-12&&Math.abs(bars[1].value-c/(c+8))<1e-12,'Receptor model')}
 button(lab,'Скинути').onclick();assert(walk(lab).filter(x=>x.tag==='progress')[0].value===.5,'Model reset');
 const myths=new E();mod.stages[4](myths,h);const choices=walk(myths).filter(x=>x.tag==='choice');assert(choices.length===10,'Myth count');[false,true,false,true,false,false,true,false,true,false].forEach((v,i)=>choices[i].children[v?0:1].onclick());assert(walk(myths).some(x=>x.textContent==='Перевірено 10/10 · Правильно 10/10'),'Myth score');choices[0].children[0].onclick();assert(walk(myths).some(x=>x.textContent==='Перевірено 10/10 · Правильно 9/10'),'Myth revision');
 for(const [done,pending,expected] of [[false,false,false],[true,true,false],[true,false,true]]){const root=new E();mod.result(root,h,{done},pending);assert(walk(root).some(x=>x.textContent==='Картка навички «Декодер сигналів»')===expected,'Confirmed reward')}
 for(const locked of [false,true]){const s=w.PhoenixPrism.status(n=>n<=10,()=>true,locked);assert(s.ready===3&&s.done===(locked?0:3)&&!s.eligible,'Prism partial release')}
 log('PASS Day 010 · 81 case routes, 9 map nodes, 18 receptor combinations, 10 myths, reward and exam contract')
}
module.exports={checkBiology};
if(require.main===module){const fs=require('node:fs'),path=require('node:path');checkBiology(Object.fromEntries(['lesson-standard.js','lesson-engine.js','lesson-010.js','week-prism.js'].map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')])))}
