/* Day 013 · PRISM · editorial draft; not loaded by production. */
(function(){
'use strict';
const add=(r,h,t,...p)=>{r.append(h.element('h3','',t));p.forEach(x=>r.append(h.paragraph(x)))};
const note=(r,h,t)=>r.append(h.element('p','notice',t));
const ask=(r,h,q,o,k,why)=>h.choice(r,q,o,i=>(i===k?'Правильно. ':'Перевір ще раз. ')+why);
const optional=(r,h,t,fn)=>{const d=h.element('details','brain-card'),b=h.element('div');d.append(h.element('summary','',t),b);r.append(d);fn(b,h)};
const sources=[
['Stanford Encyclopedia of Philosophy · Classical Logic','https://plato.stanford.edu/entries/logic-classical/','Семантика, валідність і виведення в класичній логіці.'],
['Stanford Encyclopedia of Philosophy · Logical Consequence','https://plato.stanford.edu/entries/logical-consequence/','Логічне слідування й різні підходи до його визначення.'],
['Open Logic Project · forall x: Calgary','https://forallx.openlogicproject.org/','Відкритий підручник із формальної логіки.'],
['forall x: Calgary · Онлайн-підручник','https://forallx.openlogicproject.org/html/','Логіка висловлювань, таблиці, природне виведення та квантори.'],
['forall x: Calgary · Semantic concepts','https://forallx.openlogicproject.org/html/Ch12.html','Тавтології, сумісність та перевірка валідності.'],
['forall x: Calgary · Using interpretations','https://forallx.openlogicproject.org/html/Ch33.html','Інтерпретації й контрмоделі.'],
['forall x: Calgary · Interactive workbook','https://forallxworkbook.com/','Додаткові вправи з таблиць та формалізації.'],
['Український державний університет імені Михайла Драгоманова · Опис курсу «Логіка»','https://2025.fm.udu.edu.ua/fakultetski-vybirkovi-osvitni-komponenty/opysy/opys-lohika/','Українська термінологія та структура курсу; це опис дисципліни, не підручник.']
];
const theory=[
['1. Логіка як перевірка структури','У день 6 ми перевіряли джерела та реальну обґрунтованість тверджень. Сьогодні тимчасово приймаємо засновки як задані й запитуємо: чи може висновок бути хибним, коли вони всі істинні? Вивчаємо основи класичної двозначної логіки; існують також некласичні логіки.','Дедукція претендує на необхідне слідування; індуктивне узагальнення та висновування до найкращого пояснення можуть бути переконливими, не гарантуючи істинності висновку. Сьогодні не оцінюємо їхню статистичну або емпіричну силу.'],
['2. Істинність не дорівнює валідності','Істинним або хибним є висловлювання в заданій інтерпретації. Дедуктивно валідним є аргумент, для якого неможливі одночасно істинні засновки й хибний висновок. Валідний аргумент з істинними засновками є коректним (sound).','Приклад валідної форми з хибним засновком: усі риби — птахи; лосось — риба; отже, лосось — птах. Форма зберігає істинність за умови істинності засновків, але цей конкретний аргумент не є коректним. Істинний висновок сам по собі не робить форму валідною.'],
['3. Висловлювання та оператори','P і Q — позначення висловлювань. У двозначній моделі кожне має значення І (істина) або Х (хиба). ¬P заперечує P; P ∧ Q істинне лише коли обидва істинні; P ∨ Q істинне, коли істинне хоча б одне; P → Q хибне лише коли P істинне, а Q хибне; P ↔ Q істинне за однакових значень.','Логічне «або» ∨ включає випадок обох істинних висловлювань. Виключне «або» можна записати (P ∨ Q) ∧ ¬(P ∧ Q). Дужки визначають структуру. Матеріальна імплікація не виражає сама по собі причинності, часової послідовності або обіцянки.'],
['4. Умови та напрямок','P → Q означає, що P є достатньою умовою Q, а Q необхідною умовою P. Наприклад, бути квадратом достатньо для того, щоб бути прямокутником; бути прямокутником необхідно для того, щоб бути квадратом. Обернене Q → P не випливає автоматично.','Контрапозиція ¬Q → ¬P логічно рівносильна P → Q. Не плутай її з оберненим Q → P або протилежним ¬P → ¬Q. Фраза «P лише якщо Q» означає P → Q; «P якщо Q» означає Q → P.'],
['5. Таблиці, рівносильність і контрприклади','Для n незалежних атомів існує 2ⁿ наборів істиннісних значень. Формула, істинна в кожному рядку, є тавтологією; хибна в кожному — суперечністю; істинна в одних і хибна в інших — контингентною. Формули рівносильні, якщо їхні значення збігаються в кожному рядку.','Щоб спростувати валідність аргументу у логіці висловлювань, достатньо одного рядка, де всі засновки істинні, а висновок хибний. Якщо такого рядка немає у повній таблиці, аргумент валідний. Несумісні засновки не мають спільного істинного рядка; у класичній логіці з них формально випливає будь-який висновок, але це сигнал перевірити систему засновків.'],
['6. Правила виведення','Modus ponens: із P → Q і P отримуємо Q. Modus tollens: із P → Q і ¬Q отримуємо ¬P. Із P → Q та Q → R отримуємо P → R (гіпотетичний силогізм). Із P ∧ Q отримуємо P або Q окремо. Диз’юнктивний силогізм: із P ∨ Q та ¬P отримуємо Q.','Із P → Q та Q не можна загалом вивести P; із P → Q та ¬P не можна загалом вивести ¬Q. Це формальні невалідні схеми, а не ознака того, що висновок у кожній реальній ситуації хибний. Детальний курс риторичних помилок залишається окремою темою.'],
['7. Квантори та множини','∀x означає «для всіх x», ∃x — «існує принаймні один x». Область об’єктів має бути задана. «Усі A є B» означає, що кожен A належить B; «деякі A є B» означає, що є хоча б один спільний елемент. «Жоден A не є B» — спільних елементів немає.','Заперечення «усі A є B» — «існує A, який не є B». Заперечення «існує A, який є B» — «жоден A не є B». У сучасній логіці універсальне висловлювання про порожню множину A може бути істинним, але не встановлює існування A. «Деякі» не означає «деякі, але не всі».']
];
const P='P',Q='Q',R='R',N=x=>['not',x],A=(x,y)=>['and',x,y],O=(x,y)=>['or',x,y],I=(x,y)=>['imp',x,y],B=(x,y)=>['iff',x,y];
function value(f,v){if(typeof f==='string')return !!v[f];const [op,x,y]=f,a=value(x,v);if(op==='not')return !a;const b=value(y,v);switch(op){case'and':return a&&b;case'or':return a||b;case'imp':return !a||b;case'iff':return a===b;default:throw Error('Unknown operator')}}
const rows=names=>Array.from({length:2**names.length},(_,i)=>Object.fromEntries(names.map((k,j)=>[k,!(i&(1<<(names.length-1-j)))])));
const tf=x=>x?'І':'Х';
const ops=[['Заперечення','¬P',N(P),'Змінює значення на протилежне.'],['Кон’юнкція','P ∧ Q',A(P,Q),'Обидва істинні.'],['Диз’юнкція','P ∨ Q',O(P,Q),'Хоча б одне істинне, включно з обома.'],['Імплікація','P → Q',I(P,Q),'Хибна тільки в рядку І → Х.'],['Еквіваленція','P ↔ Q',B(P,Q),'Значення однакові.'],['Виключне або','(P ∨ Q) ∧ ¬(P ∧ Q)',A(O(P,Q),N(A(P,Q))),'Рівно одне істинне.']];
function table(r,h,headers,values){const wrap=h.element('div');wrap.style.overflowX='auto';wrap.tabIndex=0;wrap.setAttribute('aria-label','Таблиця істинності');const t=h.element('table');t.style.width='100%';t.style.borderCollapse='collapse';const head=h.element('thead'),tr=h.element('tr');headers.forEach(x=>{const c=h.element('th','',x);c.scope='col';c.style.padding='6px';tr.append(c)});head.append(tr);t.append(head);const body=h.element('tbody');for(const line of values){const row=h.element('tr');for(const x of line){const c=h.element('td','',x);c.style.padding='6px';c.style.textAlign='center';c.style.borderTop='1px solid rgba(167,160,219,.28)';row.append(c)}body.append(row)}t.append(body);wrap.append(t);r.append(wrap)}
function tabs(r,h,items){const row=h.element('div','options'),out=h.element('div','brain-card');out.setAttribute('aria-live','polite');function show(i){out.replaceChildren(h.element('h4','',items[i][0]),...items[i].slice(1).map(x=>h.paragraph(x)));Array.from(row.children).forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)))}items.forEach((x,i)=>row.append(h.action(x[0],()=>show(i))));r.append(row,out);show(0)}
function operatorLab(r,h){
 add(r,h,'Атлас · Пульт логічних операторів','Зміни значення P і Q. Результат розраховується за правилами, а не за заготовленою відповіддю.');
 const box=h.element('div','brain-card'),row=h.element('div','options'),out=h.element('div');out.setAttribute('aria-live','polite');let v={P:true,Q:true},op=0;
 const p=h.action('P: І',()=>{v.P=!v.P;paint()}),q=h.action('Q: І',()=>{v.Q=!v.Q;paint()});
 const buttons=ops.map(([name],i)=>h.action(name,()=>{op=i;paint()}));row.append(...buttons);
 function paint(){const [name,label,f,rule]=ops[op];p.textContent='P: '+tf(v.P);q.textContent='Q: '+tf(v.Q);p.setAttribute('aria-pressed',String(v.P));q.setAttribute('aria-pressed',String(v.Q));buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===op)));out.replaceChildren(h.element('h4','',label+' = '+tf(value(f,v))),h.paragraph(rule));table(out,h,['P','Q',label],rows([P,Q]).map(w=>[tf(w.P),tf(w.Q),tf(value(f,w))]))}
 box.append(p,q,row,out);r.append(box);paint()
}
const forms=[
 ['Контрапозиція','(P → Q) ↔ (¬Q → ¬P)',B(I(P,Q),I(N(Q),N(P)))],
 ['Заперечення сполуки','¬(P ∧ Q) ↔ (¬P ∨ ¬Q)',B(N(A(P,Q)),O(N(P),N(Q)))],
 ['Суперечність','P ∧ ¬P',A(P,N(P))],
 ['Складена формула','(P ∨ Q) ∧ ¬R',A(O(P,Q),N(R))],
 ['Обернене не рівносильне','(P → Q) ↔ (Q → P)',B(I(P,Q),I(Q,P))]
];
function truthLab(r,h){
 add(r,h,'Лабораторія · Таблиця без підказки','Обери формулу. Заповни всі рядки. Перевірка показує, які відповіді треба виправити. Для формул без R є 4 рядки, з R — 8.');
 const row=h.element('div','options'),out=h.element('div','brain-card');out.setAttribute('aria-live','polite');let chosen=0,state=[],checked=false;
 const buttons=forms.map(([name],i)=>h.action(name,()=>{chosen=i;reset()}));row.append(...buttons);
 const vs=()=>rows(chosen===3?[P,Q,R]:[P,Q]);
 function reset(){state=vs().map(()=>null);checked=false;draw()}
 function draw(){const [name,label,f]=forms[chosen],rr=vs();out.replaceChildren(h.element('h4','',label));buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
 rr.forEach((v,i)=>{const b=h.element('div','brain-card');b.append(h.paragraph('Рядок '+(i+1)+': '+Object.entries(v).map(([k,x])=>k+'='+tf(x)).join(' · ')));const opts=h.element('div','options');[true,false].forEach(x=>{const a=h.action(tf(x),()=>{state[i]=x;checked=false;draw()});a.setAttribute('aria-pressed',String(state[i]===x));opts.append(a)});b.append(opts,h.paragraph(state[i]===null?'Не вибрано':checked?(state[i]===value(f,v)?'Правильно':'Потрібна правка'):'Обрано '+tf(state[i])));out.append(b)});
 const result=h.element('p','notice');const done=state.every(x=>x!==null),score=rr.filter((v,i)=>state[i]===value(f,v)).length;
 result.textContent=checked?'Правильно: '+score+'/'+rr.length+(score===rr.length?' · '+(rr.every(v=>value(f,v))?'Тавтологія':rr.every(v=>!value(f,v))?'Суперечність':'Контингентна формула'):''):'Заповнено '+state.filter(x=>x!==null).length+'/'+rr.length;
 const check=h.action('Перевірити таблицю',()=>{checked=true;draw()});check.disabled=!done;out.append(check,result,h.action('Очистити таблицю',reset))}
 r.append(row,out);reset()
}
const argumentsData=[
 ['Modus ponens',['P → Q','P'],[I(P,Q),P],'Q',Q],
 ['Modus tollens',['P → Q','¬Q'],[I(P,Q),N(Q)],'¬P',N(P)],
 ['Ствердження наслідку',['P → Q','Q'],[I(P,Q),Q],'P',P],
 ['Заперечення підстави',['P → Q','¬P'],[I(P,Q),N(P)],'¬Q',N(Q)],
 ['Ланцюг умов',['P → Q','Q → R'],[I(P,Q),I(Q,R)],'P → R',I(P,R)],
 ['Несумісні засновки',['P','¬P'],[P,N(P)],'Q',Q]
];
function counterLab(r,h){
 add(r,h,'Лабораторія · Полювання на контрмодель','Перевір аргумент. Один контрприклад спростовує валідність; повна таблиця без контрприкладу підтверджує валідність у цій мові.');
 const row=h.element('div','options'),out=h.element('div','brain-card');out.setAttribute('aria-live','polite');let k=0,v={P:true,Q:true,R:true},reveal=false;
 const buttons=argumentsData.map(([t],i)=>h.action(t,()=>{k=i;v={P:true,Q:true,R:true};reveal=false;paint()}));row.append(...buttons);
 function paint(){const [name,labels,premises,c,conclusion]=argumentsData[k],names=k===4?[P,Q,R]:[P,Q],rr=rows(names),isCounter=w=>premises.every(f=>value(f,w))&&!value(conclusion,w);
 out.replaceChildren(h.element('h4','',name),h.paragraph('Засновки: '+labels.join('; ')+' · Висновок: '+c));
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));const opts=h.element('div','options');names.forEach(n=>{const b=h.action(n+': '+tf(v[n]),()=>{v[n]=!v[n];paint()});b.setAttribute('aria-pressed',String(v[n]));opts.append(b)});out.append(opts,h.paragraph('Засновки: '+premises.map(f=>tf(value(f,v))).join(', ')+' · Висновок: '+tf(value(conclusion,v))),h.element('p','notice',isCounter(v)?'Контрмодель знайдено!':'Цей набір не є контрмоделлю.'),h.action(reveal?'Сховати повну таблицю':'Показати всі рядки',()=>{reveal=!reveal;paint()}));
 if(reveal){const count=rr.filter(isCounter).length;table(out,h,[...names,...labels,c,'Контрмодель'],rr.map(w=>[...names.map(n=>tf(w[n])),...premises.map(f=>tf(value(f,w))),tf(value(conclusion,w)),isCounter(w)?'Так':'Ні']));note(out,h,count?'Невалідний аргумент · контрмоделей: '+count:'Валідний аргумент · контрмоделей немає.');if(!rr.some(w=>premises.every(f=>value(f,w))))note(out,h,'Засновки несумісні: немає спільного істинного рядка. Формальна валідність не робить їх істинними.')}}
 r.append(row,out);paint()
}
function proofLab(r,h){add(r,h,'Майстерня · Побудуй доказ','Задані засновки: P, P → Q, Q → R. Мета: R. Кожен крок повинен мати правило.');const frame=h.element('div','brain-card');frame.setAttribute('aria-live','polite');let step=0,choice=null;
 const opts=[['Q','R','¬P'],['R','¬Q','P ∧ R']];
 function draw(){frame.replaceChildren(h.paragraph('1. P — засновок'),h.paragraph('2. P → Q — засновок'),h.paragraph('3. Q → R — засновок'));if(step>=1)frame.append(h.paragraph('4. Q — modus ponens (1, 2)'));if(step>=2){frame.append(h.paragraph('5. R — modus ponens (4, 3)'));note(frame,h,'Доказ завершено: R випливає із засновків.')}else{
 add(frame,h,'Крок '+(step+4),'Що можна вивести одним застосуванням modus ponens?');const row=h.element('div','options');opts[step].forEach((label,i)=>{const b=h.action(label,()=>{choice=i;draw()});b.setAttribute('aria-pressed',String(choice===i));row.append(b)});frame.append(row);if(choice!==null)note(frame,h,choice===0?'Правильно. '+(step===0?'P і P → Q дають Q.':'Q і Q → R дають R.'):'Не цей крок. Знайди вже доступну підставу й імплікацію.');const next=h.action('Додати '+(step===0?'Q з рядків 1 і 2':'R з рядків 4 і 3'),()=>{if(choice===0){step++;choice=null;draw()}});next.disabled=choice!==0;frame.append(next)}
 frame.append(h.action('Скинути доказ',()=>{step=0;choice=null;draw()}))}r.append(frame);draw()}
