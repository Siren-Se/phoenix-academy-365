/* PHOENIX · review recommendations derived from existing account history.
 * Pure computation; no storage, RPC, XP, completion, or answer-key access.
 * Spaced intervals are an editorial heuristic, not a calibrated memory model.
 */
(function(){
'use strict';
const intervals=[1,3,7,14,30];
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
function offset(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function dateOf(t){if(typeof t!=='string'||!Number.isFinite(Date.parse(t)))return null;const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t));return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-')}
const score=s=>Number.isInteger(s)&&s>=0&&s<=10;
const lesson=n=>Number.isInteger(n)&&n>=1&&n<=365;
function plan(progress,history,{today,published=()=>true,historyComplete=false}={}){
 if(!validDay(today))return [];
 const seen=new Set(),by=new Map();
 for(const h of Array.isArray(history)?history:[]){
  if(!h||!lesson(h.lesson_id)||!score(h.score)||typeof h.id!=='string'||!h.id||seen.has(h.id))continue;
  const day=dateOf(h.attempted_at);if(!day||day>today)continue;seen.add(h.id);
  if(!by.has(h.lesson_id))by.set(h.lesson_id,[]);
  by.get(h.lesson_id).push({...h,day});
 }
 const rows=[];
 for(const p of Array.isArray(progress)?progress:[]){
  if(!p||!lesson(p.lesson_id)||!published(p.lesson_id)||rows.some(r=>r.lesson===p.lesson_id)||!score(p.last_score)&&!p.completed)continue;
  const hs=(by.get(p.lesson_id)||[]).sort((a,b)=>Date.parse(a.attempted_at)-Date.parse(b.attempted_at)||a.id.localeCompare(b.id));
  const last=hs.at(-1);let due=null,level=0,anchor=null;
  if(last){
   for(const h of hs){
    if(h.score<7){level=0;anchor=null;due=h.day;continue}
    if(h.score<9){level=0;anchor=h.day;due=offset(h.day,1);continue}
    if(anchor===null){level=0;anchor=h.day;due=offset(h.day,1)}
    else if(h.day>anchor&&h.day>=due){level=Math.min(level+1,intervals.length-1);anchor=h.day;due=offset(h.day,intervals[level])}
   }
   // A last_score disagreement may signal a concurrent or unloaded record.
   if(score(p.last_score)&&p.last_score!==last.score){due=null}
  }
  const latest=score(p.last_score)?p.last_score:last?.score??null;
  const status=latest!==null&&latest<7?'repair':due===null?'unknown':due<=today?'due':'later';
  rows.push({lesson:p.lesson_id,completed:!!p.completed,lastScore:latest,bestScore:score(p.best_score)?p.best_score:null,due,status,interval:due&&latest>=7?intervals[level]:null,observed:hs.length,historyComplete:!!historyComplete});
 }
 const priority={repair:0,due:1,unknown:2,later:3};
 return rows.sort((a,b)=>priority[a.status]-priority[b.status]||(a.due||'9999-99-99').localeCompare(b.due||'9999-99-99')||a.lesson-b.lesson);
}
function el(tag,cls,txt){const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x}
function action(txt,fn){const b=el('button','',txt);b.type='button';b.onclick=fn;return b}
function render(root,rows,{title=n=>'День '+n,open=()=>{},historyComplete=false}={}){
 root.replaceChildren();
 const urgent=rows.filter(r=>r.status==='due'||r.status==='repair');
 const msg=urgent.length?'Рекомендовано сьогодні: '+urgent.length+'. Почни з 1–3 тем за бажанням.':'За доступною історією термінових повторень немає.';
 root.append(el('p','notice',msg),el('p','mini muted','Графік побудовано за наявними навчальними спробами, а не сертифікованою оцінкою навичок. Без штрафів і додаткового XP.'));
 if(!historyComplete)root.append(el('p','mini muted','Історію завантажено не повністю. Інтервали консервативні; для тем без запису дата не визначається. Завантаж ще записи в історії іспитів.'));
 if(!rows.length){root.append(el('p','muted','Після першої оціненої спроби тут з’явиться маршрут повторення.'));return}
 const groups=[['repair','Спочатку розібрати помилки'],['due','Можна повторити сьогодні'],['unknown','Потрібні додаткові записи'],['later','Наступні повторення']];
 for(const [key,label] of groups){const entries=rows.filter(r=>r.status===key);if(!entries.length)continue;
  const group=el('details','lesson-standard-details');group.open=key==='repair'||key==='due';group.append(el('summary','',label+' · '+entries.length));
  for(const r of entries){const row=el('div','review-entry');row.append(el('b','',title(r.lesson)),el('p','mini muted','Останній відомий бал: '+(r.lastScore===null?'—':r.lastScore+'/10')+' · '+(r.completed?'День зараховано':'День ще не зараховано')));
   if(r.due&&key!=='unknown')row.append(el('p','mini muted','Орієнтир: '+r.due.split('-').reverse().join('.')+(r.interval?' · інтервал '+r.interval+' дн.':'')));
   else row.append(el('p','mini muted','Точна дата рекомендації невідома.'));
   row.append(action('Повторити конспект',()=>open(r.lesson,6)),action('Самостійна практика',()=>open(r.lesson,5)));
   group.append(row);
  }root.append(group);
 }
}
window.PhoenixReviewRoute={plan,render,dateOf,offset};
})();
