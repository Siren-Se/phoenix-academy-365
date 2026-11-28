/* PHOENIX Academy course registry. Stable course and unit slugs; no 365-day limit. */
(function(){
const catalog=new Map();
function register(c){
 if(!c||!(/^[a-z0-9][a-z0-9-]{0,119}$/).test(c.key)||catalog.has(c.key)||!Array.isArray(c.units)||!c.units.length)throw Error('Invalid course');
 const keys=new Set();for(const u of c.units){if(!(/^[a-z0-9][a-z0-9-]{0,119}$/).test(u.key)||keys.has(u.key)||!u.title||!/^https:\/\//.test(u.url))throw Error('Invalid unit');keys.add(u.key)}
 catalog.set(c.key,c);
}
window.PhoenixCourses={register,get:key=>catalog.get(key),list:()=>Array.from(catalog.values())};
const base='https://oyc.yale.edu/psychology/psyc-110/';
const titles=['Вступ до психології','Основи: мозок','Основи: Фройд','Основи: Скіннер','Розвиток мислення в немовлят','Як ми спілкуємося: мова і мозок','Мова, зір і пам’ять','Зір і пам’ять: продовження','Еволюція, емоції та розум: кохання (Пітер Саловей)','Еволюція та раціональність','Емоції: частина I','Емоції: частина II','Індивідуальні відмінності','Мотивація: сексуальність','Мораль','Людина серед людей: частина I','Людина серед людей: частина II; сон, сновидіння та сміх','Психічні розлади: частина I (Сьюзен Нолен-Гоксема)','Психічні розлади: частина II','Щастя та добре життя'];
const lecture=n=>({key:'lecture-'+n,title:titles[n-1],label:'Лекція '+n,url:base+'lecture-'+n,kind:'lecture'});
const guest=(n,title)=>({key:'guest-lecture-'+n,title,label:'Гостьова лекція '+n,url:base+'guest-lecture-'+n,kind:'guest',availability:'Офіційна сторінка з описом; запис і стенограма відсутні.'});
const exam=(n,title)=>({key:'exam-'+n,title,label:'Матеріали іспиту '+n,url:base+'exam-'+n,kind:'exam',availability:'Завдання на офіційній сторінці; не є іспитом PHOENIX.'});
register({key:'yale-psyc-110',collection:'beyond',title:'Вступ до психології',institution:'Єльський університет · Open Yale Courses',teacher:'Пол Блум та запрошені викладачі',year:'Весна 2007 року',description:'Огляд психології: мозок, розвиток, мова, пам’ять, емоції, поведінка та психічне здоров’я. Історичний університетський курс; окремі наукові твердження потребують сучасного контексту.',source:'https://oyc.yale.edu/introduction-psychology/psyc-110',license:'https://oyc.yale.edu/terms',units:[...Array.from({length:12},(_,i)=>lecture(i+1)),exam(1,'Проміжний іспит'),guest(1,'Мозок і сприйняття (Марвін Чун)'),lecture(13),lecture(14),guest(2,'Психологія, біологія та політика харчування (Келлі Браунелл)'),...Array.from({length:6},(_,i)=>lecture(i+15)),exam(2,'Підсумковий іспит')]});
})();