function quantifierLab(r,h){
 add(r,h,'Лабораторія · Світ множин','Умовний світ із трьох об’єктів: Альфа, Бета, Гамма. Змінюй належність до A та B. Логічні твердження обчислюються одразу.');const box=h.element('div','brain-card'),controls=h.element('div'),out=h.element('div');out.setAttribute('aria-live','polite');let a=[true,true,false],b=[true,false,true];
 function paint(){controls.replaceChildren();['Альфа','Бета','Гамма'].forEach((name,i)=>{const line=h.element('div','options');line.append(h.paragraph(name));for(const [label,list] of [['A',a],['B',b]]){const x=h.action(name+' · '+label+': '+(list[i]?'так':'ні'),()=>{list[i]=!list[i];paint()});x.setAttribute('aria-pressed',String(list[i]));line.append(x)}controls.append(line)});
 const all=a.every((x,i)=>!x||b[i]),some=a.some((x,i)=>x&&b[i]),none=!some,exception=a.some((x,i)=>x&&!b[i]);
 out.replaceChildren();for(const [label,x] of [['Усі A є B',all],['Деякі A є B',some],['Жоден A не є B',none],['Існує A, який не є B',exception]])out.append(h.paragraph(label+': '+tf(x)));if(!a.some(Boolean))note(out,h,'A порожня: «Усі A є B» істинне, а «Деякі A є B» хибне. Це різні твердження.')}
 box.append(controls,out,h.action('Зробити A порожньою',()=>{a=[false,false,false];paint()}),h.action('Повернути початковий світ',()=>{a=[true,true,false];b=[true,false,true];paint()}));r.append(box);paint()
}
const clues=[
 ['P ∨ Q','Принаймні один із каналів P, Q активний.',O(P,Q)],
 ['P → R','Якщо P активний, R активний.',I(P,R)],
 ['¬R','R не активний.',N(R)],
 ['¬Q · пошкоджений запис','Додатковий неперевірений запис: Q не активний.',N(Q)]
];
function archive(r,h){
 add(r,h,'Фінальна місія · Лабіринт істини','Система має три умовні сигнали P, Q, R. Усі активовані правила вважаються істинними. Це абстрактна головоломка, не реальна система доступу. Перевір, як кожне правило звужує простір можливих станів. Перші три правила підтверджені умовою задачі; четверте — підозрілий запис, який можна перевірити на сумісність.');
 const box=h.element('div','brain-card'),control=h.element('div','options'),out=h.element('div');out.setAttribute('aria-live','polite');let enabled=[false,false,false,false],guess=null;
 const bs=clues.map(([label],i)=>h.action(label,()=>{enabled[i]=!enabled[i];guess=null;draw()}));control.append(...bs);
 const verdicts=['Є рівно один можливий стан','Є кілька можливих станів','Немає можливих станів'];
 function draw(){bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(enabled[i])));const live=rows([P,Q,R]).filter(v=>clues.every((x,i)=>!enabled[i]||value(x[2],v))),key=live.length===1?0:live.length>1?1:2;out.replaceChildren(h.paragraph('Правила: '+(clues.filter((_,i)=>enabled[i]).map(x=>x[1]).join(' ')||'жодного не ввімкнено.')),h.element('h4','','Можливих станів: '+live.length+'/8'));
 table(out,h,['P','Q','R','Сумісність'],rows([P,Q,R]).map(v=>[tf(v.P),tf(v.Q),tf(v.R),live.some(w=>[P,Q,R].every(n=>v[n]===w[n]))?'Так':'Ні']));
 const opts=h.element('div','options');verdicts.forEach((label,i)=>{const b=h.action(label,()=>{guess=i;draw()});b.setAttribute('aria-pressed',String(guess===i));opts.append(b)});out.append(opts);if(guess!==null){note(out,h,guess===key?'Вердикт правильний.':'Зістав висновок із кількістю сумісних станів.');if(guess===2&&key===2)note(out,h,'Правила несумісні. Це не означає, що все дозволено в реальному світі. Перевір підозрілий запис.');}
 if(enabled.slice(0,3).every(Boolean)&&!enabled[3]&&guess===0){note(out,h,'Архів відновлено. Єдиний стан: P=Х, Q=І, R=Х. З ¬R і P → R отримуємо ¬P; з P ∨ Q та ¬P — Q.');const card=h.element('div','brain-card'),area=h.element('textarea');area.readOnly=true;area.hidden=true;area.rows=6;area.setAttribute('aria-label','Протокол доказу для копіювання');card.append(h.element('h4','','Протокол доказу'),h.action('Показати протокол',()=>{area.value='PHOENIX · Лабіринт істини\nЗасновки: P ∨ Q; P → R; ¬R\n1. ¬P (modus tollens)\n2. Q (диз’юнктивний силогізм)\nЄдина модель: P=Х, Q=І, R=Х';area.hidden=false}),area,h.paragraph('Протокол локальний, не впливає на зарахування іспиту.'));out.append(card)}}
 box.append(control,out,h.action('Увімкнути три підтверджені правила',()=>{enabled=[true,true,true,false];guess=null;draw()}),h.action('Скинути архів',()=>{enabled=[false,false,false,false];guess=null;draw()}));r.append(box);draw()
}
const myths=[
['Валідний аргумент може мати хибні засновки.',true,'Валідність визначає форму слідування.'],
['Якщо висновок істинний, аргумент обов’язково валідний.',false,'Істинний висновок може бути випадковим.'],
['P ∨ Q допускає істинність P і Q разом.',true,'Це включна диз’юнкція.'],
['P → Q хибне, коли P хибне, а Q істинне.',false,'Хибність лише при P=І, Q=Х.'],
['P → Q рівносильне ¬Q → ¬P.',true,'Це контрапозиція.'],
['Одного контрприкладу достатньо, щоб спростувати валідність.',true,'Він має істинні засновки і хибний висновок.'],
['Три атоми мають шість наборів істиннісних значень.',false,'2³ = 8.'],
['«Деякі A є B» означає, що не всі A є B.',false,'Існування хоча б одного не виключає всіх.'],
['У класичній логіці «Усі A є B» може бути істинним, коли A порожня.',true,'Немає A, який порушує умову.'],
['Матеріальна імплікація сама доводить причинний зв’язок.',false,'Оператор визначається істиннісними значеннями.']
];
function mythLab(r,h){add(r,h,'Перевір себе · Міфи формальної логіки','Познач кожне твердження.');const state=Array(myths.length).fill(null),out=h.element('p','notice');out.setAttribute('aria-live','polite');r.append(out);const paint=()=>out.textContent='Перевірено '+state.filter(x=>x!==null).length+'/10 · Правильно '+state.filter(x=>x===true).length+'/10';myths.forEach(([q,key,why],i)=>h.choice(r,q,['Факт','Міф'],a=>{state[i]=(a===0)===key;paint();return(state[i]?'Правильно. ':'Перевір ще раз. ')+why}));paint()}
const QZ=(question,options,correct,explanation)=>({question,options,correct,explanation});
window.PhoenixLessonStandard.register(13,{minutes:[70,100],goals:['Розрізняти істинність, валідність та коректність дедуктивного аргументу.','Використовувати основні логічні оператори й таблиці істинності.','Розрізняти необхідні та достатні умови.','Будувати простий доказ і знаходити контрмоделі.','Інтерпретувати квантори в заданій області.','Перевіряти сумісність умов і кількість можливих розв’язків.'],glossary:[['Засновок','Висловлювання, прийняте як підстава висновування.'],['Валідність','Неможливість істинності всіх засновків одночасно з хибністю висновку.'],['Коректний аргумент','Валідний аргумент з істинними засновками (sound).'],['Атом','Елементарне висловлювання в заданій формалізації.'],['Імплікація','Оператор P → Q, хибний лише при P істинному і Q хибному.'],['Рівносильність','Однакові значення формул у всіх інтерпретаціях.'],['Тавтологія','Формула, істинна в кожному наборі значень.'],['Суперечність','Формула, хибна в кожному наборі значень.'],['Контрмодель','Інтерпретація, у якій усі засновки істинні, а висновок хибний.'],['Квантор загальності','∀: для всіх об’єктів заданої області.'],['Квантор існування','∃: існує принаймні один об’єкт.'],['Сумісність','Існування інтерпретації, у якій усі задані формули істинні.']],reading:sources});
window.PhoenixLessons.register(13,{subtitle:'Проєкт «Призма» · Грань 06 · Мислення. Віднови архів за допомогою логічного слідування.',result:(r,h,d,pending)=>{if(d.done!==true||pending){note(r,h,'Грань «Мислення» відкриється після підтвердження зарахування.');return}const b=h.element('div','brain-card');b.style.borderColor='#a7a0db';b.append(h.element('p','eyebrow','ПРИЗМА · 06 / 07'),h.element('h3','','Картка навички «Архітектор доказів»'),h.paragraph('Формалізуй → перевір рядки → знайди контрмодель або побудуй доказ.'));r.append(b)},stages:[
(r,h)=>{add(r,h,'Місія · Лабіринт істини','Вигадана інженерка Лея отримала три правила для архіву Призми, але система дозволяє кілька станів. «Не вгадуй правильну відповідь. Покажи, чому інші варіанти неможливі». Твоя мета — відновити єдиний сумісний стан.');note(r,h,'Основний маршрут орієнтовно 45–60 хв: теорія, оператори, контрмоделі, доказ, множини, архів, конспект та іспит. Повний 70–100 хв; додаткові вправи необов’язкові.');ask(r,h,'Якщо всі квадрати є прямокутниками, а фігура є прямокутником, чи обов’язково вона квадрат?',['Так','Ні: існують прямокутники, які не є квадратами','Не можна навіть перевірити'],1,'Умова не обов’язково працює в обох напрямках.')},
(r,h)=>{theory.forEach(([t,p,d])=>{add(r,h,t,p);optional(r,h,'Поглиблення · приклад',(b,h)=>b.append(h.paragraph(d)))})},
(r,h)=>{operatorLab(r,h);add(r,h,'Атлас · Напрямок умови','P = фігура є квадратом; Q = фігура є прямокутником.');tabs(r,h,[['Пряма умова','P → Q','Кожен квадрат є прямокутником.'],['Обернена','Q → P','Не кожен прямокутник є квадратом.'],['Контрапозиція','¬Q → ¬P','Якщо фігура не прямокутник, вона не квадрат.'],['Протилежна','¬P → ¬Q','Не випливає з прямої умови.']]);optional(r,h,'Додатково · Заповни таблицю істинності',truthLab)},
(r,h)=>{counterLab(r,h);proofLab(r,h);quantifierLab(r,h)},
(r,h)=>{archive(r,h);optional(r,h,'Додатково · Десять міфів логіки',mythLab)},
(r,h)=>{add(r,h,'Конспект · Архітектор доказів','Валідність не є істинністю засновків; коректний аргумент потребує обох. P ∨ Q допускає обидва істинні; P → Q хибне тільки при І, Х. P достатнє для Q, Q необхідне для P. Контрапозиція рівносильна прямій умові, обернена — не обов’язково. Для трьох атомів 2³=8 рядків. Контрмодель має всі істинні засновки і хибний висновок. Modus ponens виводить Q з P та P → Q. Заперечення загального твердження дає існування винятку. Універсальне твердження не гарантує існування об’єкта.');note(r,h,'Іспит: щонайменше 7/10. Результати лабораторій не є умовою зарахування.')}
],quiz:[
QZ('Коли дедуктивний аргумент валідний?',['Коли висновок популярний','Коли немає інтерпретації з усіма істинними засновками та хибним висновком','Коли кожен засновок фактично істинний','Коли висновок короткий'],1,'Валідність є збереженням істинності від засновків до висновку.'),
QZ('P істинне, Q хибне. Яке значення P → Q?',['Істинне','Невідоме за визначенням','Хибне','Завжди залежить від причини'],2,'Це єдиний хибний рядок матеріальної імплікації.'),
QZ('P і Q істинні. Що з P ∨ Q?',['Істинне','Хибне','Не визначено','Потрібне третє висловлювання'],0,'Включне або допускає істинність обох.'),
QZ('Що рівносильне P → Q у класичній логіці?',['Q → P','¬P → ¬Q','P ∧ Q','¬Q → ¬P'],3,'Це контрапозиція.'),
QZ('Усі квадрати є прямокутниками. Яка умова необхідна для того, щоб бути квадратом?',['Бути будь-якою фігурою з трьома сторонами','Бути прямокутником','Мати рівно одну сторону','Не бути прямокутником'],1,'Квадрат завжди є прямокутником.'),
QZ('Скільки рядків у повній таблиці для трьох незалежних атомів?',['3','6','8','9'],2,'Кожен атом має два можливі значення: 2³.'),
QZ('Задано P і P → Q. Що випливає за modus ponens?',['Q','¬Q','¬P','Q → ¬P'],0,'Істинна підстава і імплікація дають наслідок.'),
QZ('Що потрібно для контрмоделі аргументу?',['Усі висловлювання хибні','Висновок істинний','Один засновок хибний','Усі засновки істинні, висновок хибний'],3,'Саме такий випадок спростовує валідність.'),
QZ('Що заперечує «Усі A є B»?',['Усі A не є B','Існує A, який не є B','Деякі A є B','Існує B, який не є A'],1,'Достатньо одного винятку.'),
QZ('Задано P ∨ Q, P → R, ¬R. Який стан сумісний?',['P=І, Q=І, R=Х','P=Х, Q=Х, R=Х','P=Х, Q=І, R=Х','P=І, Q=Х, R=І'],2,'Modus tollens дає ¬P; тоді з диз’юнкції випливає Q.')
],takeaways:['Перевіряй форму окремо від фактичної істинності.','Не обертай імплікацію без додаткової підстави.','Один контрприклад спростовує універсальне слідування.','Квантори залежать від області та існування об’єктів.','Доказ і повна таблиця дають різні способи перевірки висновку.']});
})();
