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
 return !!r&&r.status==='open'&&validText(r.attempt_id)&&r.lesson_id===id&&isInt(r.version,1,2147483647)&&Number.isFinite(Date.parse(r.expires_at))&&Array.isArray(r.questions)&&r.questions.length===MAX&&new Set(r.questions.map(q=>q?.id)).size===MAX&&r.questions.every(q=>q&&validText(q.id)&&validText(q.prompt)&&Object.keys(q).every(k=>k==='id'||k==='prompt'||k==='options')&&Array.isArray(q.options)&&q.options.length===4&&new Set(q.options.map(o=>o?.id)).size===4&&new Set(q.options.map(o=>o?.text)).size===4&&q.options.every(o=>o&&validText(o.id)&&validText(o.text)&&Object.keys(o).every(k=>k==='id'||k==='text')));
}
function validReceipt(r,id,attempt){
 return !!r&&r.status==='graded'&&r.lesson_id===id&&validText(attempt)&&r.attempt_id===attempt&&isInt(r.version,1,2147483647)&&isInt(r.score,0,MAX)&&isInt(r.best_score,r.score,MAX)&&isInt(r.last_score,0,MAX)&&r.passed===(r.score>=PASS)&&r.completed===(r.best_score>=PASS)&&r.stage===8&&Array.isArray(r.topics_to_review)&&r.topics_to_review.every(validText);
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
function renderKnowledge(root,receipts=[]){
 const by=new Map();
 for(const r of Array.isArray(receipts)?receipts:[]){if(!r||!isInt(r.lesson_id,1,14)||!validReceipt(r,r.lesson_id,r.attempt_id))continue;by.set(r.lesson_id,r)}
 root.replaceChildren(e('h3','','Карта знань · перші два тижні'),e('p','mini muted','Лише передані підтверджені результати v2; відсутність запису не означає, що урок не пройдено. Дані v1 та самооцінку показують окремо. Оцінка не є сертифікацією навички.'));
 for(const [name,d1,d2] of strands){const card=e('div','brain-card');card.append(e('h4','',name));for(const day of [d1,d2]){const r=by.get(day),line=e('div','');line.append(e('p','','День '+day+' · '+topics[day-1]),e('p','mini muted',r?'Остання передана спроба: '+r.score+'/10 · найкращий: '+r.best_score+'/10 · '+(r.completed?'зараховано':'не зараховано'):'Немає підтверджених даних v2 у цій карті'));if(r?.topics_to_review.length){const ul=e('ul');[...new Set(r.topics_to_review)].forEach(t=>ul.append(e('li','',t)));line.append(e('p','mini muted','Повторити за цією спробою:'),ul)}card.append(line)}root.append(card)}
}
window.PhoenixExamV2Preview={render,renderKnowledge,validOpen,validReceipt};
})();
