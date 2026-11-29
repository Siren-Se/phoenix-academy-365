/* PHOENIX Beyond: provisional internal assessment policy and study transcript.
   No verified exam results exist yet. This module never issues a credential
   or treats self-reported activity as server-verified academic achievement. */
(function(){
const policies=new Map();
function register(course,plan){
 if(policies.has(course)||!plan||typeof plan.version!=='string'||!Array.isArray(plan.required)||!plan.required.length||new Set(plan.required).size!==plan.required.length||!Array.isArray(plan.exams)||plan.exams.length!==2)throw Error('Invalid assessment plan');
 const c=window.PhoenixCourses.get(course);if(!c||!plan.required.every(k=>c.units.some(u=>u.kind==='lecture'&&u.key===k)))throw Error('Invalid required lectures');
 const keys=new Set();for(const e of plan.exams){if(keys.has(e.key)||!c.units.some(u=>u.key===e.unit&&u.kind==='exam')||!Number.isInteger(e.weight)||e.weight<=0||!Number.isInteger(e.pass)||e.pass<1||e.pass>100||!Array.isArray(e.scope)||!e.scope.length||new Set(e.scope).size!==e.scope.length||!e.scope.every(k=>plan.required.includes(k)))throw Error('Invalid exam plan');keys.add(e.key)}
 if(plan.exams.reduce((n,e)=>n+e.weight,0)!==100)throw Error('Invalid weights');
 policies.set(course,JSON.parse(JSON.stringify(plan)));
}
const req=Array.from({length:20},(_,i)=>'lecture-'+(i+1));
register('yale-psyc-110',{version:'phx-1',required:req,exams:[
 {key:'midterm',unit:'exam-1',title:'Проміжний іспит PHOENIX',scope:req.slice(0,12),range:'Лекції 1–12',weight:40,pass:70},
 {key:'final',unit:'exam-2',title:'Підсумковий іспит PHOENIX',scope:req,range:'Лекції 1–20 · накопичувальний',weight:60,pass:70}
]});
const get=k=>policies.has(k)?JSON.parse(JSON.stringify(policies.get(k))):null;
const stages=['translation','outline','science','lab','quiz'];
function published(k){return !!window.PhoenixAcademicReader?.has(k)&&stages.slice(1).every(s=>window.PhoenixBeyondContent?.has(k,s))}
function report(c,progress=window.PhoenixBeyondProgress,server=window.PhoenixBeyondExamClient){
 const plan=get(c.key);if(!plan)return null;
 const lectures=plan.required.map(key=>{const u=c.units.find(x=>x.key===key),k=c.key+'/'+key,s=progress.stats(k),ready=published(k),done=ready&&s.total===5&&s.done===5;return {key,title:u.title,label:u.label,ready,done,stages:s.done,total:s.total,basic:s.scores?.basic||null,advanced:s.scores?.advanced||null}});
 const serverStatus=server?.status()||'guest';const exams=plan.exams.map(e=>{const scope=lectures.filter(l=>e.scope.includes(l.key)),m=serverStatus==='ready'?server.config(c.key,e.key):null,compatible=!!m&&m.pass===e.pass&&Array.isArray(m.scope)&&m.scope.length===e.scope.length&&e.scope.every(k=>m.scope.includes(k)),v=compatible?m.verified:null,verified=v&&Number.isInteger(v.score)&&v.score>=0&&v.score<=100&&typeof v.passed==='boolean'&&v.passed===(v.score>=e.pass)?{score:v.score,passed:v.passed}:null;return {...e,publishedCount:scope.filter(l=>l.ready).length,studiedCount:scope.filter(l=>l.done).length,total:scope.length,serverStatus,compatible,serverVersion:compatible?m.version:null,serverStudied:compatible?m.study_count:null,enabled:compatible&&m.enabled===true,available:compatible&&m.enabled===true&&m.bank_ready===true&&m.published_count===scope.length&&scope.every(l=>l.ready),verified}});const verifiedGrade=calculate(plan,Object.fromEntries(exams.filter(e=>e.verified).map(e=>[e.key,e.verified.score]))),studied=lectures.filter(l=>l.done).length;return {version:plan.version,lectures,required:lectures.length,published:lectures.filter(l=>l.ready).length,studied,exams,verifiedGrade,serverStatus,courseRequirementsMet:!!verifiedGrade?.pass&&exams.every(e=>e.serverStudied===e.total)&&lectures.every(l=>l.ready),certificate:false};
}
/* Display calculation from verified current-version server results only. Never grants access or issues a credential. */
function calculate(plan,verified){
 if(!plan||!verified||!plan.exams.every(e=>Number.isInteger(verified[e.key])&&verified[e.key]>=0&&verified[e.key]<=100))return null;
 const weighted=plan.exams.reduce((n,e)=>n+verified[e.key]*e.weight,0)/100;
 return {weighted,pass:plan.exams.every(e=>verified[e.key]>=e.pass)};
}
const el=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
const btn=(t,f,cls='')=>{const n=el('button',cls,t);n.type='button';n.onclick=f;return n};
function info(root,t){root.append(el('p','mini muted',t))}
function section(root,t){root.append(el('h3','',t))}
function examMessage(e){if(e.verified)return 'Підтверджена оцінка: '+e.verified.score+'% · '+(e.verified.passed?'Складено':'Не складено');if(e.serverStatus==='loading')return 'Перевіряємо стан на сервері…';if(e.serverStatus==='error')return 'Серверний статус недоступний. Оцінку не підтверджено.';if(e.serverStatus==='guest')return 'Іспит PHOENIX ще не опубліковано для проходження гостем. Оцінка: не виставлена.';if(!e.compatible)return 'Серверний стандарт не підтверджено. Іспит заблоковано.';if(!e.enabled)return 'Іспит PHOENIX ще не опубліковано. Оцінка: не виставлена.';if(!e.available)return 'Іспит очікує готовності матеріалів або банку запитань.';return 'Іспит опубліковано. Допуск перевіряє сервер.'}
function examCard(root,e,open){
 const b=el('div','brain-card assessment-exam');b.append(el('h4','',e.title),el('p','mini muted',e.range+' · '+e.weight+'% підсумкової оцінки · поріг '+e.pass+'%'),el('p','','Матеріали: '+e.publishedCount+' / '+e.total+' · особисто опрацьовано: '+e.studiedCount+' / '+e.total),el('p','notice',examMessage(e)));
 if(open)b.append(btn('Переглянути офіційні матеріали Yale →',()=>open(e.unit)));
 root.append(b)
}
function drawExam(root,c,u){const r=report(c),e=r?.exams.find(x=>x.unit===u.key);if(!e)return false;const api=window.PhoenixBeyondExamClient,b=el('div','assessment-exam-info'),summary=el('div',''),runner=el('div','');section(b,'Окремий іспит PHOENIX');info(b,'Ця сторінка також містить оригінальні матеріали Yale. Вони не зараховуються як наш іспит.');b.append(summary,api.historyPanel(c.key,e.key),runner);root.append(b);let mountedVersion=null;function draw(){const x=report(c).exams.find(x=>x.unit===u.key);summary.replaceChildren();examCard(summary,x);info(summary,'Допуск перевіряється на сервері: активний акаунт, опрацьовані та опубліковані лекції, а для фінального іспиту також складений проміжний.');if(x.available){if(mountedVersion!==x.serverVersion){runner.replaceChildren();api.mount(runner,c.key,x.key);mountedVersion=x.serverVersion}}else if(x.serverStatus==='ready'||x.serverStatus==='guest'){runner.replaceChildren();mountedVersion=null}}draw();api.watch(b,draw);return true}
function transcript(c,ctx){const root=el('details','panel assessment-transcript');root.append(el('summary','','Академічний табель PHOENIX'));const body=el('div','assessment-body');root.append(body);
 function draw(){const r=report(c);body.replaceChildren();if(!r)return;
  info(body,'Внутрішній стандарт · '+r.version+' · не табель Yale. Особисті позначки й тренувальні результати не є підтвердженими оцінками.');
  const top=el('div','assessment-metrics');for(const [t,v] of [['Матеріали опубліковано',r.published+' / '+r.required],['Особисто опрацьовано',r.studied+' / '+r.required],['Іспити PHOENIX',r.exams.filter(e=>e.verified?.passed).length+' / '+r.exams.length]]){const b=el('div','brain-card');b.append(el('strong','',v),el('small','muted',t));top.append(b)}body.append(top);
  const meter=el('div','meter'),fill=el('span');fill.style.width=(100*r.studied/r.required)+'%';meter.append(fill);body.append(meter);
  section(body,'Оцінювання');for(const e of r.exams){examCard(body,e,unit=>ctx.open(c.key,unit));body.append(window.PhoenixBeyondExamClient.historyPanel(c.key,e.key))}info(body,'Підсумок: 40% проміжний + 60% підсумковий. Потрібно не менше 70% за кожен. До трьох початих спроб за рухомі 7 днів; між початками не менше 24 годин. Одна спроба триває 60 хвилин. Після успішного складання тієї самої версії повтор не потрібен.');
  const result=el('div','brain-card');result.append(el('h4','','Підсумкова оцінка'),el('p','',r.verifiedGrade?r.verifiedGrade.weighted.toFixed(1).replace('.',',')+'% · '+(r.verifiedGrade.pass?'Обидва іспити складено':'Потрібне повторне складання'):'Не виставлена'),el('small','muted',r.serverStatus==='error'?'Не вдалося підтвердити дані на сервері.':r.verifiedGrade?'Розраховано з підтверджених оцінок поточних версій.':'Потрібні підтверджені сервером оцінки обох іспитів.'));body.append(result);
  const list=el('details','assessment-lecture-list');list.append(el('summary','','Детальний табель · '+r.required+' лекцій'));
  for(const l of r.lectures){const row=el('div','assessment-lecture-row'),txt=el('div','');txt.append(el('small','muted',l.label),el('strong','',l.title),el('small','muted',!l.ready?'Українські матеріали ще готуються':l.done?'Особисто опрацьовано':l.stages+' / 5 етапів'));if(l.ready&&l.basic)txt.append(el('small','muted','Тренування: '+l.basic.last+'/'+(l.basic.total??10)+' · найкращий '+l.basic.best+'/'+(l.basic.total??10)));if(l.ready&&l.advanced)txt.append(el('small','muted','Додатково: '+l.advanced.last+'/'+(l.advanced.total??5)+' · найкращий '+l.advanced.best+'/'+(l.advanced.total??5)));row.append(txt,btn('Відкрити',()=>ctx.open(c.key,l.key)));list.append(row)}body.append(list);
  section(body,'Завершення курсу та відзнаки');info(body,'План: опрацювати всі '+r.required+' основних лекцій та скласти обидва захищені іспити. Дві гостьові лекції без стенограм залишаються додатковими. Особистий прогрес показує участь у навчанні, а іспити перевірятимуть знання.');const cert=el('div','brain-card');cert.append(el('h4','','Сертифікат завершення PHOENIX'),el('p','notice',r.courseRequirementsMet?'Навчальні вимоги виконано за серверними записами. Видачу сертифікатів ще не запущено.':'Поки недоступний. Система видачі ще не запущена.'),el('small','muted','Не диплом, не кредит і не сертифікат Єльського університету.'));body.append(cert);
  info(body,'Відзнаки за навчальні етапи та внутрішній сертифікат заплановано після запуску захищених іспитів. Тренувальні бали не додають XP.');body.append(btn('Оновити табель',()=>{draw();void window.PhoenixBeyondExamClient.refresh()}));}
 root.ontoggle=()=>{if(root.open)draw()};draw();window.PhoenixBeyondExamClient.watch(root,()=>{if(root.open)draw()});return root
}
window.PhoenixBeyondAssessment={register,get,report,calculate,transcript,drawExam};
})();