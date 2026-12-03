/* PHOENIX author courses: independent plan registry and shared course outline. No account data or assessment. */
(function(){
const registry=new Map(),slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),nonempty=s=>typeof s==='string'&&s.trim().length>0,strings=a=>Array.isArray(a)&&a.length>0&&a.every(nonempty);
function register(c){if(!c||!slug(c.key)||registry.has(c.key)||!slug(c.direction)||!nonempty(c.version)||c.status!=='planned'||![c.title,c.level,c.audience,c.prerequisites,c.project].every(nonempty)||!strings(c.goals)||!strings(c.rubric)||!Array.isArray(c.minutes)||c.minutes.length!==2||!c.minutes.every(n=>Number.isInteger(n)&&n>0)||c.minutes[0]>c.minutes[1]||!Array.isArray(c.modules)||!c.modules.length)throw Error('Invalid author course');const seen=new Set();for(const m of c.modules){if(!slug(m.key)||seen.has(m.key)||m.status!=='planned'||![m.title,m.goal,m.practice].every(nonempty)||!Array.isArray(m.lessons)||!m.lessons.length)throw Error('Invalid author module');seen.add(m.key);const lessons=new Set();for(const l of m.lessons){if(!slug(l.key)||lessons.has(l.key)||!nonempty(l.title)||l.status!=='planned')throw Error('Invalid author lesson');lessons.add(l.key)}}registry.set(c.key,JSON.parse(JSON.stringify(c)))}
const get=k=>registry.has(k)?JSON.parse(JSON.stringify(registry.get(k))):null,list=()=>[...registry.keys()].map(get),stats=c=>({modules:c.modules.length,lessons:c.modules.reduce((n,m)=>n+m.lessons.length,0),published:c.modules.reduce((n,m)=>n+m.lessons.filter(l=>lessonAt(c.key,m.key,l.key)).length,0)});
const materials=new Map(),path=(c,m,l)=>[c,m,l].join('/'),lessonAt=(c,m,l)=>materials.get(path(c,m,l))||null;
function registerLesson(course,module,lesson,d){const c=get(course),m=c?.modules.find(x=>x.key===module),l=m?.lessons.find(x=>x.key===lesson),k=path(course,module,lesson);if(!l||materials.has(k)||!d||d.title!==l.title||!nonempty(d.version)||!nonempty(d.intro)||!strings(d.goals)||!strings(d.summary)||!Array.isArray(d.minutes)||d.minutes.length!==2||!d.minutes.every(x=>Number.isInteger(x)&&x>0)||d.minutes[0]>d.minutes[1])throw Error('Invalid lesson');for(const name of ['theory','glossary'])if(!Array.isArray(d[name])||!d[name].length||!d[name].every(x=>Array.isArray(x)&&x.length===2&&x.every(nonempty)))throw Error('Invalid '+name);if(d.activities&&!Object.entries(d.activities).every(([k,v])=>['atlas','lab'].includes(k)&&activities.has(v)))throw Error('Invalid activity');if(d.tiers&&(!Array.isArray(d.tiers)||!d.tiers.length||!d.tiers.every(t=>nonempty(t.title)&&Array.isArray(t.quiz)&&t.quiz.length&&t.quiz.every(q=>Array.isArray(q)&&q.length===4&&nonempty(q[0])&&strings(q[1])&&q[1].length>=2&&new Set(q[1]).size===q[1].length&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length&&nonempty(q[3])))))throw Error('Invalid practice tiers');if(d.cases&&(!Array.isArray(d.cases)||!d.cases.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty)&&/^https:\/\//.test(x[2]))))throw Error('Invalid study case');if(d.openTasks&&(!Array.isArray(d.openTasks)||!d.openTasks.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty))))throw Error('Invalid open tasks');if(!Array.isArray(d.practice)||!d.practice.length||!d.practice.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty)))throw Error('Invalid practice');if(!Array.isArray(d.sources)||!d.sources.length||!d.sources.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty)&&/^https:\/\//.test(x[1])))throw Error('Invalid source');if(!Array.isArray(d.quiz)||!d.quiz.length||!d.quiz.every(q=>Array.isArray(q)&&q.length===4&&nonempty(q[0])&&strings(q[1])&&q[1].length>=2&&new Set(q[1]).size===q[1].length&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length&&nonempty(q[3])))throw Error('Invalid quiz');materials.set(k,JSON.parse(JSON.stringify(d)))}
const getLesson=(c,m,l)=>{const d=lessonAt(c,m,l);return d?JSON.parse(JSON.stringify(d)):null},totalPublished=()=>[...materials.keys()].length;
const activities=new Map();function registerActivity(key,fn){if(!slug(key)||typeof fn!=='function'||activities.has(key))throw Error('Invalid activity');activities.set(key,fn)}
function activity(root,d,key,context={}){const fn=activities.get(d.activities?.[key]);if(fn)fn(root,d,context);else root.append(el('p','mini muted','Інтерактив не передбачено для цього блоку.'))}
function foundationAward(root){let was=null;const panel=el('div','panel original-foundation-award'),art=el('div','original-foundation-emblem'),body=el('div','original-foundation-body');art.setAttribute('aria-hidden','true');const svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};const icon=svg('svg',{viewBox:'0 0 120 120',width:96,height:96});icon.append(svg('circle',{cx:60,cy:60,r:55,fill:'#1d302e',stroke:'#c6ab73','stroke-width':1.5}),svg('circle',{cx:60,cy:60,r:49,fill:'none',stroke:'#c6ab73','stroke-dasharray':'2 4'}));for(let j=0;j<8;j++){const g=svg('g',{transform:'translate(60 60) rotate('+45*j+')'});g.append(svg('path',{d:'M0 -4 C-15 -14 -16 -31 0 -42 C16 -31 15 -14 0 -4Z',fill:'#365d4f',stroke:'#d4b97f'}));icon.append(g)}icon.append(svg('circle',{cx:60,cy:60,r:13,fill:'#203d33',stroke:'#dfc18a'}));const symbol=svg('text',{x:60,y:65,'text-anchor':'middle',fill:'#dfc18a','font-size':15});icon.append(symbol);art.append(icon);panel.append(art,body);root.append(panel);function draw(){const a=window.PhoenixOriginalProgress?.foundationStatus?.();body.replaceChildren();const newly=was===false&&a?.earned===true;was=!!a?.earned;symbol.textContent=a?.earned?'✓':'·';if(newly)panel.classList.add('original-award-unlock');else if(!a?.earned)panel.classList.remove('original-award-unlock');panel.setAttribute('data-earned',String(!!a?.earned));body.append(el('div','eyebrow','PHOENIX · Йога · Відзнака 01'),el('h3','','Хранитель мудрості'),el('p','',a?.earned?'Відзнаку відкрито!':'Відзнака ще закрита'));if(!a?.available){body.append(el('p','mini muted','Локальний прогрес недоступний. Перевір сховище або режим навчання.'));return}const ul=el('ul','original-foundation-conditions'),rows=[[a.lessons===3,'Опрацьовано занять: '+a.lessons+'/3'],[a.best!==null&&a.best>=5,'Найкращий підсумковий тест: '+(a.best===null?'ще не пройдено':a.best+'/6')+' · потрібно 5/6'],[a.project===15,'Самооцінка проєкту: '+[1,2,4,8].filter(n=>a.project&n).length+'/4 критеріїв']];for(const [ok,label] of rows)ul.append(el('li','',(ok?'✓ ':'○ ')+label));body.append(ul);if(a.earned&&a.firstEarned)body.append(el('p','mini','Перша фіксація відзнаки: '+a.firstEarned));if(newly){const notice=el('p','original-award-notice','✧ Нова відзнака! Хранитель мудрості');notice.setAttribute('role','status');body.append(notice)}body.append(el('p','mini muted','Навчальна відзнака, не сертифікат. Зберігається локально; для акаунта доступна хмарна копія. Зняття необхідних позначок знову закриває відзнаку.'))}draw();return draw}
const yogaAwards=[['history','Хранитель мудрості','✿'],['styles','Дослідник шляхів','✥'],['anatomy','Вартовий тіла','⬡'],['breath','Майстер дихання','≈'],['asanas','Майстер форми','△'],['balance','Вартовий рівноваги','⚖'],['mobility','Майстер руху','❧'],['strength','Внутрішня сила','✧'],['relax','Хранитель тиші','☾'],['personal','Творець власного шляху','✎']];
function yogaAwardCollection(root){const panel=el('div','panel'),grid=el('div','original-award-collection'),course=get('yoga'),a=window.PhoenixOriginalProgress?.foundationStatus?.();panel.append(el('h3','','Колекція відзнак йоги'),el('p','mini muted',(a?.earned?1:0)+'/10 відзнак модулів · решта в розробці'));yogaAwards.forEach(([key,title,glyph],j)=>{const earned=j===0&&a?.earned===true,item=el('a','original-award-tile'),mod=course?.modules.find(m=>m.key===key);item.href='#originals/module/yoga/'+key;item.setAttribute('data-earned',String(earned));const seal=el('span','original-award-glyph',glyph);seal.setAttribute('aria-hidden','true');item.append(seal,el('small','muted','Модуль '+String(j+1).padStart(2,'0')),el('b','',title),el('small','muted',mod?.title||''),el('small','mini',earned?'Отримано · '+(a.firstEarned||'дата невідома'):j===0?'Умови ще не виконано':'У планах'));grid.append(item)});panel.append(grid);const final=el('div','original-award-final');final.append(el('span','original-award-glyph','🐦‍🔥'),el('h4','','Фенікс гармонії'),el('p','mini muted','Підсумкова відзнака курсу · '+(a?.earned?1:0)+'/10 модульних відзнак. У планах до публікації всіх модулів.'));panel.append(final);root.append(panel)}
function foundationCloudPanel(root,onRestore=()=>{}){const api=window.PhoenixOriginalCloud,p=window.PhoenixOriginalProgress,panel=el('div','panel'),out=el('p','mini muted'),read=el('button','','Перевірити хмару'),save=el('button','','Зберегти копію в акаунті'),load=el('button','','Відновити з акаунта');panel.append(el('h3','','Хмарна копія відзнаки'),el('p','mini muted','Копія охоплює позначки трьох занять, найкращий і останній результат підсумкового тесту, критерії проєкту та дату. Не містить зошитів чи відповідей. Це окрема ручна копія, не автоматична синхронізація всіх занять.'));root.append(panel);if(!api?.ready()||!p?.active()){panel.append(el('p','mini muted','Увійди в акаунт, щоб зберегти або відновити копію. Гостьові результати не імпортуються автоматично.'));return}const epoch=api.epoch(),localEpoch=p.epoch(),live=()=>panel.isConnected&&api.epoch()===epoch&&p.epoch()===localEpoch;let known=false,record=null,busy=false,conflict=false,baseline=null;out.setAttribute('role','status');read.type=save.type=load.type='button';function buttons(){read.disabled=busy;save.disabled=busy||!known||conflict||!baseline;load.disabled=busy||!known||!record||!baseline}function describe(r){if(!r)return 'ще немає';return [r.intro_marks,r.limbs_marks,r.modern_marks].filter(x=>x===255).length+'/3 занять · тест '+(r.best===null?'—':r.best+'/6')+' · проєкт '+[1,2,4,8].filter(x=>r.project&x).length+'/4'+(r.first_earned?' · дата '+r.first_earned:'')}function same(x,y){return !!x&&!!y&&['intro_marks','limbs_marks','modern_marks','best','last_score','project','first_earned'].every(k=>x[k]===y[k])}function paint(){out.textContent='На пристрої: '+describe(baseline)+'. У хмарі: '+describe(record)+'. '+(conflict?'Копія змінилася на іншому пристрої; перевір ще раз.':record&&same(baseline,record)?'Копії збігаються.':known?'Обери дію, якщо хочеш перенести дані.':'Спочатку перевір хмару.');buttons()}read.onclick=async()=>{if(!live()||busy)return;busy=true;known=false;conflict=false;buttons();out.textContent='Перевіряємо хмару…';try{const r=await api.foundationGet();if(!live())return;record=r;baseline=p.foundationSnapshot();known=true;paint()}catch{if(live())out.textContent='Не вдалося перевірити хмару. Локальні дані не змінено.'}finally{busy=false;if(live())buttons()}};save.onclick=async()=>{if(!live()||busy||!known||conflict)return;const value=p.foundationSnapshot();if(!value)return;if(!same(value,baseline)){baseline=value;paint();out.textContent+=' Локальні дані змінилися; перевір показники й натисни збереження ще раз.';return}if(record&&!same(value,record)&&!window.confirm('Замінити хмарну копію відзнаки й трьох позначок локальними даними?'))return;busy=true;buttons();try{const r=await api.foundationSave(value,record?.revision||0);if(!live())return;record=r.record;conflict=r.status==='conflict';baseline=p.foundationSnapshot();paint();if(!conflict)out.textContent+=' Хмарну копію збережено.'}catch{if(live())out.textContent='Збереження не підтверджено. Перевір хмару повторно.';known=false}finally{busy=false;if(live())buttons()}};load.onclick=()=>{if(!live()||busy||!known||!record||!baseline)return;if(!window.confirm('Замінити локальні позначки трьох занять, підсумковий результат і критерії проєкту хмарною копією? Зошити не зміняться.'))return;if(p.restoreFoundation(record,baseline)){baseline=p.foundationSnapshot();paint();out.textContent+=' Хмарну копію відновлено.';onRestore()}else{out.textContent='Локальна копія змінилася або недоступна. Перевір хмару повторно.';known=false;buttons()}};panel.append(out,read,save,load);paint()}
function renderLesson(root,d,{key=null}={}){
 const body=el('article','original-lesson-body'),nav=el('div','original-stage-nav'),meter=el('p','mini muted'),content=el('div','original-stage-content'),footer=el('div','original-stage-nav'),progress=window.PhoenixOriginalProgress,epoch=progress?.epoch(),active=()=>!progress||progress.epoch()===epoch,mark=key&&progress?progress.get(key,d.version):{stage:0,done:[]},completed=new Set(mark.done),prefs=progress?.prefs()||{size:18,spacing:1.65},status=el('p','mini muted'),controls=el('details','original-reading-settings');status.setAttribute('role','status');
 body.append(el('div','eyebrow','Заняття · '+d.minutes.join('–')+' хв · '+d.version),el('h3','',d.title),...(d.subtitle?[el('p','yoga-story-subtitle',d.subtitle)]:[]),el('p','mini muted','Самостійне навчання. Позначки й останній блок можна зберегти в акаунті вручну. Налаштування читання та збережений дослідницький зошит залишаються на цьому пристрої. Чернетки тестів не передаються. XP не нараховується.'));
 const names=Array.isArray(d.stageNames)&&d.stageNames.length===8?d.stageNames:['Вступ','Теорія','Атлас','Лабораторія','Практика','Конспект','Самоперевірка','Джерела'],tiers=d.tiers||[{title:'Базовий',quiz:d.quiz}],answers=tiers.map(()=>new Map()),visited=new Set(),buttons=[],drafts=new Map();let selected=mark.stage,tier=0,route=Math.max(0,Math.min((d.routes?.length||1)-1,key&&progress?.routeChoice?progress.routeChoice(key,d.version):0));let focused=false,cloudUpdate=()=>{},storyPage=0;const quizPage=tiers.map(()=>0);let notebook=key&&progress?.note?progress.note(key):'',notebookBase=notebook,marksBase=mark.done.slice();
 function shuffleOptions(quiz){return quiz.map(([q,options,correct,why])=>{const order=options.map((_,j)=>j);for(let j=order.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}return [q,order.map(j=>options[j]),order.indexOf(correct),why]})}
 const quizOrders=tiers.map(t=>d.shuffleQuiz?shuffleOptions(t.quiz):t.quiz),savedAttempts=new Set();const foundation=key==='yoga/history/modern'&&d.version==='v1';let updateFoundation=()=>{};
 const p=t=>content.append(el('p','',t)),head=t=>content.append(el('h4','',t)),list=arr=>{const ul=el('ul');arr.forEach(t=>ul.append(el('li','',t)));content.append(ul)};
 function renderFigure(f){const figure=el('figure','original-figure');figure.append(el('h4','',f.title));if(f.kind==='diagram'){const svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};const s=svg('svg',{viewBox:'0 0 320 120',role:'img','aria-label':f.title});const label=(txt,x,y)=>{const n=svg('text',{x,y,fill:'#dfbc83','font-size':11,'text-anchor':'middle'});n.textContent=txt;s.append(n)};s.append(svg('rect',{width:320,height:120,rx:8,fill:'#191720'}));if(f.diagram==='earth-moon'){s.append(svg('circle',{cx:20,cy:50,r:4.5,fill:'#6ea6cd'}),svg('circle',{cx:291.5,cy:50,r:1.23,fill:'#c0a2ec'}),svg('line',{x1:20,y1:75,x2:291.5,y2:75,stroke:'#dfbc83','stroke-dasharray':'4 3'}));label('Земля',26,33);label('Місяць',290,33);label('≈ 30 діаметрів Землі',160,100)}else if(f.diagram==='parallax'){s.append(svg('line',{x1:45,y1:95,x2:160,y2:52,stroke:'#dfbc83'}),svg('line',{x1:275,y1:95,x2:160,y2:52,stroke:'#dfbc83'}),svg('line',{x1:160,y1:52,x2:245,y2:20,stroke:'#dfbc83','stroke-dasharray':'3 3'}),svg('line',{x1:160,y1:52,x2:75,y2:20,stroke:'#dfbc83','stroke-dasharray':'3 3'}),svg('circle',{cx:160,cy:52,r:5,fill:'#dfbc83'}),svg('circle',{cx:45,cy:95,r:7,fill:'#6ea6cd'}),svg('circle',{cx:275,cy:95,r:7,fill:'#6ea6cd'}));label('Зоря',160,42);label('Тло',160,14);label('Земля: дві точки орбіти',160,115)}figure.append(s)}else if(f.kind==='photo'){const b=el('button','','Завантажити ілюстрацію'+(f.size?' · '+f.size:'')),out=el('div','original-image-slot');b.type='button';b.onclick=()=>{if(!active())return;const img=el('img','original-source-image');img.alt=f.title;img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{out.replaceChildren(el('p','mini muted','Зображення недоступне. Відкрий офіційне джерело нижче.'));b.disabled=false};img.src=f.url;out.replaceChildren(img);b.disabled=true};figure.append(b,out);const a=el('a','','Сторінка джерела ↗');a.href=f.source;a.target='_blank';a.rel='noopener noreferrer';figure.append(a)}figure.append(el('figcaption','',f.description),el('p','mini muted',f.credit));return figure}

 function storyDiagram(v){const fig=el('figure','yoga-story-diagram');fig.append(el('h4','',v.title));const make=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,x] of Object.entries(attrs))n.setAttribute(k,String(x));return n},svg=make('svg',{viewBox:'0 0 320 184',role:'img','aria-label':v.title});const txt=(str,x,y,size,color)=>{const t=make('text',{x,y,'text-anchor':'middle','font-size':size,fill:color});t.textContent=str;return t};svg.append(make('rect',{width:320,height:184,rx:14,fill:'#192d28'}),make('circle',{cx:160,cy:40,r:27,fill:'#315348',stroke:'#d8bf87'}),txt(v.center,160,44,11,'#f0d69b'));v.nodes.forEach(([title,label],j)=>{const x=10+j*104;svg.append(make('path',{d:'M160 67 L160 85 L'+(x+50)+' 85 L'+(x+50)+' 103',fill:'none',stroke:'#b5cbb9','stroke-width':1.5}),make('rect',{x,y:103,width:100,height:61,rx:9,fill:'#294b40',stroke:'#a99568'}),txt(title,x+50,125,title.length>12?9:11,'#f0d69b'),txt(label,x+50,144,label.length>15?9:11,'#edf3e9'))});fig.append(svg,el('figcaption','',v.note));return fig}
 function renderStory(){const wrap=el('section','yoga-story-reader'),page=el('div','yoga-story-page'),nav=el('div','original-stage-nav'),count=el('p','mini muted'),prev=el('button','','← Попередня глава'),next=el('button','','Наступна глава →'),allToggle=el('button','','Читати все без переходів'),jumpLabel=el('label','original-draft-label','Глави'),jump=el('select');const chapters=d.storyChapters||d.theory.map(([t],i)=>({title:t,start:i,end:i+1}));let showAll=false;storyPage=Math.min(storyPage,chapters.length-1);prev.type=next.type=allToggle.type='button';count.setAttribute('role','status');chapters.forEach((ch,i)=>{const opt=el('option','',String(i+1)+'. '+ch.title);opt.value=String(i);jump.append(opt)});jumpLabel.append(jump);
 function cardAt(idx){const [title,value]=d.theory[idx],card=d.storyCards[idx],section=el('article','yoga-discovery-card');section.append(el('h4','',title));const scene=el('div','yoga-story-scene');scene.append(el('span','yoga-story-symbol',card.symbol),el('p','eyebrow','ЗАГАДКА'),el('p','',card.scene),el('b','',card.question));section.append(scene);for(const f of d.figures||[])if(f.section===idx)section.append(renderFigure(f));const reveal=el('details','original-answer yoga-discovery-reveal');reveal.open=showAll;reveal.append(el('summary','','Розкрити відповідь і прочитати історію'),el('p','',card.answer));value.split('\n\n').forEach(v=>reveal.append(el('p','',v)));if(d.storyVisuals?.[idx])reveal.append(storyDiagram(d.storyVisuals[idx]));const insight=el('div','yoga-story-insight');insight.append(el('b','','Маленьке відкриття'),el('p','',card.insight));reveal.append(insight);const deep=el('details','original-answer');deep.open=route!==0;deep.append(el('summary','','Для допитливих · академічне пояснення та джерела'));(d.deepTheory?.[idx]||'').split('\n\n').filter(Boolean).forEach(v=>deep.append(el('p','',v)));for(const [label,url] of d.sectionSources?.[idx]||[]){const a=el('a','mini',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';deep.append(a)}reveal.append(deep);section.append(reveal);return section}
 function paint(){const ch=chapters[storyPage];count.textContent=showAll?'Усі '+d.theory.length+' історій':'Глава '+(storyPage+1)+' із '+chapters.length+' · '+ch.title;jump.value=String(storyPage);page.replaceChildren();const start=showAll?0:ch.start,end=showAll?d.theory.length:ch.end;for(let j=start;j<end;j++){page.append(cardAt(j));const ci=chapters.findIndex(ch=>ch.end===j+1);if(ci>=0&&d.chapterSummaries?.[ci]){const recap=el('div','original-lab-result');recap.append(el('h4','','Проміжний підсумок'),el('p','',d.chapterSummaries[ci]));page.append(recap)}}prev.disabled=showAll||storyPage===0;next.disabled=showAll||storyPage===chapters.length-1;allToggle.textContent=showAll?'Повернутися до глав':'Розгорнути всі історії й читати без переходів';jump.disabled=showAll}
 function move(n){if(!active()||!wrap.isConnected)return;storyPage=Math.max(0,Math.min(chapters.length-1,n));paint();wrap.scrollIntoView?.({block:'start'})}prev.onclick=()=>move(storyPage-1);next.onclick=()=>move(storyPage+1);jump.onchange=()=>move(Number(jump.value)||0);allToggle.onclick=()=>{if(!active()||!wrap.isConnected)return;showAll=!showAll;paint()};nav.append(prev,next);wrap.append(count,jumpLabel,allToggle,page,nav,el('p','mini muted','Відкривай загадки в своєму темпі. Позначка опрацювання стосується всього блоку.'));content.append(wrap);paint();if(d.cases?.length){const extra=el('details','original-answer');extra.append(el('summary','',(d.casesTitle||'Додаткове читання')+' ('+d.cases.length+')'));extra.open=route!==0;for(const [title,txt,url] of d.cases){const card=el('details','original-answer'),a=el('a','','Переглянути першоджерело ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';card.append(el('summary','',title),el('p','',txt),a);extra.append(card)}content.append(extra)}}
 function storyGames(){if(!d.storyGames?.length&&!d.attentionPractice)return;const holder=el('div','yoga-story-games');content.append(holder);holder.append(el('h4','','Спробуй самостійно'));const makeButton=(t,fn)=>{const b=el('button','',t);b.type='button';b.onclick=fn;return b};const valid=()=>active()&&holder.isConnected;for(const game of d.storyGames||[]){const card=el('details','original-answer yoga-game-card');card.append(el('summary','',game.title),el('p','',game.prompt));const area=el('div','yoga-story-scene'),result=el('p','mini');result.setAttribute('role','status');card.append(area);holder.append(card);
 if(game.kind==='match'){const fields=[],options=game.pairs.map(x=>x[1]).sort((a,b)=>a.localeCompare(b,'uk'));game.pairs.forEach(([term])=>{const label=el('label','original-draft-label',term),select=el('select'),empty=el('option','','Обери значення');empty.value='';select.append(empty);options.forEach(v=>{const opt=el('option','',v);opt.value=v;select.append(opt)});label.append(select);area.append(label);fields.push(select)});area.append(makeButton('Перевірити пари',()=>{if(!valid())return;const score=fields.filter((f,j)=>f.value===game.pairs[j][1]).length;result.textContent=score+'/'+fields.length+' пар збігаються. '+(score===fields.length?game.why:'Переглянь відповідники та спробуй ще раз.')}),makeButton('Показати відповідники',()=>{if(valid())result.textContent=game.pairs.map(x=>x.join(' — ')).join('; ')+'. '+game.why}),result)}
 if(game.kind==='error'){const fields=[];game.items.forEach(t=>{const label=el('label','original-foundation-check'),cb=el('input');cb.type='checkbox';label.append(cb,el('span','',t));area.append(label);fields.push(cb)});area.append(makeButton('Перевірити знахідки',()=>{if(!valid())return;const selected=fields.map((f,j)=>f.checked?j:-1).filter(j=>j>=0),ok=selected.length===game.correct.length&&game.correct.every(j=>selected.includes(j));result.textContent=ok?'Знайдено обидві підміни. '+game.why:'Ще не всі. Перевір, які твердження виходять за межі доказів.'}),makeButton('Показати пояснення',()=>{if(valid())result.textContent=game.correct.map(j=>game.items[j]).join('; ')+'. '+game.why}),result)}
 if(game.kind==='order'){let picked=[];const available=[3,0,5,2,1,4],list=el('div','yoga-story-grid'),chosen=el('p','');area.append(chosen,list);function drawOrder(){list.replaceChildren();chosen.textContent=picked.length?picked.map(j=>game.labels[j]).join(' → '):'Поки нічого не обрано';available.forEach(j=>{const b=makeButton(game.labels[j],()=>{if(!valid()||picked.includes(j))return;picked.push(j);result.textContent='';drawOrder()});b.disabled=picked.includes(j);list.append(b)})}area.append(makeButton('Скасувати останній вибір',()=>{if(valid()){picked.pop();result.textContent='';drawOrder()}}),makeButton('Почати заново',()=>{if(valid()){picked=[];result.textContent='';drawOrder()}}),makeButton('Перевірити послідовність',()=>{if(!valid())return;result.textContent=picked.length!==game.items.length?'Спочатку обери всі шість експонатів.':picked.every((j,k)=>j===k)?'Правильно! '+game.items.join(' → ')+'. '+game.why:'Послідовність потребує уточнення. Спробуй ще раз.'}),makeButton('Відкрити хронологію',()=>{if(valid())result.textContent=game.items.join(' → ')+'. '+game.why}),result);drawOrder()}}
 if(d.attentionPractice){const card=el('details','original-answer yoga-game-card'),area=el('div','yoga-story-scene'),out=el('p','');card.append(el('summary','','Добровільна практика · увага під час читання'),el('p','','Без таймера, рухів або зміни дихання. Можна залишити очі відкритими, зупинитися чи пропустити. Якщо є дискомфорт, не продовжуй.'),area);holder.append(card);let step=0;const messages=['Обери нейтральне слово «книга» або будь-який видимий предмет. Не потрібно вдивлятися або змінювати позу.','За бажанням поміть, куди природно переходить увага. Якщо відволіклась, можна просто повернутися до тексту.','Порівняй спрямування уваги й неперервність у текстовій моделі. Цей досвід не встановлює дх’яну чи самадхі.'];out.setAttribute('role','status');out.textContent='Практика необов’язкова.';const start=makeButton('Почати',()=>{if(!valid())return;step=0;out.textContent=messages[step];next.disabled=false}),next=makeButton('Далі',()=>{if(!valid())return;if(step<2){step++;out.textContent=messages[step]}if(step===2)next.disabled=true}),stop=makeButton('Завершити або пропустити',()=>{if(valid()){next.disabled=true;out.textContent='Практику завершено або пропущено. Обидва варіанти рівноцінні.'}});next.disabled=true;area.append(out,start,next,stop)}
 }
 function reveal(label,text){const e=el('details','original-answer');e.append(el('summary','',label),el('p','',text));content.append(e)}
 function saveMark(replaceAll=false){if(!key||!progress||!active())return;const history=key.startsWith('yoga/history/'),before=history?progress.foundationStatus?.().earned:false;const ok=progress.put(key,d.version,selected,[...completed],replaceAll?undefined:marksBase);if(ok){const fresh=progress.get(key,d.version).done,changed=fresh.length!==completed.size||fresh.some(i=>!completed.has(i));marksBase=fresh.slice();if(changed){completed.clear();fresh.forEach(i=>completed.add(i));draw()}}status.textContent=ok?'Позначки збережено на цьому пристрої.':'Позначки лише у відкритому занятті; локальне сховище недоступне.';cloudUpdate();updateFoundation();if(ok&&history&&!before&&progress.foundationStatus?.().earned&&!(foundation&&[6,7].includes(selected)))status.textContent+=' ✧ Нова відзнака! Хранитель мудрості. Переглянь колекцію в прогресі курсу.'}function format(){content.style.fontSize=prefs.size+'px';content.style.lineHeight=String(prefs.spacing);sizeText.textContent=prefs.size+' px';spacingText.textContent=String(prefs.spacing)}function draw(){if(!active())return;updateFoundation=()=>{};window.PhoenixYogaMusic?.stop();content.replaceChildren();visited.add(selected);meter.textContent='Опрацьовано блоків: '+completed.size+'/8 · переглянуто за сеанс: '+visited.size+'/8';fill.style.width=(completed.size/8*100)+'%';buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===selected));b.textContent=String(i+1)+'. '+names[i]+(completed.has(i)?' ✓':'')});prev.disabled=selected===0;next.disabled=selected===7;advance.hidden=!d.storyMode||selected===7;if(d.storyMode)advance.textContent=completed.has(selected)?'Наступний блок →':'Позначити й перейти далі →';toggle.textContent=completed.has(selected)?'Зняти позначку опрацювання':'Позначити блок опрацьованим';toggle.setAttribute('aria-pressed',String(completed.has(selected)));head(names[selected]);format();
 if(d.safetyNotice&&(d.safetyStages||[0,1,3,4]).includes(selected)){const safety=el('div','original-safety-note');safety.append(el('b','','Важливо: безпека'),el('p','',[1,4].includes(selected)&&d.safetyShort?d.safetyShort:d.safetyNotice));content.append(safety)}if(selected===0){p(d.intro);if(['#originals/atlas/yoga','#originals/atlas/military-basics'].includes(d.atlasLink)){const a=el('a','original-nav-link',d.atlasLink.endsWith('/yoga')?'Відкрити окремий атлас асан →':'Відкрити енциклопедію понять →');a.href=d.atlasLink;content.append(a)}head('Цілі заняття');list(d.goals);p(d.route||'Проходь блоки у власному темпі.');if(d.routes?.length){head('Обери навчальний маршрут');const options=el('div','original-route-options');d.routes.forEach((r,i)=>{const b=el('button','',r.title+' · '+r.time);b.type='button';b.setAttribute('aria-pressed',String(route===i));b.onclick=()=>{if(!active())return;route=i;if(key&&progress?.saveRoute&&!progress.saveRoute(key,d.version,i))status.textContent='Маршрут збережено лише для відкритого заняття.';draw()};options.append(b)});content.append(options);p(d.routes[route].description)}}
 if(selected===1){if(d.storyMode&&d.storyCards?.length===d.theory.length)renderStory();else{d.theory.forEach(([t,v],i)=>{head(t);const paras=v.split('\n\n');if(d.routes?.length&&route===0&&paras.length>1){p(paras[0]);const more=el('details','original-answer');more.append(el('summary','','Поглиблене пояснення'));paras.slice(1).forEach(x=>more.append(el('p','',x)));content.append(more)}else paras.forEach(p);for(const f of d.figures||[])if(f.section===i)content.append(renderFigure(f));if(d.sectionSources?.[i]?.length){const refs=el('div','original-section-refs');refs.append(el('small','muted','Джерела цього розділу'));d.sectionSources[i].forEach(([label,url])=>{const a=el('a','mini',label);a.href=url;if(/^https:\/\//.test(url)){a.target='_blank';a.rel='noopener noreferrer'}refs.append(a)});content.append(refs)}});if(d.cases?.length){let holder=content;if(d.compactRoute){holder=el('details','original-answer');holder.open=route!==0;holder.append(el('summary','',(d.casesTitle||'Додаткове читання')+' ('+d.cases.length+')'));content.append(holder)}else head(d.casesTitle||'Наукові відкриття: додаткове читання');d.cases.forEach(([n,txt,url])=>{const card=el('details','original-answer'),link=el('a','','Переглянути першоджерело ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';card.append(el('summary','',n),el('p','',txt),link);holder.append(card)})}}}
 if(selected===2)activity(content,d,'atlas',{route});if(selected===3){if(d.routes?.length&&route===0)p(d.labHint||'Основний маршрут: лабораторії 1 та 2. Лабораторії 3 і 4 — за бажанням.');activity(content,d,'lab',{route});if(d.storyMode)storyGames()}
 if(selected===4){if(d.compactRoute){const extra=el('details','original-answer');extra.open=route!==0;extra.append(el('summary','','Додаткові завдання ('+Math.max(0,d.practice.length-3)+')'));d.practice.forEach(([n,q,a],i)=>{const holder=i<3?content:extra,answer=el('details','original-answer');answer.append(el('summary','','Перевірити розв’язання'),el('p','',a));holder.append(el('h4','',n),el('p','',q),answer)});content.append(extra)}else d.practice.forEach(([n,q,a],i)=>{head(n+(d.routes?.length&&route===0&&i>=3?' · додатково':''));p(q);reveal('Перевірити розв’язання',a)});if(d.projectNote)p(d.projectNote)}
 if(selected===5){list(d.summary);head('Словник термінів');const dl=el('dl','lesson-glossary');if(d.glossarySearch){const label=el('label','original-draft-label','Пошук у двомовному словнику'),q=el('input'),count=el('p','mini muted');q.type='search';q.value='';q.placeholder='Термін, англійська назва або абревіатура';label.append(q);count.setAttribute('role','status');const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('uk').trim();function filter(){const rows=d.glossary.filter(([k,v])=>norm(k+' '+v).includes(norm(q.value)));dl.replaceChildren();rows.forEach(([k,v])=>dl.append(el('dt','',k),el('dd','',v)));count.textContent='Знайдено: '+rows.length+' із '+d.glossary.length}q.oninput=filter;content.append(label,count,dl);filter()}else{d.glossary.forEach(([k,v])=>dl.append(el('dt','',k),el('dd','',v)));content.append(dl)}}
 if(selected===6){p('Обери рівень. Це тренування, не офіційний іспит.');if(d.routes?.length&&route===0)p('Для основного маршруту достатньо базового рівня; решта — додатково.');const tabs=el('div','original-stage-nav');tiers.forEach((t,i)=>{const b=el('button','',t.title+' · '+t.quiz.length);b.type='button';b.setAttribute('aria-pressed',String(i===tier));b.onclick=()=>{tier=i;draw()};tabs.append(b)});content.append(tabs);const attemptTier=tier,quiz=quizOrders[attemptTier],states=answers[attemptTier],result=el('p','original-lab-result'),isFoundationTest=foundation&&tiers[attemptTier].title==='Підсумок модуля'&&quiz.length===6,saveResult=el('p','mini muted'),retryResult=el('button','','Повторити збереження результату');result.setAttribute('role','status');saveResult.setAttribute('role','status');retryResult.type='button';retryResult.hidden=true;function report(){const score=[...states].filter(([i,j])=>quiz[i][2]===j).length;result.textContent='Відповіді: '+states.size+'/'+quiz.length+' · правильні: '+score;if(!isFoundationTest)return;if(states.size!==quiz.length){saveResult.textContent='Для відзнаки заверши всі шість запитань; потрібно щонайменше 5 правильних.';retryResult.hidden=true;return}if(!savedAttempts.has(attemptTier)&&active()&&body.isConnected&&result.isConnected&&progress?.recordFoundationQuiz?.(score,quiz.length))savedAttempts.add(attemptTier);const saved=savedAttempts.has(attemptTier);saveResult.textContent=saved?'Результат '+score+'/6 збережено на цьому пристрої. Найкраща спроба враховується для відзнаки.':'Результат '+score+'/6 не збережено. Повтори збереження без нового тесту.';retryResult.hidden=saved;updateFoundation()}retryResult.onclick=()=>{if(active()&&retryResult.isConnected)report()};
 const single=d.storyMode===true,quizHolder=el('div','yoga-quiz-page'),quizNav=el('div','original-stage-nav'),quizPrev=el('button','','← Попереднє запитання'),quizNext=el('button','','Наступне запитання →');quizPrev.type=quizNext.type='button';if(single)content.append(quizHolder,quizNav);function renderQuestions(){const target=single?quizHolder:content;if(single){target.replaceChildren(el('p','eyebrow','Запитання '+(quizPage[attemptTier]+1)+' із '+quiz.length));quizPrev.disabled=quizPage[attemptTier]===0;quizNext.disabled=quizPage[attemptTier]===quiz.length-1;}quiz.forEach(([q,options,correct,why],i)=>{if(single&&i!==quizPage[attemptTier])return;const block=el('div','original-question'),feedback=el('p','mini'),btns=[];block.append(el('b','',String(i+1)+'. '+q));options.forEach((v,j)=>{const b=el('button','',v);b.type='button';btns.push(b);b.onclick=()=>{if(!active()||!block.isConnected||states.has(i))return;states.set(i,j);refresh();report()};block.append(b)});function refresh(){const answer=states.get(i);btns.forEach((b,j)=>{b.disabled=answer!==undefined;b.className=answer===undefined?'':j===correct?'original-correct':j===answer?'original-wrong':''});feedback.textContent=answer===undefined?'':(answer===correct?'Правильно. ':'Не зовсім. ')+why}refresh();block.append(feedback);target.append(block)});}if(single){quizPrev.onclick=()=>{if(active()&&quizHolder.isConnected){quizPage[attemptTier]=Math.max(0,quizPage[attemptTier]-1);renderQuestions()}};quizNext.onclick=()=>{if(active()&&quizHolder.isConnected){quizPage[attemptTier]=Math.min(quiz.length-1,quizPage[attemptTier]+1);renderQuestions()}};quizNav.append(quizPrev,quizNext)}renderQuestions();content.append(result);if(isFoundationTest)content.append(saveResult,retryResult);report();const reset=el('button','','Пройти ще раз');reset.type='button';reset.onclick=()=>{if(!active())return;states.clear();quizPage[attemptTier]=0;savedAttempts.delete(attemptTier);if(d.shuffleQuiz)quizOrders[attemptTier]=shuffleOptions(tiers[attemptTier].quiz);draw()};content.append(reset);if(d.finalCase){const panel=el('details','original-answer');panel.open=route!==0;panel.append(el('summary','',d.finalCase.title),el('p','',d.finalCase.document));d.finalCase.tasks.forEach(([n,q,a])=>{const answer=el('details','original-answer');answer.append(el('summary','','Орієнтир для самоперевірки'),el('p','',a));panel.append(el('h4','',n),el('p','',q),answer)});panel.append(el('p','mini muted','Висновки можна записати у локальному аналітичному зошиті. Це самооцінка, не іспит.'));if(foundation){const criteria=['Підготовано вступ: різноманітність йоги та межі безпеки (1.1).','Пояснено два поняття Патанджалі, сутри та сучасну аналогію (1.2).','Оформлено щонайменше чотири історичні експонати з джерелами (1.3).','Написано власний висновок: два механізми змін та один приклад спадкоємності.'];let base=progress?.foundationStatus?.().project||0;const fields=[],out=el('p','mini muted','Познач критерії лише після виконання власного проєкту.');out.setAttribute('role','status');panel.append(el('h4','','Самооцінка проєкту · умова відзнаки'));criteria.forEach((t,j)=>{const label=el('label','original-foundation-check'),input=el('input');input.type='checkbox';input.checked=!!(base&(1<<j));fields.push(input);label.append(input,el('span','',t));panel.append(label)});const save=el('button','','Зберегти самооцінку');save.type='button';save.onclick=()=>{if(!active()||!panel.isConnected)return;const mask=fields.reduce((n,x,j)=>x.checked?n|(1<<j):n,0);if(progress?.saveFoundationProject?.(mask,base)){base=progress.foundationStatus().project;fields.forEach((x,j)=>x.checked=!!(base&(1<<j)));out.textContent='Самооцінку збережено на цьому пристрої.'}else out.textContent='Не вдалося зберегти самооцінку. Повтори спробу.';updateFoundation()};panel.append(save,out)}content.append(panel)}if(d.openTasks?.length){const holder=d.compactRoute?el('details','original-answer'):content;if(d.compactRoute){holder.open=route!==0;holder.append(el('summary','','Відкриті завдання ('+d.openTasks.length+')'));content.append(holder)}else head('Відкриті завдання');d.openTasks.forEach(([n,t,k],i)=>{holder.append(el('h4','',n),el('p','',t));const label=el('label','original-draft-label','Твоя чернетка'),field=el('textarea','original-draft');field.rows=4;field.maxLength=4000;field.value=drafts.get(i)||'';field.oninput=()=>drafts.set(i,field.value);label.append(field);holder.append(label);const clear=el('button','','Очистити чернетку');clear.type='button';clear.onclick=()=>{drafts.delete(i);field.value=''};holder.append(clear);const answer=el('details','original-answer');answer.append(el('summary','','Критерії самоперевірки'),el('p','',k));holder.append(answer)})}if(foundation)updateFoundation=foundationAward(content)}
 if(selected===7){if(d.closing){head(d.closing.title);if(d.closingNote)p(d.closingNote);list(d.closing.points);p('Твої позначки: '+completed.size+'/8 блоків. Це самооцінка, не іспит.');if(foundation)updateFoundation=foundationAward(content);p('Далі: '+d.closing.nextTitle);const parts=key?.split('/')||[],course=get(parts[0]),mod=course?.modules.find(x=>x.key===parts[1]),i=mod?.lessons.findIndex(x=>x.key===parts[2])??-1,n=i>=0?mod.lessons[i+1]:null,nextData=n?lessonAt(parts[0],parts[1],n.key):null;const a=el('a','original-primary-link',nextData?'Перейти до наступного заняття →':d.closing.moduleHref==='#originals/module/yoga/styles'?'До модуля 2 · Основні напрями йоги →':(key==='cosmos/birth/evidence'||key==='military-basics/classification/history')?'До підсумкової роботи модуля →':'До програми модуля · наступне заняття у планах');a.href=nextData?'#original-'+[parts[0],parts[1],n.key].join('/'):d.closing.moduleHref;content.append(a)}p('Авторський українськомовний матеріал. Джерела для перевірки понять та оцінок.');d.sources.forEach(([title,url,desc])=>{const item=el('div','faculty-course'),inner=el('div'),a=el('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';inner.append(a,el('small','muted',desc));item.append(inner);content.append(item)})}}
 function notebookPanel(){const panel=el('details','original-passport original-notebook'),label=el('label','original-draft-label','Власні висновки, відкриті відповіді та запитання'),field=el('textarea','original-draft'),out=el('p','mini muted','Збереження лише на цьому пристрої. Не записуй конфіденційні дані.'),save=el('button','','Зберегти зошит'),clear=el('button','','Очистити зошит');field.rows=7;field.maxLength=12000;field.value=notebook;if(d.notebookPlaceholder)field.placeholder=d.notebookPlaceholder;save.type=clear.type='button';out.setAttribute('role','status');field.oninput=()=>{notebook=field.value;out.textContent='Є незбережені зміни.'};save.onclick=()=>{if(!active()||!key||!progress?.saveNote)return;if(progress.saveNote(key,field.value,notebookBase)){notebookBase=field.value;out.textContent='Зошит збережено на цьому пристрої.'}else out.textContent=progress.issue?.()==='conflict'?'Зошит змінено в іншій вкладці. Скопіюй свій текст, онови заняття та об’єднай записи вручну.':'Збереження не підтверджено; скопіюй текст перед виходом.'};clear.onclick=()=>{if(!active()||!key||!progress?.saveNote||!window.confirm('Очистити зошит цього заняття на цьому пристрої?'))return;if(progress.saveNote(key,'',notebookBase)){field.value=notebook=notebookBase='';out.textContent='Зошит очищено.'}else out.textContent=progress.issue?.()==='conflict'?'Зошит змінено в іншій вкладці. Скопіюй текст і онови заняття.':'Не вдалося підтвердити очищення; текст залишено.'};label.append(field);panel.append(el('summary','',d.notebookTitle||'Мій дослідницький зошит'),el('p','mini muted',d.notebookPrompt||'Зберігай власні висновки. Письмові відповіді тестів можна перенести сюди вручну. Хмарна синхронізація зошита не передбачена.'),label,save,clear,out);return panel}
 function cloudPanel(){const api=window.PhoenixOriginalCloud,panel=el('div','original-passport original-cloud'),out=el('p','mini muted','Натисни «Перевірити хмару», щоб порівняти копії.'),refresh=el('button','','Перевірити хмару'),load=el('button','','Відновити хмарну копію'),upload=el('button','','Зберегти локальну копію в хмарі');out.setAttribute('role','status');refresh.type=load.type=upload.type='button';let known=false,record=null,busy=false,conflict=false;const g=api.epoch(),live=()=>active()&&api.epoch()===g&&body.isConnected!==false;function buttons(){refresh.disabled=busy;load.disabled=busy||!known||!record;upload.disabled=busy||!known||conflict}function describe(){const equal=record&&record.stage===selected&&record.marks===api.mask([...completed]);out.textContent=(record?'Хмарна копія: '+api.decode(record.marks).length+'/8 · блок '+(record.stage+1)+' · версія запису '+record.revision:'Хмарної копії цього заняття ще немає.')+' Локальна копія: '+completed.size+'/8. '+(conflict?'Інший пристрій змінив запис. Перевір хмару ще раз.':equal?'Локальна і хмарна копії збігаються.':'Копії відрізняються. Обери, яку зберегти.');buttons()}refresh.onclick=async()=>{if(!live()||busy)return;busy=true;known=false;conflict=false;buttons();out.textContent='Перевіряємо хмарну копію…';try{const rows=await api.list();if(!live())return;record=rows.find(r=>r.lesson_key===key&&r.version===d.version)||null;known=true;const current=window.PhoenixOriginals.list().flatMap(c=>c.modules.flatMap(m=>m.lessons.map(l=>({key:[c.key,m.key,l.key].join('/'),version:window.PhoenixOriginals.getLesson(c.key,m.key,l.key)?.version})))).filter(l=>l.version);const matching=rows.filter(r=>current.some(l=>l.key===r.lesson_key&&l.version===r.version));const complete=matching.filter(r=>r.marks===255).length;stats.textContent='У хмарі позначено всі 8 блоків: '+complete+'/'+current.length+' доступних занять. Це самооцінка, не сертифікат.';describe()}catch{if(live())out.textContent='Не вдалося перевірити хмару. Локальні позначки не змінено.'}finally{busy=false;if(live())buttons()}};load.onclick=()=>{if(!live()||busy||!record||!known)return;if(!window.confirm('Замінити локальні позначки й останній блок цього заняття хмарною копією?'))return;completed.clear();api.decode(record.marks).forEach(i=>completed.add(i));selected=record.stage;draw();saveMark(true);describe()};upload.onclick=async()=>{if(!live()||busy||!known||conflict)return;if(!window.confirm('Зберегти поточні локальні позначки в акаунті? Якщо хмара змінилася після перевірки, запис буде відхилено.'))return;busy=true;buttons();const s=selected,marks=[...completed];out.textContent='Зберігаємо в хмарі…';try{const result=await api.save(key,d.version,s,marks,record?.revision||0);if(!live())return;record=result.record;conflict=result.status==='conflict';describe();if(!conflict){out.textContent='Хмарну копію підтверджено сервером. '+out.textContent;stats.textContent='Перевір хмару, щоб оновити загальну статистику.'}}catch{if(live()){known=false;out.textContent='Збереження не підтверджено. Локальна копія залишилась; перевір хмару повторно.'}}finally{busy=false;if(live())buttons()}};const stats=el('p','mini muted','Загальна хмарна статистика після перевірки.');panel.append(el('h3','','Мій хмарний прогрес'),el('p','mini muted','Синхронізація вручну. Локальні й хмарні позначки можуть відрізнятися; відповіді, чернетки та шрифт не передаються.'),out,stats,refresh,load,upload);cloudUpdate=()=>{if(known&&!busy)describe()};buttons();return panel}
 function go(i){if(!active())return;selected=Math.max(0,Math.min(7,i));draw();saveMark();content.scrollIntoView?.({block:'start'})}
 names.forEach((n,i)=>{const b=el('button','',String(i+1)+'. '+n);b.type='button';b.onclick=()=>go(i);buttons.push(b);nav.append(b)});const prev=el('button','','← Попередній блок'),next=el('button','','Наступний блок →');prev.type=next.type='button';prev.onclick=()=>go(selected-1);next.onclick=()=>go(selected+1);const toggle=el('button','original-mark-button'),advance=el('button','original-primary-link','Позначити й перейти далі →');advance.type='button';advance.onclick=()=>{if(!active()||selected>=7)return;completed.add(selected);saveMark();go(selected+1)};toggle.type='button';toggle.onclick=()=>{if(!active())return;if(completed.has(selected))completed.delete(selected);else completed.add(selected);draw();saveMark()};const track=el('div','meter'),fill=el('span');track.append(fill);const sizeText=el('span'),spacingText=el('span'),tools=el('div','original-reader-tools'),make=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b};function change(field,delta,options){if(!active())return;prefs[field]=options[Math.max(0,Math.min(options.length-1,options.indexOf(prefs[field])+delta))];format();if(progress&&!progress.settings({[field]:prefs[field]}))status.textContent='Налаштування лише для відкритого заняття.'}const focus=make('Режим зосередженого читання',()=>{focused=!focused;body.classList.toggle('original-reading-focus',focused);focus.textContent=focused?'Повернути звичайний вигляд':'Режим зосередженого читання';focus.setAttribute('aria-pressed',String(focused));if(focused)content.scrollIntoView?.({block:'start'})});focus.setAttribute('aria-pressed','false');tools.append(make('A−',()=>change('size',-1,[16,18,20,22,24])),sizeText,make('A+',()=>change('size',1,[16,18,20,22,24])),make('Інтервал −',()=>change('spacing',-1,[1.4,1.65,1.9])),spacingText,make('Інтервал +',()=>change('spacing',1,[1.4,1.65,1.9])));controls.append(el('summary','','Налаштування читання'),tools,focus);footer.append(prev,next);if(d.storyMode){next.hidden=true;const menu=el('details','original-answer yoga-stage-menu');menu.append(el('summary','','Усі 8 блоків заняття'),nav);body.append(controls,meter,track,menu,content,advance,toggle,footer,status)}else body.append(controls,nav,meter,track,content,toggle,footer,status);if(key&&progress?.active())body.append(notebookPanel());if(key&&window.PhoenixOriginalCloud?.ready())body.append(cloudPanel());root.replaceChildren(body);draw();return true;
}

function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function render(root,key){const c=get(key);if(!c)return false;const s=stats(c),passport=el('div','original-passport');passport.append(el('h3','','Паспорт курсу'),el('p','mini muted',c.level+' · '+s.modules+' модулів · '+s.lessons+' занять · '+c.minutes.join('–')+' хв/заняття (початковий план; фактичний час у картці заняття)'),el('p','mini muted',c.audience+'. '+c.prerequisites+'.'),el('h4','','Після курсу ти зможеш:'));const goals=el('ul');c.goals.forEach(g=>goals.append(el('li','',g)));passport.append(goals,el('p','mini muted','Програма в розробці. Опубліковано занять: '+s.published+'/'+s.lessons+'. Час і обсяг практики можуть змінитися.'));const content=el('div','original-modules');content.append(el('h3','','Навчальна програма'));c.modules.forEach((m,i)=>{const d=el('details','original-module faculty-course');d.dataset.originalModule=m.key;const summary=el('summary'),number=el('span','faculty-number',String(i+1).padStart(2,'0')),heading=el('span','original-module-heading');heading.append(el('b','',m.title),el('small','muted',m.lessons.length+' заняття · доступно '+m.lessons.filter(l=>lessonAt(c.key,m.key,l.key)).length));summary.append(number,heading);d.append(summary,el('p','mini muted',m.goal));const ol=el('ol','original-lesson-list');m.lessons.forEach(l=>{const li=el('li');li.dataset.originalLesson=l.key;const data=lessonAt(c.key,m.key,l.key);if(data){const link=el('a','original-lesson-link',l.title+' →');link.href='#original-'+path(c.key,m.key,l.key);li.append(link,el('small','muted','Доступне заняття · '+data.minutes.join('–')+' хв'))}else li.append(el('b','',l.title),el('small','muted','Матеріал готується'));ol.append(li)});d.append(ol,el('p','mini','Практика: '+m.practice),el('p','mini muted','Самоперевірка доступна всередині опублікованих занять. Модульна робота ще не оцінюється.'));content.append(d)});const project=el('div','original-passport');project.append(el('h3','','Підсумкова робота'),el('p','',c.project),el('h4','','Критерії оцінювання (проєкт)'));const rubric=el('ul');c.rubric.forEach(x=>rubric.append(el('li','',x)));project.append(rubric,el('p','mini muted','Оцінювання ще не запущено.'));root.replaceChildren(passport,content,project);return true}
function mount(root){for(const card of root.querySelectorAll('[data-original-course]')){const key=card.dataset.originalCourse;if(!registry.has(key))continue;const target=card.querySelector('.faculty-courses');if(target)render(target,key)}}
window.PhoenixOriginals={foundationAward,yogaAwardCollection,foundationCloudPanel,register,get,list,stats,render,mount,registerLesson,getLesson,renderLesson,registerActivity,totalPublished};
register({
  "key": "cosmos",
  "direction": "natural-sciences",
  "version": "plan-1",
  "title": "Космос і Всесвіт: від атома до галактик",
  "status": "planned",
  "level": "Вступний",
  "audience": "Дорослі та старші підлітки, які цікавляться астрономією",
  "prerequisites": "Спеціальна підготовка не потрібна",
  "minutes": [
    45,
    60
  ],
  "goals": [
    "Орієнтуватися у масштабах, об’єктах і процесах Всесвіту.",
    "Пояснювати ключові астрономічні концепції власними словами.",
    "Розрізняти спостереження, моделі та невизначеність.",
    "Критично читати науково-популярні матеріали й посилатися на джерела."
  ],
  "modules": [
    {
      "key": "birth",
      "title": "Народження Всесвіту",
      "goal": "Розрізняти спостереження, моделі й відкриті питання космології.",
      "lessons": [
        {
          "key": "scale",
          "title": "Масштаби Всесвіту та світловий рік",
          "status": "planned"
        },
        {
          "key": "big-bang",
          "title": "Великий вибух: що пояснює модель",
          "status": "planned"
        },
        {
          "key": "evidence",
          "title": "Розширення, реліктове випромінювання та первинні елементи",
          "status": "planned"
        }
      ],
      "practice": "Побудувати часову шкалу раннього Всесвіту з позначенням джерел та невизначеностей.",
      "status": "planned"
    },
    {
      "key": "spacetime",
      "title": "Простір, час і гравітація",
      "goal": "Пояснювати відмінність класичного і релятивістського опису гравітації.",
      "lessons": [
        {
          "key": "motion",
          "title": "Рух, відносність і системи відліку",
          "status": "planned"
        },
        {
          "key": "gravity",
          "title": "Гравітація Ньютона та орбітальний рух",
          "status": "planned"
        },
        {
          "key": "relativity",
          "title": "Простір-час і загальна теорія відносності",
          "status": "planned"
        }
      ],
      "practice": "Порівняти дві моделі гравітації та межі їх застосовності.",
      "status": "planned"
    },
    {
      "key": "solar-system",
      "title": "Сонячна система",
      "goal": "Порівнювати типи тіл Сонячної системи і способи їх дослідження.",
      "lessons": [
        {
          "key": "sun",
          "title": "Сонце та його роль",
          "status": "planned"
        },
        {
          "key": "planets",
          "title": "Планети, карликові планети й супутники",
          "status": "planned"
        },
        {
          "key": "small-bodies",
          "title": "Астероїди, комети та походження Сонячної системи",
          "status": "planned"
        }
      ],
      "practice": "Створити масштабну схему Сонячної системи з поясненням обмежень масштабу.",
      "status": "planned"
    },
    {
      "key": "stars",
      "title": "Зорі та їхній життєвий цикл",
      "goal": "Пов’язувати властивості зорі з її еволюцією.",
      "lessons": [
        {
          "key": "light",
          "title": "Світло, спектри та властивості зір",
          "status": "planned"
        },
        {
          "key": "stellar-birth",
          "title": "Народження зір і головна послідовність",
          "status": "planned"
        },
        {
          "key": "stellar-end",
          "title": "Зоряні залишки та походження елементів",
          "status": "planned"
        }
      ],
      "practice": "Побудувати порівняльну схему життєвих шляхів зір.",
      "status": "planned"
    },
    {
      "key": "black-holes",
      "title": "Чорні діри",
      "goal": "Відрізняти спостережувані ознаки чорних дір від популярних міфів.",
      "lessons": [
        {
          "key": "horizon",
          "title": "Горизонт подій і поняття чорної діри",
          "status": "planned"
        },
        {
          "key": "types",
          "title": "Зоряні й надмасивні чорні діри",
          "status": "planned"
        },
        {
          "key": "observations",
          "title": "Як астрономи досліджують чорні діри",
          "status": "planned"
        }
      ],
      "practice": "Розібрати одне опубліковане спостереження та його межі.",
      "status": "planned"
    },
    {
      "key": "galaxies",
      "title": "Галактики",
      "goal": "Пояснювати будову галактик і рівні космічної організації.",
      "lessons": [
        {
          "key": "milky-way",
          "title": "Чумацький Шлях і наше місце в ньому",
          "status": "planned"
        },
        {
          "key": "galaxy-types",
          "title": "Типи галактик та їхня еволюція",
          "status": "planned"
        },
        {
          "key": "cosmic-web",
          "title": "Скупчення галактик і космічна павутина",
          "status": "planned"
        }
      ],
      "practice": "Створити порівняльний атлас галактик.",
      "status": "planned"
    },
    {
      "key": "dark-sector",
      "title": "Темна матерія та темна енергія",
      "goal": "Розрізняти незалежні спостереження, гіпотези та невідомі механізми.",
      "lessons": [
        {
          "key": "dark-matter",
          "title": "Темна матерія: спостережувані ознаки",
          "status": "planned"
        },
        {
          "key": "dark-energy",
          "title": "Темна енергія й прискорення розширення",
          "status": "planned"
        },
        {
          "key": "models",
          "title": "Космологічні моделі та невирішені питання",
          "status": "planned"
        }
      ],
      "practice": "Зіставити докази, пояснення та обмеження моделей у таблиці.",
      "status": "planned"
    },
    {
      "key": "exoplanets",
      "title": "Екзопланети й позаземне життя",
      "goal": "Оцінювати, які висновки про екзопланети і життя дозволяють дані.",
      "lessons": [
        {
          "key": "detection",
          "title": "Як відкривають екзопланети",
          "status": "planned"
        },
        {
          "key": "habitability",
          "title": "Придатність до життя та її обмеження",
          "status": "planned"
        },
        {
          "key": "biosignatures",
          "title": "Астробіологія, біосигнатури та пошук життя",
          "status": "planned"
        }
      ],
      "practice": "Описати одну екзопланету з відокремленням фактів від припущень.",
      "status": "planned"
    },
    {
      "key": "exploration",
      "title": "Освоєння космосу",
      "goal": "Розуміти наукові цілі космічних місій та їхні обмеження.",
      "lessons": [
        {
          "key": "history",
          "title": "Історія космічних досліджень",
          "status": "planned"
        },
        {
          "key": "telescopes",
          "title": "Космічні телескопи та роботизовані місії",
          "status": "planned"
        },
        {
          "key": "humans",
          "title": "Людина в космосі, ризики та етика",
          "status": "planned"
        }
      ],
      "practice": "Підготувати огляд наукової космічної місії.",
      "status": "planned"
    },
    {
      "key": "future",
      "title": "Майбутнє Всесвіту",
      "goal": "Розрізняти сценарії космічної еволюції та рівень їх підтвердження.",
      "lessons": [
        {
          "key": "expansion",
          "title": "Подальше розширення Всесвіту",
          "status": "planned"
        },
        {
          "key": "scenarios",
          "title": "Можливі далекі сценарії",
          "status": "planned"
        },
        {
          "key": "unknowns",
          "title": "Відкриті питання та підсумок курсу",
          "status": "planned"
        }
      ],
      "practice": "Завершити атлас і пояснити, які твердження залежать від моделей.",
      "status": "planned"
    }
  ],
  "project": "Власний ілюстрований атлас космічних явищ з поясненнями та джерелами.",
  "rubric": [
    "Наукова коректність",
    "Ясність пояснень",
    "Якість ілюстрацій та підписів",
    "Перевірні джерела та позначення невизначеності"
  ]
});
})();
