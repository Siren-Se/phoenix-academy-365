/* PHOENIX lesson modules: register only editorially approved lessons. */
(function(){
const modules=new Map(),sessions=new Map();
const steps=['Інтрига','Теорія','Атлас','Лабораторія','Практика','Конспект','Іспит','Результат'];
function register(id,m){
 if(!Number.isInteger(id)||id<2||id>365||modules.has(id))throw Error('Invalid or duplicate lesson '+id);
 if(!m||typeof m.subtitle!=='string'||!Array.isArray(m.stages)||m.stages.length!==6||m.stages.some(f=>typeof f!=='function')||!Array.isArray(m.quiz)||m.quiz.length!==10||m.quiz.some(q=>typeof q.question!=='string'||!Array.isArray(q.options)||q.options.length<2||q.options.some(o=>typeof o!=='string')||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.options.length||typeof q.explanation!=='string')||!Array.isArray(m.takeaways)||!m.takeaways.length)throw Error('Incomplete lesson '+id);
 if(!window.PhoenixLessonStandard?.get(id))throw Error('Missing educational standard for lesson '+id);
 modules.set(id,m);
}
const get=(id)=>modules.get(id),published=id=>id===1||modules.has(id);
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function action(text,handler,cls=''){const b=element('button',cls,text);b.type='button';b.onclick=handler;return b}
function panel(title){let p=element('div','panel lesson-article');if(title)p.append(element('h3','',title));return p}
function paragraph(text){return element('p','',text)}
function choice(root,question,options,feedback){root.append(element('h3','',question));const wrap=element('div','options'),out=element('p','notice');out.hidden=true;options.forEach((o,i)=>wrap.append(action(o,()=>{out.textContent=feedback(i);out.hidden=false;for(const b of wrap.children)b.setAttribute('aria-pressed',String(b.textContent===o))})));root.append(wrap,out)}
function clear(){sessions.clear()}
function show(root,id,ctx,requested){
 const m=get(id);if(!m)return false;
 const data=ctx.state(id),prior=sessions.get(id);
 const stage=Math.max(1,Math.min(8,requested??prior?.stage??data.stage??1));
 let runtime=prior||{stage,qi:0,score:0,answers:[],answered:false,finished:false};runtime.stage=stage;sessions.set(id,runtime);
 const header=panel();header.append(element('div','eyebrow','День '+String(id).padStart(3,'0')+' / 365 · '+ctx.category(id)),element('h2','',ctx.title(id)),paragraph(m.subtitle));const row=element('div','row');
 const fav=action(ctx.favorite(id)?'★ Збережено':'☆ Зберегти',()=>{ctx.toggle(id);fav.textContent=ctx.favorite(id)?'★ Збережено':'☆ Зберегти'});row.append(action('← До каталогу',ctx.catalog),fav);header.append(row);window.PhoenixLessonStandard.header(header,id);
 const label=element('p','mini muted','Етап '+stage+' / 8 · '+steps[stage-1]),meter=element('div','meter'),fill=element('span');fill.style.width=stage/8*100+'%';meter.append(fill);header.append(label,meter);
 const nav=element('nav','lesson-nav');steps.forEach((n,i)=>{let b=action((i+1)+'. '+n,()=>ctx.go(id,i+1));b.setAttribute('aria-current',String(i+1===stage));nav.append(b)});header.append(nav);
 const content=panel(steps[stage-1]);let body=element('div');content.append(body);root.replaceChildren(header,content);
 const helpers={element,action,panel,paragraph,choice,state:()=>ctx.state(id)};
 const note=(field,label)=>{let block=element('div','exercise'),lab=element('label','',label),area=element('textarea');area.id='moduleNote-'+field;lab.htmlFor=area.id;area.rows=5;area.maxLength=20000;area.value=ctx.state(id)[field]||'';let status=element('small','muted',ctx.account()?'Збережи зміни кнопкою.':'Гостьові дані залишаються в браузері.');status.setAttribute('aria-live','polite');area.oninput=()=>{ctx.draft(id,field,area.value);status.textContent=ctx.account()?'Є незбережені зміни.':'Збережено в браузері.'};block.append(lab,area);if(ctx.account())block.append(action('Зберегти в акаунті',()=>{ctx.note(id,field,area.value);status.textContent='Запит на збереження надіслано. Статус — у профілі.'}));block.append(status);body.append(block)};
 if(stage<=6){m.stages[stage-1](body,helpers);if(stage===5){window.PhoenixIndependentPractice?.render(body,id);note('reflection','Особисті нотатки');}if(stage===6)window.PhoenixLessonStandard.study(body,id)}
 else if(stage===7){const legacy=()=>{if(ctx.pending?.(id)){body.append(paragraph('Відповіді надіслано. Очікуємо підтвердження сервера. За потреби повтори синхронізацію в профілі.'))}else if(runtime.finished){body.append(paragraph('Попередню спробу завершено.'),action('Почати новий тест',()=>{sessions.set(id,{stage:7,qi:0,score:0,answers:[],answered:false,finished:false});ctx.go(id,7)}))}else{const q=m.quiz[runtime.qi];body.append(element('div','eyebrow','Запитання '+(runtime.qi+1)+' / 10'),element('h3','',q.question));let opts=element('div','options'),feedback=element('p','notice'),next=action(runtime.qi===9?'Завершити іспит':'Наступне запитання',()=>{if(!runtime.answered)return;if(runtime.qi===9){if(ctx.exam(id,runtime.score,runtime.answers.slice())){runtime.finished=true;ctx.go(id,8)}}else{runtime.qi++;runtime.answered=false;runtime.selected=null;ctx.go(id,7)}},'primary');feedback.hidden=!runtime.answered;next.disabled=!runtime.answered;q.options.forEach((o,i)=>{let b=action(o,()=>{if(runtime.answered)return;runtime.answered=true;runtime.selected=i;runtime.answers[runtime.qi]=i;if(i===q.correct)runtime.score++;ctx.go(id,7)});if(runtime.answered){b.disabled=true;if(i===q.correct)b.classList.add('correct');else if(i===runtime.selected)b.classList.add('wrong')}opts.append(b)});if(runtime.answered)feedback.textContent=(runtime.selected===q.correct?'Правильно! ':'Не зовсім. ')+q.explanation;body.append(opts,feedback,next)}};if(ctx.pending?.(id)||ctx.routeExam?.(body,id,legacy)!==true)legacy()}
 else{const d=ctx.state(id),pending=ctx.pending?.(id);body.append(element('h2','',pending?'Перевіряємо відповіді…':d.lastScore==null?'Іспит ще не складено':d.lastScore+' / 10'),paragraph(pending?'XP та зарахування оновляться після підтвердження сервера. Статус синхронізації доступний у профілі.':d.lastScore==null?'Перейди до іспиту.':d.lastScore>=7?'Заняття зараховано!':'Для зарахування потрібно 7/10.'));if(typeof m.result==='function')m.result(body,helpers,d,!!pending);const list=element('ul');m.takeaways.forEach(t=>list.append(element('li','',t)));body.append(list);const review=element('div');window.PhoenixLessonStandard.review(review,id,m.quiz,!!pending);body.append(review);if(!pending)body.append(action('Повторити іспит',()=>{sessions.set(id,{stage:7,qi:0,score:0,answers:[],answered:false,finished:false});ctx.go(id,7)}));note('learningNote','Головне відкриття')}
 const footer=element('div','row');if(stage>1)footer.append(action('← '+steps[stage-2],()=>ctx.go(id,stage-1)));if(stage<7)footer.append(action(steps[stage]+' →',()=>ctx.go(id,stage+1),'primary'));if(stage===8)footer.append(action('До профілю →',ctx.profile,'primary'));content.append(footer);return true;
}
function refresh(root,id,ctx){const runtime=sessions.get(id);if(runtime&&(runtime.stage===7||runtime.stage===8))show(root,id,ctx,runtime.stage)}
window.PhoenixLessons={register,get,published,show,clear,refresh};
})();