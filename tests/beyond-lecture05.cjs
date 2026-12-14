/* Isolated lecture 05 regression; mock DOM, not a browser test. */
function checkLecture05(source){
 let spec; const n=(tag='',cls='',txt='')=>({tag,cls,textContent:txt,children:[],style:{},disabled:false,hidden:false,attrs:{},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},setAttribute(k,v){this.attrs[k]=v}});
 const button=(label,fn)=>Object.assign(n('button','',label),{onclick:fn});
 const helpers={el:n,section:(r,t,...p)=>r.append(n('h4','',t),...p.map(x=>n('p','',x))),note:(r,t)=>r.append(n('p','notice',t)),link:(r,t,u)=>r.append(Object.assign(n('a','',t),{url:u})),button,cards:(r,a)=>r.append(...a.map(x=>n('p','',x.join(': ')))),optional:(r,t,fn)=>{const x=n('section','',t);r.append(x);fn(x)}};
 new Function('window',source)({PhoenixBeyondContent:{register:(key,sections,practice)=>{spec={key,sections,practice}},renderPractice:()=>true,helpers}});
 let checks=0;const ok=(condition,msg)=>{if(!condition)throw Error(msg);checks++};
 const all=x=>[x,...x.children.flatMap(all)];
 const root=n(),outline=n();spec.sections.lab(root);spec.sections.outline(outline);
 const find=(r,t)=>all(r).find(x=>x.tag==='button'&&x.textContent===t),has=(r,t)=>all(r).some(x=>x.textContent.includes(t));
 const press=(r,t)=>{const b=find(r,t);if(!b||b.disabled)throw Error('Missing or disabled '+t);b.onclick()};
 const hit=t=>press(root,t),assert=t=>ok(has(root,t),t);
 ok(spec.key==='yale-psyc-110/lecture-5','registry');ok(Object.keys(spec.sections).length===5,'sections');
 for(const [level,count] of [['basic',15],['advanced',5]]){const p=spec.practice[level];ok(p.questions.length===count&&p.target===70,'bank '+level);for(const q of p.questions)ok(q.length===4&&q[1].length===3&&new Set(q[1]).size===3&&q[2]>=0&&q[2]<3&&!!q[3],'question '+level)}
 for(const title of ['Сенсомоторна','Доопераційна','Конкретних операцій','Формальних операцій']){press(outline,title);ok(find(outline,title).attrs['aria-pressed']==='true','atlas '+title);ok(all(outline).filter(x=>x.tag==='button'&&x.attrs['aria-pressed']==='true').length===1,'single atlas selection');ok(has(outline,'Сучасне обмеження'),'atlas caution')}
 hit('Сховати в А');hit('Перемістити в Б');hit('Шукати в А');assert('У моделі м’яч у Б');hit('Почати знову');hit('Сховати в А');hit('Перемістити в Б');hit('Шукати в Б');assert('Твій прогноз збігається');
 hit('Широка');assert('Висота: 2 см · об’єм: 200 мл');hit('Вузька');assert('Висота: 8 см · об’єм: 200 мл');hit('Розсунути другий ряд');assert('В обох рядах по 5');hit('Марта бачила');hit('У сумці');assert('Прогноз відповідає');hit('Марта не бачила');hit('У шухляді');assert('Вона має стару інформацію');hit('Умовний контроль');assert('Різниця: 1 с');hit('Без контролю яскравості');assert('Різниця: 5 с');hit('Уточнити гіпотезу та повторити з контролем');assert('Так. Пояснення');
 ok(find(root,'Відкрити екран').disabled,'prediction gate');for(let i=0;i<4;i++){hit(i<2?'Один стрижень':'Дві частини');hit('Відкрити екран');assert(i===0||i===3?'Прогноз збігся.':'Прогноз не збігся.');ok(find(root,'Відкрити екран').disabled,'single reveal');hit('Інша прихована сцена')}
 const flags=['Однакова зовнішність і збалансовані ролі','Дослідник не знає, яку сцену бачив учасник','Заздалегідь визначено критерії й аналіз'];for(let m=0;m<8;m++){hit('Скинути протокол');for(let j=0;j<3;j++)if(m&(1<<j))hit(flags[j]);hit('Перевірити протокол');assert('Контролі: '+flags.filter((_,i)=>m&(1<<i)).length+' / 3');assert(m===7?'Протокол кращий':'Без цього')}
 const answers=[['Предмет перестав існувати','Попередня дія могла вплинути на пошук','Пам’яті точно немає'],['Яскравість і тип події','Секунди та кількість предметів','Вік та мова'],['Обов’язково знайде ключ відразу','Знає все, що знає спостерігач','Може спочатку шукати у шухляді'],['Конкретний ефект потребує уточнення','Немовлята не мають соціального пізнання','Уся попередня наука хибна']],correct=[1,0,2,0];
 for(let m=0;m<81;m++){hit('Очистити протокол');ok(find(root,'Сформувати протокол').disabled,'empty gate');let score=0;for(let j=0;j<4;j++){hit('Досьє '+(j+1));const a=Math.floor(m/Math.pow(3,j))%3;hit(answers[j][a]);score+=Number(a===correct[j]);assert('Заповнено досьє: '+(j+1)+' / 4');ok(find(root,'Сформувати протокол').disabled===(j<3),'partial gate')}hit('Сформувати протокол');assert('Підсумковий протокол: '+score+' / 4');ok(all(root).filter(x=>x.textContent.startsWith('Твій висновок:')).length===4,'summary rows');hit('Досьє 1');hit(answers[0][(m+1)%3]);ok(!has(root,'Підсумковий протокол:'),'edited summary invalidated')}
 hit('Очистити протокол');assert('Заповнено досьє: 0 / 4');ok(!has(root,'Підсумковий протокол:'),'reset');for(const k of ['source','science','quiz'])spec.sections[k](n());
 return {checks,journalCombinations:81,protocolCombinations:8,atlasStages:4,labs:8,mode:'mock DOM'};
}

module.exports={checkLecture05};
if(require.main===module){const fs=require('node:fs');const path=require('node:path');console.log(checkLecture05(fs.readFileSync(path.join(__dirname,'../beyond-yale-lecture05.js'),'utf8')))}
