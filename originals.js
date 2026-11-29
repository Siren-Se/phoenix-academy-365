/* PHOENIX author courses: independent plan registry and shared course outline. No account data or assessment. */
(function(){
const registry=new Map(),slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),nonempty=s=>typeof s==='string'&&s.trim().length>0,strings=a=>Array.isArray(a)&&a.length>0&&a.every(nonempty);
function register(c){if(!c||!slug(c.key)||registry.has(c.key)||!slug(c.direction)||!nonempty(c.version)||c.status!=='planned'||![c.title,c.level,c.audience,c.prerequisites,c.project].every(nonempty)||!strings(c.goals)||!strings(c.rubric)||!Array.isArray(c.minutes)||c.minutes.length!==2||!c.minutes.every(n=>Number.isInteger(n)&&n>0)||c.minutes[0]>c.minutes[1]||!Array.isArray(c.modules)||!c.modules.length)throw Error('Invalid author course');const seen=new Set();for(const m of c.modules){if(!slug(m.key)||seen.has(m.key)||m.status!=='planned'||![m.title,m.goal,m.practice].every(nonempty)||!Array.isArray(m.lessons)||!m.lessons.length)throw Error('Invalid author module');seen.add(m.key);const lessons=new Set();for(const l of m.lessons){if(!slug(l.key)||lessons.has(l.key)||!nonempty(l.title)||l.status!=='planned')throw Error('Invalid author lesson');lessons.add(l.key)}}registry.set(c.key,JSON.parse(JSON.stringify(c)))}
const get=k=>registry.has(k)?JSON.parse(JSON.stringify(registry.get(k))):null,list=()=>[...registry.keys()].map(get),stats=c=>({modules:c.modules.length,lessons:c.modules.reduce((n,m)=>n+m.lessons.length,0),published:c.modules.reduce((n,m)=>n+m.lessons.filter(l=>lessonAt(c.key,m.key,l.key)).length,0)});
const materials=new Map(),path=(c,m,l)=>[c,m,l].join('/'),lessonAt=(c,m,l)=>materials.get(path(c,m,l))||null;
function registerLesson(course,module,lesson,d){const c=get(course),m=c?.modules.find(x=>x.key===module),l=m?.lessons.find(x=>x.key===lesson),k=path(course,module,lesson);if(!l||materials.has(k)||!d||d.title!==l.title||!nonempty(d.version)||!nonempty(d.intro)||!strings(d.goals)||!strings(d.summary)||!Array.isArray(d.minutes)||d.minutes.length!==2||!d.minutes.every(x=>Number.isInteger(x)&&x>0)||d.minutes[0]>d.minutes[1])throw Error('Invalid lesson');for(const name of ['theory','glossary'])if(!Array.isArray(d[name])||!d[name].length||!d[name].every(x=>Array.isArray(x)&&x.length===2&&x.every(nonempty)))throw Error('Invalid '+name);if(!Array.isArray(d.atlas)||!d.atlas.length||!d.atlas.every(x=>Array.isArray(x)&&x.length===3&&nonempty(x[0])&&nonempty(x[1])&&Number.isFinite(x[2])&&x[2]>0))throw Error('Invalid atlas');if(!Array.isArray(d.practice)||!d.practice.length||!d.practice.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty)))throw Error('Invalid practice');if(!Array.isArray(d.sources)||!d.sources.length||!d.sources.every(x=>Array.isArray(x)&&x.length===3&&x.every(nonempty)&&/^https:\/\//.test(x[1])))throw Error('Invalid source');if(!Array.isArray(d.quiz)||!d.quiz.length||!d.quiz.every(q=>Array.isArray(q)&&q.length===4&&nonempty(q[0])&&strings(q[1])&&q[1].length>=2&&new Set(q[1]).size===q[1].length&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length&&nonempty(q[3])))throw Error('Invalid quiz');materials.set(k,JSON.parse(JSON.stringify(d)))}
const getLesson=(c,m,l)=>{const d=lessonAt(c,m,l);return d?JSON.parse(JSON.stringify(d)):null},totalPublished=()=>[...materials.keys()].length;
const C=299792.458,LY=C*365.25*86400,AU=149597870.7,fmt=(n,max=2)=>n.toLocaleString('uk-UA',{maximumFractionDigits:max});
function lightTime(km){if(!Number.isFinite(km)||km<0)return null;return km/C}
function timeLabel(t){return t<60?fmt(t)+' с':t<3600?fmt(t/60)+' хв':t<86400?fmt(t/3600)+' год':t<365.25*86400?fmt(t/86400)+' діб':fmt(t/(365.25*86400))+' років'}
function renderLesson(root,d){const body=el('article','original-lesson-body');body.append(el('div','eyebrow','Заняття · '+d.minutes.join('–')+' хв · '+d.version),el('h3','',d.title),el('p','mini muted','Самостійне навчання. Відповіді та бали не зберігаються й не додають XP.'));const stages=el('div','original-stage-nav');const content=el('div','original-stage-content');const names=['Вступ','Теорія','Атлас','Лабораторія','Практика','Конспект','Самоперевірка','Джерела'];let selected=0;const nav=[];const states=new Map();function p(text){content.append(el('p','',text))}function heading(text){content.append(el('h4','',text))}function listItems(arr){const ul=el('ul');arr.forEach(x=>ul.append(el('li','',x)));content.append(ul)}function draw(){content.replaceChildren();nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));heading(names[selected]);if(selected===0){p(d.intro);heading('Цілі заняття');listItems(d.goals);p('Маршрут: 5 хв вступ · 15–20 хв теорія · 10 хв атлас і лабораторія · 10–15 хв практика · 5–10 хв конспект і тест.')}if(selected===1){d.theory.forEach(([h,t])=>{heading(h);p(t)});heading('Розрахунок: 1 світловий рік');p('299 792,458 км/с × 365,25 × 86 400 с ≈ 9,461 × 10¹² км. Спочатку узгоджуємо одиниці, лише потім округлюємо.')}if(selected===2){p('Логарифмічна шкала довжин (не зображення об’єктів у натуральних пропорціях). Кожен однаковий горизонтальний крок — множення відстані на 10.');const min=5,max=20;d.atlas.forEach(([n,desc,km])=>{const row=el('div','original-scale-row');row.append(el('b','',n),el('small','muted',desc+' · '+fmt(km,0)+' км'));const track=el('div','original-scale-track'),bar=el('span');bar.style.width=Math.max(1,Math.min(100,(Math.log10(km)-min)/(max-min)*100))+'%';track.append(bar);row.append(track);content.append(row)});p('Лівий край: 10⁵ км. Правий край: 10²⁰ км. Діаметр Чумацького Шляху показаний для порівняння довжин, не як відстань до об’єкта.')}if(selected===3){p('Модель часу польоту світла: незмінна відстань, вакуум, без космологічного розширення. Обирай одиницю та вводь відстань.');const label=el('label','','Відстань');const input=el('input');input.type='number';input.min='0';input.step='any';input.value='1';label.append(input);const units=el('select');units.setAttribute('aria-label','Одиниця відстані');[['km','км'],['au','а. о.'],['ly','св. р.'],['pc','пк']].forEach(([v,n])=>{const o=el('option','',n);o.value=v;units.append(o)});units.value='au';const out=el('p','original-lab-result');out.setAttribute('role','status');function update(){const value=Number(input.value),factor={km:1,au:AU,ly:LY,pc:LY*3.26156}[units.value],t=lightTime(value*factor);out.textContent=input.value.trim()===''||t===null||!Number.isFinite(t)?'Введи скінченну невід’ємну відстань.':fmt(value*factor,2)+' км · час світла: '+timeLabel(t)+' ('+fmt(t,3)+' с)'}input.oninput=update;units.onchange=update;content.append(label,units,out);update();p('Спробуй 1 а. о., 4,24 св. р. та 1 пк. Чи змінюється час, якщо ту саму відстань записати в інших одиницях?')}if(selected===4){d.practice.forEach(([n,q,a])=>{heading(n);p(q);const answer=el('details','original-answer');answer.append(el('summary','','Перевірити розв’язання'),el('p','',a));content.append(answer)});p('Для майбутнього атласу: створи п’ять власних карток космічних масштабів із одиницями, описом величини та джерелом.')}if(selected===5){listItems(d.summary);heading('Словник термінів');const dl=el('dl','lesson-glossary');d.glossary.forEach(([k,v])=>dl.append(el('dt','',k),el('dd','',v)));content.append(dl)}if(selected===6){p('10 запитань. Вибір відповіді показує пояснення. Це тренування, а не офіційний іспит.');const result=el('p','original-lab-result');function report(){const score=[...states].filter(([i,j])=>d.quiz[i][2]===j).length;result.textContent='Відповіді: '+states.size+'/'+d.quiz.length+' · правильні: '+score}d.quiz.forEach(([q,options,correct,why],i)=>{const block=el('div','original-question');block.append(el('b','',String(i+1)+'. '+q));const btns=[];const feedback=el('p','mini');options.forEach((o,j)=>{const b=el('button','',o);b.type='button';btns.push(b);b.onclick=()=>{if(states.has(i))return;states.set(i,j);refresh();report()};block.append(b)});function refresh(){const answer=states.get(i);btns.forEach((b,j)=>{b.disabled=answer!==undefined;b.className=answer===undefined?'':j===correct?'original-correct':j===answer?'original-wrong':''});feedback.textContent=answer===undefined?'':(answer===correct?'Правильно. ':'Не зовсім. ')+why}refresh();block.append(feedback);content.append(block)});content.append(result);report();const reset=el('button','','Пройти ще раз');reset.type='button';reset.onclick=()=>{states.clear();draw()};content.append(reset)}if(selected===7){p('Авторський українськомовний матеріал. Нижче — джерела для звірки понять і числових оцінок.');d.sources.forEach(([title,url,desc])=>{const item=el('div','faculty-course'),inner=el('div'),a=el('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';inner.append(a,el('small','muted',desc));item.append(inner);content.append(item)});p('Оцінки відстаней округлено; для точних розрахунків звіряй первинні дані та визначення одиниць.')}}names.forEach((n,i)=>{const b=el('button','',String(i+1)+'. '+n);b.type='button';b.onclick=()=>{selected=i;draw()};nav.push(b);stages.append(b)});body.append(stages,content);root.replaceChildren(body);draw();return true}

function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function render(root,key){const c=get(key);if(!c)return false;const s=stats(c),passport=el('div','original-passport');passport.append(el('h3','','Паспорт курсу'),el('p','mini muted',c.level+' · '+s.modules+' модулів · '+s.lessons+' занять · '+c.minutes.join('–')+' хв/заняття (орієнтовно)'),el('p','mini muted',c.audience+'. '+c.prerequisites+'.'),el('h4','','Після курсу ти зможеш:'));const goals=el('ul');c.goals.forEach(g=>goals.append(el('li','',g)));passport.append(goals,el('p','mini muted','Програма в розробці. Опубліковано занять: '+s.published+'/'+s.lessons+'. Час і обсяг практики можуть змінитися.'));const content=el('div','original-modules');content.append(el('h3','','Навчальна програма'));c.modules.forEach((m,i)=>{const d=el('details','original-module faculty-course');d.dataset.originalModule=m.key;const summary=el('summary'),number=el('span','faculty-number',String(i+1).padStart(2,'0')),heading=el('span','original-module-heading');heading.append(el('b','',m.title),el('small','muted',m.lessons.length+' заняття · доступно '+m.lessons.filter(l=>lessonAt(c.key,m.key,l.key)).length));summary.append(number,heading);d.append(summary,el('p','mini muted',m.goal));const ol=el('ol','original-lesson-list');m.lessons.forEach(l=>{const li=el('li');li.dataset.originalLesson=l.key;const data=lessonAt(c.key,m.key,l.key);if(data){const detail=el('details','original-open-lesson'),summary=el('summary'),panel=el('div');summary.append(el('b','',l.title),el('small','muted','Доступне заняття · відкрити'));detail.append(summary,panel);detail.ontoggle=()=>{if(detail.open&&!panel.children.length)renderLesson(panel,data)};li.append(detail)}else li.append(el('b','',l.title),el('small','muted','Матеріал готується'));ol.append(li)});d.append(ol,el('p','mini','Практика: '+m.practice),el('p','mini muted','Самоперевірка доступна всередині опублікованих занять. Модульна робота ще не оцінюється.'));content.append(d)});const project=el('div','original-passport');project.append(el('h3','','Підсумкова робота'),el('p','',c.project),el('h4','','Критерії оцінювання (проєкт)'));const rubric=el('ul');c.rubric.forEach(x=>rubric.append(el('li','',x)));project.append(rubric,el('p','mini muted','Оцінювання ще не запущено.'));root.replaceChildren(passport,content,project);return true}
function mount(root){for(const card of root.querySelectorAll('[data-original-course]')){const key=card.dataset.originalCourse;if(!registry.has(key))continue;const target=card.querySelector('.faculty-courses');if(target)render(target,key)}}
window.PhoenixOriginals={register,get,list,stats,render,mount,registerLesson,getLesson,renderLesson,lightTime,totalPublished};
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
