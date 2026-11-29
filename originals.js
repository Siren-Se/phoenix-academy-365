/* PHOENIX author courses: independent plan registry and shared course outline. No account data or assessment. */
(function(){
const registry=new Map(),slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),nonempty=s=>typeof s==='string'&&s.trim().length>0,strings=a=>Array.isArray(a)&&a.length>0&&a.every(nonempty);
function register(c){if(!c||!slug(c.key)||registry.has(c.key)||!slug(c.direction)||!nonempty(c.version)||c.status!=='planned'||![c.title,c.level,c.audience,c.prerequisites,c.project].every(nonempty)||!strings(c.goals)||!strings(c.rubric)||!Array.isArray(c.minutes)||c.minutes.length!==2||!c.minutes.every(n=>Number.isInteger(n)&&n>0)||c.minutes[0]>c.minutes[1]||!Array.isArray(c.modules)||!c.modules.length)throw Error('Invalid author course');const seen=new Set();for(const m of c.modules){if(!slug(m.key)||seen.has(m.key)||m.status!=='planned'||![m.title,m.goal,m.practice].every(nonempty)||!Array.isArray(m.lessons)||!m.lessons.length)throw Error('Invalid author module');seen.add(m.key);const lessons=new Set();for(const l of m.lessons){if(!slug(l.key)||lessons.has(l.key)||!nonempty(l.title)||l.status!=='planned')throw Error('Invalid author lesson');lessons.add(l.key)}}registry.set(c.key,JSON.parse(JSON.stringify(c)))}
const get=k=>registry.has(k)?JSON.parse(JSON.stringify(registry.get(k))):null,list=()=>[...registry.keys()].map(get),stats=c=>({modules:c.modules.length,lessons:c.modules.reduce((n,m)=>n+m.lessons.length,0),published:0});
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function render(root,key){const c=get(key);if(!c)return false;const s=stats(c),passport=el('div','original-passport');passport.append(el('h3','','Паспорт курсу'),el('p','mini muted',c.level+' · '+s.modules+' модулів · '+s.lessons+' занять · '+c.minutes.join('–')+' хв/заняття (орієнтовно)'),el('p','mini muted',c.audience+'. '+c.prerequisites+'.'),el('h4','','Після курсу ти зможеш:'));const goals=el('ul');c.goals.forEach(g=>goals.append(el('li','',g)));passport.append(goals,el('p','mini muted','Програма в розробці. Опубліковано занять: '+s.published+'/'+s.lessons+'. Час і обсяг практики можуть змінитися.'));const content=el('div','original-modules');content.append(el('h3','','Навчальна програма'));c.modules.forEach((m,i)=>{const d=el('details','original-module faculty-course');d.dataset.originalModule=m.key;const summary=el('summary'),number=el('span','faculty-number',String(i+1).padStart(2,'0')),heading=el('span','original-module-heading');heading.append(el('b','',m.title),el('small','muted',m.lessons.length+' заняття · у планах'));summary.append(number,heading);d.append(summary,el('p','mini muted',m.goal));const ol=el('ol','original-lesson-list');m.lessons.forEach(l=>{const li=el('li');li.dataset.originalLesson=l.key;li.append(el('b','',l.title),el('small','muted','Матеріал готується'));ol.append(li)});d.append(ol,el('p','mini','Практика: '+m.practice),el('p','mini muted','Самоперевірка буде доступна після публікації занять.'));content.append(d)});const project=el('div','original-passport');project.append(el('h3','','Підсумкова робота'),el('p','',c.project),el('h4','','Критерії оцінювання (проєкт)'));const rubric=el('ul');c.rubric.forEach(x=>rubric.append(el('li','',x)));project.append(rubric,el('p','mini muted','Оцінювання ще не запущено.'));root.replaceChildren(passport,content,project);return true}
function mount(root){for(const card of root.querySelectorAll('[data-original-course]')){const key=card.dataset.originalCourse;if(!registry.has(key))continue;const target=card.querySelector('.faculty-courses');if(target)render(target,key)}}
window.PhoenixOriginals={register,get,list,stats,render,mount};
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
