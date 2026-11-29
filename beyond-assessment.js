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
function report(c,progress=window.PhoenixBeyondProgress){
 const plan=get(c.key);if(!plan)return null;
 const lectures=plan.required.map(key=>{const u=c.units.find(x=>x.key===key),k=c.key+'/'+key,s=progress.stats(k),ready=published(k),done=ready&&s.total===5&&s.done===5;return {key,title:u.title,label:u.label,ready,done,stages:s.done,total:s.total,basic:s.scores?.basic||null,advanced:s.scores?.advanced||null}});
 const exams=plan.exams.map(e=>{const scope=lectures.filter(l=>e.scope.includes(l.key));return {...e,publishedCount:scope.filter(l=>l.ready).length,studiedCount:scope.filter(l=>l.done).length,total:scope.length,available:false,verified:null}});
 return {version:plan.version,lectures,required:lectures.length,published:lectures.filter(l=>l.ready).length,studied:lectures.filter(l=>l.done).length,exams,verifiedGrade:null,certificate:false};
}
/* Pure policy calculation for future server-side implementation/tests only.
   Not used to grant access, certify a user or consume client practice scores. */
function calculate(plan,verified){
 if(!plan||!verified||!plan.exams.every(e=>Number.isInteger(verified[e.key])&&verified[e.key]>=0&&verified[e.key]<=100))return null;
 const weighted=plan.exams.reduce((n,e)=>n+verified[e.key]*e.weight,0)/100;
 return {weighted,pass:plan.exams.every(e=>verified[e.key]>=e.pass)};
}
const el=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
const btn=(t,f,cls='')=>{const n=el('button',cls,t);n.type='button';n.onclick=f;return n};
function info(root,t){root.append(el('p','mini muted',t))}
function section(root,t){root.append(el('h3','',t))}
function examCard(root,e,open){
 const b=el('div','brain-card assessment-exam');b.append(el('h4','',e.title),el('p','mini muted',e.range+' · '+e.weight+'% підсумкової оцінки · поріг '+e.pass+'%'),el('p','','Матеріали: '+e.publishedCount+' / '+e.total+' · особисто опрацьовано: '+e.studiedCount+' / '+e.total),el('p','notice','Іспит PHOENIX ще не опубліковано. Оцінка: не виставлена.'));
 if(open)b.append(btn('Переглянути офіційні матеріали Yale →',()=>open(e.unit)));
 root.append(b)
}
function drawExam(root,c,u){const r=report(c),e=r?.exams.find(x=>x.unit===u.key);if(!e)return false;const b=el('div','assessment-exam-info');section(b,'Окремий іспит PHOENIX');info(b,'Ця сторінка також містить оригінальні матеріали Yale. Вони не зараховуються як наш іспит.');examCard(b,e);info(b,'Допуск перевіряється на сервері: активний акаунт, опрацьовані та опубліковані лекції, а для фінального іспиту також складений проміжний. Наразі складання недоступне.');b.append(window.PhoenixBeyondExamClient.historyPanel(c.key,e.key));if(e.available)window.PhoenixBeyondExamClient.mount(b,c.key,e.key);root.append(b);return true}
function transcript(c,ctx){const root=el('details','panel assessment-transcript');root.append(el('summary','','Академічний табель PHOENIX'));const body=el('div','assessment-body');root.append(body);
 function draw(){const r=report(c);body.replaceChildren();if(!r)return;
  info(body,'Внутрішній стандарт · '+r.version+' · не табель Yale. Особисті позначки й тренувальні результати не є підтвердженими оцінками.');
  const top=el('div','assessment-metrics');for(const [t,v] of [['Матеріали опубліковано',r.published+' / '+r.required],['Особисто опрацьовано',r.studied+' / '+r.required],['Іспити PHOENIX','0 / '+r.exams.length]]){const b=el('div','brain-card');b.append(el('strong','',v),el('small','muted',t));top.append(b)}body.append(top);
  const meter=el('div','meter'),fill=el('span');fill.style.width=(100*r.studied/r.required)+'%';meter.append(fill);body.append(meter);
  section(body,'Оцінювання');for(const e of r.exams){examCard(body,e,unit=>ctx.open(c.key,unit));body.append(window.PhoenixBeyondExamClient.historyPanel(c.key,e.key))}info(body,'Підсумок: 40% проміжний + 60% підсумковий. Потрібно не менше 70% за кожен. До трьох початих спроб за рухомі 7 днів; між початками не менше 24 годин. Одна спроба триває 60 хвилин. Після успішного складання тієї самої версії повтор не потрібен.');
  const result=el('div','brain-card');result.append(el('h4','','Підсумкова оцінка'),el('p','','Не виставлена'),el('small','muted','Потрібні підтверджені сервером оцінки обох іспитів.'));body.append(result);
  const list=el('details','assessment-lecture-list');list.append(el('summary','','Детальний табель · '+r.required+' лекцій'));
  for(const l of r.lectures){const row=el('div','assessment-lecture-row'),txt=el('div','');txt.append(el('small','muted',l.label),el('strong','',l.title),el('small','muted',!l.ready?'Українські матеріали ще готуються':l.done?'Особисто опрацьовано':l.stages+' / 5 етапів'));if(l.ready&&l.basic)txt.append(el('small','muted','Тренування: '+l.basic.last+'/10 · найкращий '+l.basic.best+'/10'));if(l.ready&&l.advanced)txt.append(el('small','muted','Додатково: '+l.advanced.last+'/5 · найкращий '+l.advanced.best+'/5'));row.append(txt,btn('Відкрити',()=>ctx.open(c.key,l.key)));list.append(row)}body.append(list);
  section(body,'Завершення курсу та відзнаки');info(body,'План: опрацювати всі '+r.required+' основних лекцій та скласти обидва захищені іспити. Дві гостьові лекції без стенограм залишаються додатковими. Особистий прогрес показує участь у навчанні, а іспити перевірятимуть знання.');const cert=el('div','brain-card');cert.append(el('h4','','Сертифікат завершення PHOENIX'),el('p','notice','Поки недоступний. Система видачі ще не запущена.'),el('small','muted','Не диплом, не кредит і не сертифікат Єльського університету.'));body.append(cert);
  info(body,'Відзнаки за навчальні етапи та внутрішній сертифікат заплановано після запуску захищених іспитів. Тренувальні бали не додають XP.');body.append(btn('Оновити табель',draw));}
 root.ontoggle=()=>{if(root.open)draw()};draw();return root
}
window.PhoenixBeyondAssessment={register,get,report,calculate,transcript,drawExam};
})();