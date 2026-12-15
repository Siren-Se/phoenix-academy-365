/* PHOENIX Academy · Exam v2 UI prototype.
 * Not loaded by index.html; no live RPC wiring. Inject transport and account guard.
 * Does not write to storage, XP, progress, legacy queue, or answer keys.
 */
(function(){
'use strict';
const MAX=10, PASS=7;
const topics=['MBTI','Мистецтво розмови','Мозок','Фінансова грамотність','Цивілізація','Критичне мислення','Суспільство','Big Five','Активне слухання','Гормони та нейромедіатори','Особистий бюджет','Стародавній Єгипет','Основи логіки','Демократія'];
const strands=[['Особистість',1,8],['Комунікація',2,9],['Біологія',3,10],['Фінанси',4,11],['Історія',5,12],['Мислення',6,13],['Суспільство',7,14]];
const isInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const validText=s=>typeof s==='string'&&s.trim().length>0;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function e(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function b(txt,fn){const n=e('button','',txt);n.type='button';n.onclick=fn;return n}
function validOpen(r,id){
 return !!r&&r.status==='open'&&Object.keys(r).every(k=>['status','attempt_id','lesson_id','version','expires_at','questions'].includes(k))&&validText(r.attempt_id)&&r.lesson_id===id&&isInt(r.version,2,2147483647)&&Number.isFinite(Date.parse(r.expires_at))&&Array.isArray(r.questions)&&r.questions.length===MAX&&new Set(r.questions.map(q=>q?.id)).size===MAX&&r.questions.every(q=>q&&validText(q.id)&&validText(q.prompt)&&Object.keys(q).every(k=>k==='id'||k==='prompt'||k==='options')&&Array.isArray(q.options)&&q.options.length===4&&new Set(q.options.map(o=>o?.id)).size===4&&new Set(q.options.map(o=>o?.text)).size===4&&q.options.every(o=>o&&validText(o.id)&&validText(o.text)&&Object.keys(o).every(k=>k==='id'||k==='text')));
}
function validReceipt(r,id,attempt){
 return !!r&&r.status==='graded'&&r.lesson_id===id&&validText(attempt)&&r.attempt_id===attempt&&isInt(r.version,2,2147483647)&&isInt(r.score,0,MAX)&&isInt(r.best_score,r.score,MAX)&&isInt(r.last_score,0,MAX)&&r.passed===(r.score>=PASS)&&r.completed===(r.best_score>=PASS)&&r.stage===8&&Array.isArray(r.topics_to_review)&&r.topics_to_review.every(validText);
}
const messages={unavailable:'Новий формат поки недоступний для цього заняття.',retry_later:'Ліміт нових спроб досягнуто. Спробуй пізніше.',expired:'Термін цієї спроби минув. Можна запросити нову.',not_found:'Спробу не знайдено або вона більше недоступна.',error:'Не вдалося підтвердити відповідь сервера. Перевір з’єднання й повтори дію.'};
function render(root,opts){
 const {lesson,start,submit,isCurrent,onReceipt}=opts||{};
 if(!isInt(lesson,1,14)||typeof start!=='function'||typeof submit!=='function'||typeof isCurrent!=='function')return false;
 let attempt=null,answers=Object.create(null),index=0,busy=false,ended=false,seq=0;
 const current=()=>!ended&&isCurrent();
 if(!current())return false;
 const panel=e('div','panel lesson-article'),status=e('p','notice'),body=e('div','exercise');
 status.setAttribute('aria-live','polite');panel.append(e('p','eyebrow','PHOENIX · ІСПИТ 2.0'),e('h2','',topics[lesson-1]),e('p','','10 запитань · 7/10 · оцінка після надсилання всіх відповідей'),status,body);root.replaceChildren(panel);
 function say(s){status.textContent=s||''}
 function startView(s=''){if(!current())return;busy=false;say(s);body.replaceChildren(e('p','','Сервер добирає запитання й перевіряє результат. Під час спроби правильні відповіді не показуються. Після повторного відкриття спроби вибір відповідей треба відновити вручну.'),b('Почати або продовжити',begin))}
 async function begin(){
  if(!current()||busy)return;busy=true;const ticket=++seq;say('Запитуємо спробу…');body.replaceChildren();
  try{const r=await start(lesson);if(!current()||ticket!==seq)return;if(!validOpen(r,lesson)){startView(messages[r?.status]||messages.error);return}
   attempt=r;answers=Object.create(null);index=0;busy=false;draw();
  }catch{if(current()&&ticket===seq)startView(messages.error)}
 }
 function draw(){
  if(!current()||!attempt)return;
  const q=attempt.questions[index],count=Object.keys(answers).length;say('Відповідей: '+count+' / '+MAX+' · версія '+attempt.version+' · без підказок до оцінювання');
  body.replaceChildren(e('h3','','Запитання '+(index+1)+' / '+MAX),e('p','',q.prompt));
  const choices=e('div','options');q.options.forEach(o=>{const x=b(o.text,()=>{if(!current()||busy)return;answers[q.id]=o.id;draw()});x.disabled=busy;x.setAttribute('aria-pressed',String(answers[q.id]===o.id));choices.append(x)});body.append(choices);
  const nav=e('div','row');if(index>0)nav.append(b('Попереднє',()=>{if(!busy&&current()){index--;draw()}}));if(index<MAX-1)nav.append(b('Наступне',()=>{if(!busy&&current()){index++;draw()}}));body.append(nav);
  const jump=e('div','row');attempt.questions.forEach((v,i)=>{const x=b(String(i+1)+(own(answers,v.id)?' ✓':''),()=>{if(!busy&&current()){index=i;draw()}});x.setAttribute('aria-label','Запитання '+(i+1)+(own(answers,v.id)?', є відповідь':', без відповіді'));x.setAttribute('aria-current',String(i===index));jump.append(x)});body.append(jump);
  const send=b('Перевірити та надіслати',confirm);send.disabled=count!==MAX||busy;body.append(send);
 }
 function confirm(){if(!current()||busy||Object.keys(answers).length!==MAX)return;body.replaceChildren(e('h3','','Підтвердити завершення іспиту?'),e('p','','Усі десять відповідей обрано. Після підтвердження змінити їх у цій спробі не можна.'),b('Надіслати всі відповіді',grade),b('Повернутися до запитань',draw))}
 async function grade(){
  if(!current()||busy||!attempt||Object.keys(answers).length!==MAX)return;busy=true;const ticket=++seq,token=attempt.attempt_id,payload={...answers};say('Перевіряємо відповіді на сервері…');body.replaceChildren();
  try{const r=await submit(token,payload);if(!current()||ticket!==seq)return;
   if(validReceipt(r,lesson,token)&&r.version===attempt.version){busy=false;showReceipt(r);ended=true;if(typeof onReceipt==='function')onReceipt(r);return}
   if(r?.status==='expired'||r?.status==='not_found'){attempt=null;answers=Object.create(null);startView(messages[r.status]);return}
   retry();
  }catch{if(current()&&ticket===seq)retry()}
 }
 function retry(){busy=false;say(messages.error);body.replaceChildren(e('p','','Відповіді залишилися в цьому відкритому вікні. Повторне надсилання використовує той самий ідентифікатор спроби.'),b('Повторити надсилання',grade))}
 function showReceipt(r){say('Результат підтверджено сервером.');body.replaceChildren(e('h3','',r.score+' / '+MAX),e('p','',r.passed?'Спробу складено.':'Цю спробу не складено.'),e('p','','Найкращий результат: '+r.best_score+' / '+MAX+'. '+(r.completed?'День зараховано.':'День ще не зараховано.')));const set=[...new Set(r.topics_to_review)];if(set.length){body.append(e('h4','','Теми для повторення'));const ul=e('ul');set.forEach(t=>ul.append(e('li','',t)));body.append(ul)}else body.append(e('p','','У цій спробі тем для повторення не позначено. Це не доводить повного опанування всіх навичок.'))}
 startView();return {dispose(){ended=true;seq++;root.replaceChildren()}};
}
// The latest v2 receipt is historical. Current credit always comes from the
// canonical account progress snapshot, never from a receipt or client score.
function knowledgeData(receipts=[],progress=[]){
 const latest=new Map(),canonical=new Map(),ambiguous=new Set();
 for(const p of Array.isArray(progress)?progress:[]){
  if(!p||!isInt(p.lesson_id,1,14)||!isInt(p.best_score,0,MAX)||!isInt(p.last_score,0,p.best_score)||p.completed!==(p.best_score>=PASS))continue;
  if(canonical.has(p.lesson_id)){ambiguous.add(p.lesson_id);continue}
  canonical.set(p.lesson_id,{best:p.best_score,last:p.last_score,completed:p.completed});
 }
 for(const n of ambiguous)canonical.delete(n);
 for(const r of Array.isArray(receipts)?receipts:[]){
  if(!r||!isInt(r.lesson_id,1,14)||!validReceipt(r,r.lesson_id,r.attempt_id)||!Number.isFinite(Date.parse(r.submitted_at)))continue;
  const prior=latest.get(r.lesson_id);
  if(!prior||Date.parse(r.submitted_at)>Date.parse(prior.submitted_at)||Date.parse(r.submitted_at)===Date.parse(prior.submitted_at)&&r.attempt_id>prior.attempt_id)latest.set(r.lesson_id,r);
 }
 return strands.map(([name,d1,d2])=>({name,days:[d1,d2].map(day=>({day,canonical:canonical.get(day)||null,receipt:latest.get(day)||null}))}));
}
function renderKnowledge(root,receipts=[],progress=[]){
 root.replaceChildren(e('h3','','Карта знань · перші два тижні'),e('p','mini muted','Поточне зарахування береться з навчального прогресу акаунта (v1 і v2). Остання спроба v2 та її теми для повторення показані окремо. Оцінка не є сертифікацією навички.'));
 for(const strand of knowledgeData(receipts,progress)){
  const card=e('div','brain-card');card.append(e('h4','',strand.name));
  for(const {day,canonical:p,receipt:r} of strand.days){
   const line=e('div','');line.append(e('p','','День '+day+' · '+topics[day-1]));
   line.append(e('p','mini muted',p?'Поточний прогрес: '+(p.completed?'зараховано':'не зараховано')+' · найкращий '+p.best+'/10 · останній '+p.last+'/10':'Немає підтвердженого поточного результату в цій карті.'));
   line.append(e('p','mini muted',r?'Остання спроба v2: '+r.score+'/10 · версія '+r.version:'Немає підтверджених даних v2 у цій карті'));
   if(r?.topics_to_review.length){const ul=e('ul');[...new Set(r.topics_to_review)].forEach(t=>ul.append(e('li','',t)));line.append(e('p','mini muted','Повторити за цією спробою v2:'),ul)}
   card.append(line);
  }
  root.append(card)
 }
}
// Prototype profile binding. The host supplies the current canonical snapshot;
// account generation is checked after every asynchronous boundary. No DOM
// update from an obsolete scope, no storage and no fallback to a legacy score.
function knowledgeProfile(root,{transport,readCanonical}={}){
 if(!transport||typeof transport.history!=='function'||typeof transport.isCurrent!=='function'||typeof readCanonical!=='function')return null;
 let closed=false,seq=0;
 const current=()=>!closed&&transport.isCurrent();
 async function refresh(){
  if(!current())return false;
  const ticket=++seq;
  try{
   const [snapshot,progress]=await Promise.all([transport.history(),readCanonical()]);
   if(!current()||ticket!==seq)return false;
   if(!Array.isArray(progress))throw Error('Canonical progress unavailable');
   renderKnowledge(root,snapshot.latest,progress);
   return true;
  }catch{
   if(current()&&ticket===seq)root.replaceChildren(e('p','notice','Не вдалося підтвердити карту знань. Поточний прогрес акаунта не змінено.'));
   return false;
  }
 }
 return {refresh,dispose(){closed=true;seq++;root.replaceChildren()}};
}
// Staging adapter only. No automatic activation or fallback to legacy credit.
// The host supplies an authenticated client, a generation-bound scope and a
// canonical profile reload. The server remains the authority for ownership.
function accountTransport({db,enabled=false,scope,refreshCanonical}={}){
 if(!enabled||typeof db?.rpc!=='function'||typeof scope!=='function'||typeof refreshCanonical!=='function')return null;
 const captured=scope();
 const active=s=>s&&s.loaded===true&&typeof s.uid==='string'&&s.uid.length>0&&Number.isInteger(s.generation);
 if(!active(captured)||captured.online!==true)return null;
 const owner=captured.uid,gen=captured.generation;
 let disposed=false;
 const current=()=>{const s=scope();return !disposed&&active(s)&&s.uid===owner&&s.generation===gen};
 async function call(name,args){
  if(!current()||scope().online!==true)throw Error('Exam account changed or offline');
  const response=await db.rpc(name,args);
  if(!current())throw Error('Stale exam response');
  if(response?.error||!response?.data)throw Error('Exam RPC unavailable');
  return response.data;
 }
 async function status(lesson){
  if(!isInt(lesson,1,14))throw Error('Invalid lesson');
  const r=await call('academy_exam_v2_status',{p_lesson:lesson});
  if(!r||r.lesson_id!==lesson||!Object.keys(r).every(k=>['mode','lesson_id','version'].includes(k))||!['legacy','v2','paused','unavailable'].includes(r.mode)||(r.mode==='v2'?!isInt(r.version,2,2147483647):r.version!==null))throw Error('Invalid exam routing status');
  return r;
 }
 async function start(lesson){
  if(!isInt(lesson,1,14))throw Error('Invalid lesson');
  const r=await call('academy_exam_v2_start',{p_lesson:lesson});
  if(!validOpen(r,lesson)&&!['unavailable','retry_later'].includes(r.status))throw Error('Invalid start response');
  return r;
 }
 async function submit(attempt,answers){
  if(!validText(attempt)||!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).length!==10||!Object.values(answers).every(validText))throw Error('Invalid answers');
  return call('academy_exam_v2_submit',{p_attempt:attempt,p_answers:{...answers}});
 }
 async function history(){
  const r=await call('academy_exam_v2_history',{});
  const keys=['status','attempt_id','lesson_id','version','submitted_at','score','passed','completed','best_score','last_score','stage','topics_to_review'];
  const valid=h=>h&&isInt(h.lesson_id,1,365)&&validReceipt(h,h.lesson_id,h.attempt_id)&&typeof h.submitted_at==='string'&&Number.isFinite(Date.parse(h.submitted_at))&&Object.keys(h).every(k=>keys.includes(k));
  if(r.status!=='ready'||typeof r.has_more!=='boolean'||!Array.isArray(r.latest)||r.latest.length>365||!Array.isArray(r.recent)||r.recent.length>50||!r.latest.every(valid)||!r.recent.every(valid)||new Set(r.latest.map(h=>h.lesson_id)).size!==r.latest.length||new Set(r.recent.map(h=>h.attempt_id)).size!==r.recent.length)throw Error('Invalid history response');
  return r;
 }
 // Receipts are historical, including idempotent responses. Never copy them
 // over current progress; reload canonical state with the same account guard.
 async function reconcile(receipt){
  if(!current()||scope().online!==true||!receipt||!isInt(receipt.lesson_id,1,14)||!validReceipt(receipt,receipt.lesson_id,receipt.attempt_id))return false;
  await refreshCanonical({uid:owner,generation:gen,isCurrent:current});
  return current();
 }
 return {status,start,submit,history,reconcile,isCurrent:current,dispose(){disposed=true}};
}
// Shared integration for the special Day 1 view and modular lesson engine.
// Only explicit server-confirmed legacy status may expose legacy credit.
// The caller owns navigation and must dispose on view/account changes.
function routeLesson(root,{lesson,transport,legacy,onConfirmed}={}){
 if(!isInt(lesson,1,14)||typeof legacy!=='function'||!transport||typeof transport.status!=='function'||typeof transport.isCurrent!=='function')return null;
 let disposed=false,seq=0,view=null;
 const current=()=>!disposed&&transport.isCurrent();
 async function open(){
  if(!current())return false;
  const ticket=++seq;
  if(view){view.dispose();view=null}
  root.replaceChildren(e('p','notice','Перевіряємо доступний формат іспиту…'));
  try{
   const r=await transport.status(lesson);
   if(!current()||ticket!==seq)return false;
   if(r.mode==='legacy'){root.replaceChildren();legacy();return true}
   if(r.mode==='v2'){
    const host=e('div'),message=e('p','mini muted');message.setAttribute('aria-live','polite');root.replaceChildren(host,message);
    view=render(host,{lesson,start:transport.start,submit:transport.submit,isCurrent:()=>current()&&ticket===seq,onReceipt:receipt=>{
     if(!current()||ticket!==seq)return;
     message.textContent='Результат підтверджено. Оновлюємо прогрес акаунта…';
     Promise.resolve().then(()=>transport.reconcile(receipt)).then(ok=>{
      if(!current()||ticket!==seq)return;
      message.textContent=ok?'Прогрес акаунта оновлено.':'Результат підтверджено, але прогрес ще не оновлено. Перевір профіль після відновлення зв’язку.';
      if(ok&&typeof onConfirmed==='function')onConfirmed(receipt);
     }).catch(()=>{if(current()&&ticket===seq)message.textContent='Результат підтверджено, але не вдалося оновити профіль. Не надсилай нову спробу лише для синхронізації.'});
    }});
    return !!view;
   }
   if(r.mode==='paused'||r.mode==='unavailable'){
    root.replaceChildren(e('p','notice',r.mode==='paused'?'Нові спроби тимчасово призупинено. Попередні результати залишаються чинними.':'Іспит поки недоступний.'),b('Перевірити доступність',open));
    return true;
   }
   throw Error('Unknown exam mode');
  }catch{
   if(current()&&ticket===seq)root.replaceChildren(e('p','notice','Не вдалося підтвердити формат іспиту. Старий іспит не відкривається без підтвердження сервера.'),b('Повторити перевірку',open));
   return false;
  }
 }
 return {open,dispose(){disposed=true;seq++;if(view)view.dispose();view=null;root.replaceChildren()}};
}
window.PhoenixExamV2Preview={render,renderKnowledge,knowledgeData,knowledgeProfile,routeLesson,validOpen,validReceipt,accountTransport};
})();
