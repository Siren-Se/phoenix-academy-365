/* PHOENIX Cosmos 1.3. Original Ukrainian learning material; offline synthetic models. */
(function(){
const api=window.PhoenixOriginals,el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n},svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n},fmt=(n,d=3)=>n.toLocaleString('uk-UA',{maximumFractionDigits:d});
const c=299792.458,h=6.62607015e-34,k=1.380649e-23;
const sample=[[20,1600],[40,2500],[60,4400],[80,5400],[100,7100]];
function redshift(rest,observed){if(!Number.isFinite(rest)||rest<=0||!Number.isFinite(observed)||observed<=0)return null;const ratio=observed/rest,z=ratio-1;return ratio>0&&z>-1&&Number.isFinite(z)?z:null}
function recession(z){if(!Number.isFinite(z)||Math.abs(z)>.05)return null;return c*z}
function fit(rows){if(!Array.isArray(rows)||rows.length<2||!rows.every(r=>Array.isArray(r)&&r.length===2&&Number.isFinite(r[0])&&r[0]>0&&Number.isFinite(r[1])))return null;const xx=rows.reduce((a,[x])=>a+x*x,0),xy=rows.reduce((a,[x,y])=>a+x*y,0),slope=xy/xx;return Number.isFinite(xx)&&xx>0&&Number.isFinite(slope)?slope:null}
function spectrum(f,T){if(!Number.isFinite(f)||f<0||!Number.isFinite(T)||T<=0)return null;if(f===0)return 0;const nu=f*1e9,x=h*nu/(k*T);if(!Number.isFinite(x)||x<=0)return null;if(x>700)return 0;const v=2*h*nu**3/(299792458**2*Math.expm1(x));return Number.isFinite(v)&&v>=0?v:null}
function peak(T){if(!Number.isFinite(T)||T<=0)return null;const p=2.821439372*k*T/h/1e9;return Number.isFinite(p)&&p>0?p:null}
function heliumMass(H,He){if(!Number.isSafeInteger(H)||!Number.isSafeInteger(He)||H<0||He<0||H+He===0||!Number.isSafeInteger(H+4*He))return null;return 4*He/(H+4*He)}
function matchModel(y,dy,m){if(![y,dy,m].every(Number.isFinite)||dy<0)return null;return Math.abs(y-m)<=dy+1e-12}
function button(t,fn){const b=el('button','',t);b.type='button';b.onclick=fn;return b}
function status(){const n=el('p','original-lab-result');n.setAttribute('role','status');return n}
function graph(title,xLabel,yLabel){const s=svg('svg',{viewBox:'0 0 340 225',role:'img','aria-label':title});s.style.width='100%';s.style.height='auto';s.append(svg('rect',{width:340,height:225,rx:10,fill:'#191526'}),svg('line',{x1:42,y1:184,x2:318,y2:184,stroke:'#c3b7ca'}),svg('line',{x1:42,y1:184,x2:42,y2:18,stroke:'#c3b7ca'}));const label=(x,y,t)=>{const n=svg('text',{x,y,fill:'#f5eee5','font-size':11});n.textContent=t;s.append(n)};label(43,13,yLabel);label(195,216,xLabel);return {s,label}}
function choices(root,question,answers,correct,explanation){const p=el('div','original-lab-result'),r=status(),buttons=el('div','original-stage-nav');p.append(el('h4','',question));answers.forEach((a,i)=>buttons.append(button(a,()=>r.textContent=i===correct?'Так. '+explanation:'Не зовсім. Перечитай дані й спробуй ще раз.')));p.append(buttons,r);root.append(p)}
const dossiers=[
 ['Спектри галактик','Порівнюємо положення тих самих спектральних ліній і незалежні оцінки відстаней.','Систематичний зв’язок відстані та червоного зміщення підтримує розширення; сам по собі не встановлює гаряче минуле.'],
 ['Реліктове випромінювання','Вимірюємо інтенсивність на різних частотах та малі відмінності температури в різних напрямках.','Майже тепловий спектр із T ≈ 2,725 K є слідом раннього гарячого середовища.'],
 ['Первинні елементи','За спектрами бідного на важкі елементи газу оцінюємо D/H та частку гелію.','Результати зіставляємо з ядерною фізикою; літієва розбіжність лишається відкритою.']];
function atlas(root){const nav=el('div','original-stage-nav'),out=el('div','original-lab-result');out.setAttribute('aria-live','polite');const bs=dossiers.map(([name],i)=>{const b=button(name,()=>draw(i));nav.append(b);return b});function draw(i){bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));const [n,m,v]=dossiers[i];out.replaceChildren(el('h4','',n),el('p','','Що вимірюють: '+m),el('p','','Що випливає: '+v))}root.append(el('p','','Три незалежні способи дивитися на минуле. Відкрий кожне досьє й відділи вимірювання від висновку.'),nav,out);draw(0);choices(root,'Який доказ сам по собі не встановлює гаряче минуле?',['Зв’язок відстані та червоного зміщення','Тепловий спектр CMB','Узгодження легких елементів із ядерною моделлю'],0,'Розширення не зобов’язує модель мати ранню гарячу фазу. Саме поєднання доказів має силу.')}
function slider(root,title,min,max,step,start){const l=el('label','',title),r=el('input');r.type='range';r.min=String(min);r.max=String(max);r.step=String(step);r.value=String(start);r.setAttribute('aria-label',title);l.append(r);root.append(l);return r}
function lab(host){
 const nav=el('div','original-stage-nav'),panels=[],buttons=[];let active=0,root;
 const titles=['А · Спектр','Б · Розширення','В · Реліктовий спектр','Г · Первинні елементи'];
 function choose(i){active=i;panels.forEach((p,j)=>{p.hidden=j!==active;p.style.display=j===active?'':'none'});buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)))}
 function station(i){root=el('section','original-lab-result');root.setAttribute('aria-label',titles[i]);panels.push(root);host.append(root)}
 host.append(el('p','','Чотири станції: відкривай по одній, висувай прогноз, змінюй параметр і звіряй висновок. Перемикання не скидає модель, поки цей блок відкритий.'),nav);titles.forEach((t,i)=>{const b=button(t,()=>choose(i));buttons.push(b);nav.append(b)});station(0);
 root.append(el('h4','','Лабораторія А · спектральна лінія'),el('p','','Умовна галактика: лабораторна лінія 656,3 нм. Переміщуй спостережену лінію; для |z| ≤ 0,05 використаємо v ≈ cz. Числа навчальні, не каталог галактик.'));
 const r=slider(root,'Спостережена довжина хвилі, нм',646,686,.1,669.4),out=status(),spec=svg('svg',{viewBox:'0 0 340 110',role:'img','aria-label':'Положення лабораторної та спостереженої спектральних ліній'});spec.style.width='100%';spec.style.height='auto';
 function drawLine(){const obs=Number(r.value),z=redshift(656.3,obs),v=recession(z);if(z===null||v===null||obs<646||obs>686){out.textContent='Значення поза межами навчальної моделі.';return}const X=x=>20+(x-640)*6;spec.replaceChildren(svg('rect',{width:340,height:110,rx:10,fill:'#191526'}),svg('line',{x1:20,y1:27,x2:320,y2:27,stroke:'#ac8094','stroke-width':16}),svg('line',{x1:20,y1:78,x2:320,y2:78,stroke:'#ac8094','stroke-width':16}),svg('line',{x1:X(656.3),y1:15,x2:X(656.3),y2:39,stroke:'#fff4d8','stroke-width':3}),svg('line',{x1:X(obs),y1:66,x2:X(obs),y2:90,stroke:'#fff4d8','stroke-width':3}));out.textContent='λ спост. = '+fmt(obs,1)+' нм · z = '+fmt(z,5)+' · v ≈ '+fmt(v,0)+' км/с. '+(z<0?'Синє зміщення.':z>0?'Червоне зміщення.':'Без зміщення.')}
 r.oninput=drawLine;root.append(el('p','mini','Верхня смуга: лабораторна лінія. Нижня: спостережена. Колір смуг умовний.'),spec,out,button('Скинути спектр',()=>{r.value='669.4';drawLine()}));drawLine();
 station(1);root.append(el('h4','','Лабораторія Б · закон Габбла–Леметра'),el('p','','П’ять вигаданих пар (Мпк, км/с) із розкидом. Налаштуй нахил прямої v = H₀d і порівняй з оцінкою методом найменших квадратів через початок координат.'));
 const hr=slider(root,'Пробний H₀, км/с/Мпк',40,90,1,60),plot=el('div'),hrout=status(),data=el('p','mini muted',sample.map(([d,v])=>d+' Мпк: '+v+' км/с').join(' · '));
 function drawFit(){const H=Number(hr.value);if(!Number.isFinite(H)||H<40||H>90){hrout.textContent='Некоректний нахил.';return}const {s,label}=graph('Навчальна діаграма відстань – швидкість','d, Мпк','v, км/с'),X=d=>42+d/100*276,Y=v=>184-v/9000*166;label(40,200,'0');label(301,200,'100');label(5,26,'9000');s.append(svg('line',{x1:X(0),y1:Y(0),x2:X(100),y2:Y(100*H),stroke:'#dfbc83','stroke-width':2}));for(const [d,v] of sample)s.append(svg('circle',{cx:X(d),cy:Y(v),r:4,fill:'#c0a2ec'}));plot.replaceChildren(s);const rmse=Math.sqrt(sample.reduce((a,[d,v])=>a+(v-H*d)**2,0)/sample.length);hrout.textContent='H₀ = '+H+' км/с/Мпк · середньоквадратичний залишок = '+fmt(rmse,0)+' км/с.'}
 hr.oninput=drawFit;root.append(el('p','mini','Пряма — модель. Точки — умовні вимірювання. Менший залишок означає кращу підгонку саме цієї вибірки.'),data,plot,hrout,button('Показати найкращий нахил',()=>{hr.value=String(Math.round(fit(sample)));drawFit();hrout.textContent+=' Точна оцінка для цих даних: '+fmt(fit(sample),2)+'.'}),button('Скинути нахил',()=>{hr.value='60';drawFit()}));drawFit();
 station(2);root.append(el('h4','','Лабораторія В · форма реліктового спектра'),el('p','','Золотиста крива: теоретичне чорне тіло при 2,725 K (наближена виміряна середня температура CMB). Фіолетова: твоя модель. Це не сирі дані FIRAS. Обидві криві мають спільний масштаб інтенсивності.'));
 const tr=slider(root,'Температура чорного тіла, K',1,5,.025,4),tp=el('div'),tout=status();
 function drawT(){const T=Number(tr.value);if(!Number.isFinite(T)||T<1||T>5){tout.textContent='Некоректна температура.';return}const {s,label}=graph('Модель спектральної інтенсивності чорного тіла','ν, ГГц','Bν, спільна шкала'),mx=spectrum(peak(5),5),X=f=>42+f/600*276,Y=b=>184-b/mx*166;for(const [temp,color,dash] of [[2.725,'#dfbc83','none'],[T,'#c0a2ec','5 4']]){const points=Array.from({length:121},(_,i)=>X(i*5)+','+Y(spectrum(i*5,temp))).join(' ');s.append(svg('polyline',{points,fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':dash}))}label(41,201,'0');label(166,201,'300');label(293,201,'600');tp.replaceChildren(s);tout.textContent='T = '+fmt(T,3)+' K · максимум Bν ≈ '+fmt(peak(T),1)+' ГГц. '+(Math.abs(T-2.725)<.00001?'Криві збігаються.':'Зміни температуру, щоб наблизитися до опорної кривої.')}
 tr.oninput=drawT;root.append(el('p','mini','Суцільна крива — опорна 2,725 K; пунктир — твоя модель. NASA FIRAS: 2,725 ± 0,002 K. Графік показує теоретичні криві, не виміряні точки.'),tp,tout,button('Підібрати 2,725 K',()=>{tr.value='2.725';drawT()}),button('Скинути температуру',()=>{tr.value='4';drawT()}));drawT();
 station(3);root.append(el('h4','','Лабораторія Г · первинний гелій'),el('p','','Модель із 100 ядрами H-1 та He-4. Нехтуємо малими поправками мас і слідовими ізотопами. Змінюй кількість ядер гелію: частка за числом не дорівнює масовій частці.'));
 const nr=slider(root,'Ядер He-4 зі 100',0,25,1,8),np=el('div'),nout=status();
 function drawN(){const n=Number(nr.value),Y=heliumMass(100-n,n);if(Y===null||n>25){nout.textContent='Некоректна кількість ядер.';return}const s=svg('svg',{viewBox:'0 0 340 118',role:'img','aria-label':'Модель 100 ядер: гелій золотий, водень фіолетовий'});s.style.width='100%';s.style.height='auto';for(let i=0;i<100;i++)s.append(svg('circle',{cx:12+(i%20)*16.5,cy:14+Math.floor(i/20)*20,r:5,fill:i<n?'#dfbc83':'#c0a2ec',stroke:i<n?'#f6ead3':'none','stroke-width':i<n?2:0}));np.replaceChildren(s);nout.textContent='He за числом: '+n+'%; He за масою ≈ '+fmt(Y*100,2)+'%; H за масою ≈ '+fmt((1-Y)*100,2)+'%.'}
 nr.oninput=drawN;root.append(el('p','mini','Ядра He позначено золотими кружечками зі світлою обводкою; ядра H — фіолетовими без обводки. Кружечки не в масштабі мас.'),np,nout,button('Повернути 8 ядер He',()=>{nr.value='8';drawN()}));drawN();choices(root,'Умовне вимірювання Y = 0,25 ± 0,01. Який модельний прогноз узгоджується з цим інтервалом?',['0,10','0,247','0,45'],1,'0,247 належить інтервалу 0,24–0,26. Це навчальна перевірка інтервалу, а не статистичне доведення теорії.');
 root.append(el('h4','','Реальний вимір · дейтерій'),el('p','','Cooke та ін., 2016: D/H = (2,547 ± 0,033) × 10⁻⁵ за шістьма системами поглинання. Межі одного наведеного інтервалу: 2,514–2,580 × 10⁻⁵. Це історичний приклад вимірювання, не оголошення найновішого значення.'));choices(root,'Який умовний прогноз потрапляє у наведений інтервал D/H?',['2,40 × 10⁻⁵','2,56 × 10⁻⁵','2,70 × 10⁻⁵'],1,'2,56 лежить між 2,514 і 2,580. Повноцінне порівняння враховує також невизначеність прогнозу та систематичні похибки.');choose(0)
}
api.registerActivity('cosmos-evidence-dossiers',atlas);api.registerActivity('cosmos-evidence-lab',lab);
window.PhoenixCosmicEvidence={redshift,recession,fit,spectrum,peak,heliumMass,matchModel,sample:()=>sample.map(x=>x.slice())};
api.registerLesson('cosmos','birth','evidence',{
  "version": "1.0",
  "title": "Розширення, реліктове випромінювання та первинні елементи",
  "subtitle": "Науковий детектив · Три докази народження Всесвіту",
  "minutes": [
    65,
    100
  ],
  "intro": "Три конверти лежать на столі космічного архівіста. У першому — спектри галактик, у другому — мікрохвильовий сигнал, у третьому — хімічний склад найдавнішого газу. Не вір заголовкам на слово: зістав вимірювання, модель і похибку. Усі інтерактивні числові приклади позначено як навчальні, а реальні наукові результати мають джерела.",
  "goals": [
    "Обчислити червоне зміщення і застосувати наближення малого z.",
    "Прочитати діаграму Габбла–Леметра й пояснити розкид.",
    "Розрізнити спектр CMB та карту його неоднорідностей.",
    "Відрізнити масову частку гелію від числової.",
    "Зіставити три лінії доказів, зазначивши похибки й відкриті питання."
  ],
  "route": "Спочатку розглянь досьє, потім перевір гіпотези в чотирьох лабораторіях. Запиши висновки у дослідницький зошит.",
  "routes": [
    {
      "title": "Науковий детектив",
      "time": "65–75 хв",
      "description": "Три досьє, чотири інтерактивні лабораторії, вісім карток та фінальний висновок."
    },
    {
      "title": "Космолог-дослідник",
      "time": "85–100 хв",
      "description": "Усі попередні блоки, рівняння, джерела похибок та поглиблений звіт."
    }
  ],
  "storyMode": true,
  "compactRoute": true,
  "storyCards": [
    {
      "scene": "Ти маєш три конверти: спектри, мікрохвильове небо й склад газу.",
      "question": "Чому одного конверта недостатньо?",
      "answer": "Окреме спостереження може мати альтернативні пояснення. Узгодження різних вимірювань звужує коло моделей.",
      "insight": "Дані ≠ висновок.",
      "symbol": "✦"
    },
    {
      "scene": "Спектр показує лінію Hα на 669,4 нм замість 656,3 нм.",
      "question": "Яке зміщення?",
      "answer": "z ≈ 0,01996, тобто червоне; v ≈ 5984 км/с лише в наближенні малого z.",
      "insight": "Лінія — вимірювання; швидкість — інтерпретація.",
      "symbol": "λ"
    },
    {
      "scene": "Дві умовні галактики: 40 Мпк і 80 Мпк.",
      "question": "За H₀=70 які швидкості очікуємо?",
      "answer": "2800 і 5600 км/с без власних рухів. Реальні значення можуть відхилятися.",
      "insight": "Не визначай H₀ з одного близького об’єкта.",
      "symbol": "↗"
    },
    {
      "scene": "У радіоприймачі є надлишковий сигнал з різних напрямків.",
      "question": "Чому спочатку перевіряємо антену й галактичний фон?",
      "answer": "Потрібно виключити шум і локальні джерела; одного факту наявності сигналу замало.",
      "insight": "Важлива форма спектра, не тільки температура.",
      "symbol": "◉"
    },
    {
      "scene": "Дві карти: одна показує пил, друга — очищені флуктуації.",
      "question": "Чи означає червона пляма, що там гаряча зоря?",
      "answer": "Ні. Це мала відносна температурна різниця у мікрохвильовому фоні після обробки.",
      "insight": "Карта ≠ фотографія поверхні Всесвіту.",
      "symbol": "≈"
    },
    {
      "scene": "Уяви 92 ядра H-1 та 8 ядер He-4.",
      "question": "Скільки відсотків маси припадає на He?",
      "answer": "32/(92+32) ≈ 25,8%. Наближено, за числом нуклонів.",
      "insight": "Завжди уточнюй знаменник.",
      "symbol": "He"
    },
    {
      "scene": "Дві команди отримали близькі D/H та He, але літій не збігся.",
      "question": "Чи можна просто вилучити літій із звіту?",
      "answer": "Ні. Це чесно зафіксована невідповідність; її причини досліджують.",
      "insight": "Невирішена проблема не дорівнює спростуванню всієї моделі.",
      "symbol": "D"
    },
    {
      "scene": "Редакція космічного архіву просить заголовок.",
      "question": "Що чесніше: «Ми побачили народження з нічого» чи «Три лінії даних підтримують гаряче минуле»?",
      "answer": "Друге: це межа того, що показують досліджені спостереження.",
      "insight": "Сильна модель має перевірні межі.",
      "symbol": "✓"
    }
  ],
  "storyChapters": [
    {
      "title": "Спектри і розширення",
      "start": 0,
      "end": 3
    },
    {
      "title": "Мікрохвильовий архів",
      "start": 3,
      "end": 5
    },
    {
      "title": "Ядерний архів і висновок",
      "start": 5,
      "end": 8
    }
  ],
  "stageNames": [
    "Місія",
    "Три докази",
    "Досьє доказів",
    "Лабораторія",
    "Практика",
    "Конспект",
    "Самоперевірка",
    "Джерела"
  ],
  "activities": {
    "atlas": "cosmos-evidence-dossiers",
    "lab": "cosmos-evidence-lab"
  },
  "theory": [
    [
      "1. Справа відкривається: три незалежні сліди",
      "Попереднє заняття побудувало історію гарячого Всесвіту. Тепер перевіряємо, чи ця історія узгоджується з вимірюваннями. Сильний доказ — не просто гарна картинка, а спостереження, якому модель дає кількісне пояснення. Розширення, реліктове випромінювання та первинні ядра перевіряють різні фізичні процеси."
    ],
    [
      "2. Доказ А: штрихкод галактики",
      "Атоми поглинають або випромінюють світло на характерних довжинах хвиль. Порівнюючи кілька впізнаних ліній із лабораторними, знаходимо z = (λспост − λлаб)/λлаб. Додатне z означає довшу хвилю; від’ємне — коротшу. Для малого |z| використовуємо v ≈ cz. Великий космологічний z не є звичайною доплерівською швидкістю.\n\nДля малих зміщень v≈cz є оцінкою радіальної швидкості за додаткових припущень. Власні рухи можуть давати від’ємне z навіть у Всесвіті, який загалом розширюється. Не використовуй це наближення для великих z."
    ],
    [
      "3. Графік, який змінює картину Всесвіту",
      "Виміряй відстань незалежно від червоного зміщення, і лише тоді зістав d та v. Для невеликих космологічних відстаней середня залежність має вигляд v ≈ H₀d. Окремі галактики мають власні швидкості, тому точки розсіюються. Нахил у км/с/Мпк характеризує сучасний темп розширення, а не швидкість усіх галактик.\n\nНаприклад, незалежну відстань можна оцінити за каліброваною світністю цефеїд або наднових (див. 1.1). Якщо обчислити відстань із того самого z за вже заданим H₀, це не буде незалежною перевіркою закону."
    ],
    [
      "4. Доказ Б: світло, якому майже 13,8 млрд років",
      "Реліктове випромінювання (CMB) надходить з усіх напрямків. Після зменшення розсіювання на вільних електронах фотони почали поширюватися значно вільніше. Розширення подовжило їхні хвилі. Середня температура цього теплового спектра нині близько 2,725 K. Це не світло самих перших миттєвостей.\n\nNASA LAMBDA наводить результат FIRAS 2,725 ± 0,002 K. У пізнішому узагальненні вимірювань (Fixsen, 2009) — 2,72548 ± 0,00057 K. У лабораторії використано округлене опорне значення."
    ],
    [
      "5. Від температури до карти неоднорідностей",
      "COBE/FIRAS встановив близькість спектра CMB до чорного тіла; DMR, WMAP і Planck досліджували малі температурні неоднорідності. Після віднімання переднього плану та великого диполя характерні первинні флуктуації мають відносний порядок 10⁻⁵. Кольори на карті умовні. Положення й амплітуди акустичних піків допомагають оцінювати параметри моделі.\n\nВідкрий справжню карту ESA Planck у джерелах розділу. Порівняй її з графіком спектра NASA LAMBDA. Карта показує напрямки, графік — частоти; це різні представлення даних."
    ],
    [
      "6. Доказ В: ядерний архів",
      "Первинний нуклеосинтез у перші хвилини дав легкі ядра. За масою первинної баріонної речовини приблизно три чверті припадають на водень, чверть — на гелій; дейтерій, He-3 та Li-7 мають слідові частки. Це не частки всієї енергії Всесвіту. Через чотири нуклони в He-4 його масова частка більша за частку за числом ядер."
    ],
    [
      "7. Пошук первинних пропорцій",
      "Пізні зорі змінюють склад газу. Тому астрономи шукають середовища з малою кількістю важких елементів, оцінюють D/H за лініями поглинання й екстраполюють гелій до низької металічності. Стандартний BBN добре узгоджується з D/H і He-4 за баріонної густини, що випливає з CMB. Літій-7 є відомою проблемою: спостереження старих зір дають менше, ніж прогноз.\n\nМетод: світло далекого квазара проходить крізь газ. Водень та дейтерій залишають трохи зміщені лінії поглинання. За їхнім профілем і моделлю газу оцінюють кількості; накладання ліній та йонізація створюють невизначеність."
    ],
    [
      "8. Вердикт: сила узгодження",
      "Розширення показує зміну геометричного масштабу, CMB зберігає слід теплової історії, первинні елементи перевіряють ранні ядерні реакції. Вони мають різні джерела систематичних похибок і не цілком незалежні на рівні параметрів спільної моделі. Висновок: гаряча космологічна модель має сильну емпіричну підтримку, але не відповідає на питання про абсолютний початок, інфляційний механізм чи природу темних компонентів."
    ]
  ],
  "deepTheory": [
    "Урок 1.1 навчив вимірювати відстані, 1.2 — описувати історію. Тут розрізняємо спостережувані величини та модельні параметри; повторна підгонка одного набору даних не є незалежною перевіркою.",
    "Космологічне 1+z=a₀/aₑ для співрухомого джерела в однорідній моделі. Власний рух, гравітаційне зміщення та помилки ідентифікації ліній можуть впливати на z. Для великих z потрібна конкретна космологічна модель. Приклад |z|≤0,05 у лабораторії є навчальним обмеженням, не універсальним порогом точності.",
    "Нахил прямої через нуль у незваженому наближенні H=Σ(dᵢvᵢ)/Σ(dᵢ²). Реальні аналізи враховують похибки обох осей, калібрування, вибірку й корельовані систематики. Напруга між деякими оцінками H₀ залишається предметом досліджень.",
    "Для вільного теплового випромінювання T∝1/a; форма чорного тіла зберігається. Bν=2hν³/c²/(exp(hν/kT)−1). Максимум Bν при 2,725 K близько 160 ГГц; максимум Bλ інший, тому не можна просто обертати одну пікову величину.",
    "Майже однорідний фон має диполь від руху спостерігача, галактичні передні плани та первинні флуктуації. Акустичні піки є статистикою кутових масштабів, а не окремими видимими об’єктами. Їх тлумачення залежить від моделі.",
    "Y≈4NHe/(NH+4NHe). Наближення нехтує дефектом маси й іншими ізотопами. BBN обчислює вихід ядер через мережу реакцій із заданими швидкостями та швидкістю розширення.",
    "Cooke та ін. (2016), шість систем поглинання: D/H=(2,547 ± 0,033)×10⁻⁵. Це оцінка відношення за числом; відносна невизначеність близько 1,3%. Порівняння з BBN залежить від швидкостей ядерних реакцій. Не подавай цю історичну оцінку як найновішу. Окремий огляд 2026 року пояснює метод і його сучасні застосування.",
    "Спільна модель узгоджує кілька епох. Відсутність прямого електромагнітного зображення часу до рекомбінації не робить висновки про ранню ядерну фізику довільними; вони опосередковано перевірні. Не називай це доказом абсолютного початку."
  ],
  "sectionSources": [
    [
      [
        "OpenStax · The Expanding Universe",
        "https://openstax.org/books/astronomy-2e/pages/26-5-the-expanding-universe"
      ],
      [
        "NASA · COBE Science",
        "https://science.nasa.gov/mission/cobe/science/"
      ],
      [
        "OpenStax · The Beginning of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-3-the-beginning-of-the-universe"
      ]
    ],
    [
      [
        "OpenStax · The Expanding Universe",
        "https://openstax.org/books/astronomy-2e/pages/26-5-the-expanding-universe"
      ],
      [
        "OpenStax · A Model of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-2-a-model-of-the-universe"
      ]
    ],
    [
      [
        "OpenStax · The Expanding Universe",
        "https://openstax.org/books/astronomy-2e/pages/26-5-the-expanding-universe"
      ],
      [
        "OpenStax · A Model of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-2-a-model-of-the-universe"
      ]
    ],
    [
      [
        "NASA · COBE Science",
        "https://science.nasa.gov/mission/cobe/science/"
      ],
      [
        "OpenStax · The Cosmic Microwave Background",
        "https://openstax.org/books/astronomy-2e/pages/29-4-the-cosmic-microwave-background"
      ],
      [
        "NASA · Big Bang and the Evolution of the Universe",
        "https://science.nasa.gov/astrophysics/programs/physics-of-the-cosmos/big-bang-and-the-evolution-of-the-universe/"
      ],
      [
        "NASA LAMBDA · FIRAS overview",
        "https://lambda.gsfc.nasa.gov/product/cobe/firas_overview.html"
      ],
      [
        "NASA LAMBDA · CMB and Radio Monopole Spectrum",
        "https://lambda.gsfc.nasa.gov/resources/lambda_graphics/cmb_monopole.html"
      ]
    ],
    [
      [
        "NASA · COBE Science",
        "https://science.nasa.gov/mission/cobe/science/"
      ],
      [
        "ESA · Planck and the cosmic microwave background",
        "https://www.esa.int/media/planck-and-the-cosmic-microwave-background"
      ],
      [
        "OpenStax · The Cosmic Microwave Background",
        "https://openstax.org/books/astronomy-2e/pages/29-4-the-cosmic-microwave-background"
      ],
      [
        "NASA LAMBDA · FIRAS overview",
        "https://lambda.gsfc.nasa.gov/product/cobe/firas_overview.html"
      ],
      [
        "NASA LAMBDA · CMB and Radio Monopole Spectrum",
        "https://lambda.gsfc.nasa.gov/resources/lambda_graphics/cmb_monopole.html"
      ]
    ],
    [
      [
        "OpenStax · The Beginning of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-3-the-beginning-of-the-universe"
      ]
    ],
    [
      [
        "OpenStax · The Beginning of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-3-the-beginning-of-the-universe"
      ],
      [
        "Fields · The Primordial Lithium Problem",
        "https://www.annualreviews.org/content/journals/10.1146/annurev-nucl-102010-130445"
      ],
      [
        "Cooke та ін. · Primordial deuterium",
        "https://doi.org/10.3847/0004-637X/830/2/148"
      ],
      [
        "Cooke · Precision cosmology with the lightest elements (2026)",
        "https://doi.org/10.1007/s10509-026-04551-x"
      ]
    ],
    [
      [
        "OpenStax · The Expanding Universe",
        "https://openstax.org/books/astronomy-2e/pages/26-5-the-expanding-universe"
      ],
      [
        "NASA · COBE Science",
        "https://science.nasa.gov/mission/cobe/science/"
      ],
      [
        "OpenStax · The Beginning of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-3-the-beginning-of-the-universe"
      ],
      [
        "OpenStax · A Model of the Universe",
        "https://openstax.org/books/astronomy-2e/pages/29-2-a-model-of-the-universe"
      ]
    ]
  ],
  "labHint": "У лабораторіях порівняй z, нахил H₀, форму спектра та масову частку гелію. Запиши, що є даними, а що навчальним припущенням.",
  "summary": [
    "Три лінії даних підтримують гарячу історію Всесвіту.",
    "z вимірюють зі спектрів; v≈cz застосовують лише для малого |z|.",
    "Для малих відстаней v≈H₀d із розкидом від власних рухів.",
    "CMB має майже тепловий спектр близько 2,725 K.",
    "Малі неоднорідності CMB вимірюють після обробки переднього плану.",
    "He-4: приблизно 25% первинної баріонної маси, не кількості ядер.",
    "D/H обмежує баріонну густину; Li-7 залишається проблемою.",
    "Модель не встановлює абсолютний початок."
  ],
  "glossary": [
    [
      "Червоне зміщення (redshift)",
      "Відносна зміна довжини хвилі z."
    ],
    [
      "Спектральна лінія",
      "Характерна довжина хвилі переходу атома чи йона."
    ],
    [
      "Власна швидкість",
      "Рух відносно локального космологічного потоку."
    ],
    [
      "Стала Габбла H₀",
      "Сучасний темп розширення у км/с/Мпк."
    ],
    [
      "CMB",
      "Космічне мікрохвильове фонове випромінювання."
    ],
    [
      "Чорне тіло",
      "Ідеалізоване тіло, що повністю поглинає падаюче випромінювання; його рівноважний спектр залежить лише від температури."
    ],
    [
      "Анізотропія",
      "Залежність виміряної величини від напрямку."
    ],
    [
      "Передній план",
      "Сигнал ближчих джерел, який треба відокремити."
    ],
    [
      "BBN",
      "Первинний нуклеосинтез."
    ],
    [
      "Баріони",
      "Зокрема протони й нейтрони, з яких складаються ядра."
    ],
    [
      "D/H",
      "Кількісне співвідношення дейтерію до водню."
    ],
    [
      "Металічність",
      "В астрономії частка елементів важчих за гелій."
    ],
    [
      "Систематична похибка",
      "Зміщення результату, яке може не зникати з більшою вибіркою."
    ]
  ],
  "glossarySearch": true,
  "practice": [
    [
      "Спектральний протокол",
      "λлаб=500 нм, λспост=510 нм. Знайди z та v у наближенні малого z.",
      "z=0,02; v≈5996 км/с."
    ],
    [
      "Діаграма",
      "Галактика на 50 Мпк. H₀=70; передбач v.",
      "3500 км/с без власного руху."
    ],
    [
      "Нахил",
      "Чому не слід оцінювати H₀ за єдиною близькою галактикою?",
      "Власний рух і похибки можуть домінувати."
    ],
    [
      "Спектр CMB",
      "Що показує збіг кривої Bν з тепловою моделлю?",
      "Теплову історію; не зображення початкової миті."
    ],
    [
      "Масова частка",
      "75 H-1 та 25 He-4. Знайди Y.",
      "100/175≈57,1%, не 25%."
    ],
    [
      "Похибка",
      "Навчальні Y=0,25±0,01; чи узгоджено 0,27?",
      "Ні, поза заданим інтервалом; це не повний статистичний тест."
    ],
    [
      "Першоджерело",
      "Відкрий NASA LAMBDA FIRAS і порівняй його оцінку температури з опорною кривою лабораторії. Потім відкрий карту ESA. Які осі/величини різняться?",
      "Спектр: частота та інтенсивність; карта: напрямки та відносні температурні відхилення. Опорна крива — округлена модель, а не сирі дані."
    ],
    [
      "Межі",
      "Що лишається невирішеним навіть за трьох доказів?",
      "Наприклад, літієва проблема, механізм інфляції або абсолютний початок."
    ]
  ],
  "sources": [
    [
      "OpenStax · The Expanding Universe",
      "https://openstax.org/books/astronomy-2e/pages/26-5-the-expanding-universe",
      "Спектри, незалежні відстані та діаграма Габбла–Леметра."
    ],
    [
      "NASA · COBE Science",
      "https://science.nasa.gov/mission/cobe/science/",
      "FIRAS, DMR, тепловий спектр і температурні неоднорідності."
    ],
    [
      "ESA · Planck and the cosmic microwave background",
      "https://www.esa.int/media/planck-and-the-cosmic-microwave-background",
      "Справжня карта температурних неоднорідностей, пояснення умовних кольорів."
    ],
    [
      "OpenStax · The Cosmic Microwave Background",
      "https://openstax.org/books/astronomy-2e/pages/29-4-the-cosmic-microwave-background",
      "Фізика реліктового випромінювання та параметри моделі."
    ],
    [
      "OpenStax · The Beginning of the Universe",
      "https://openstax.org/books/astronomy-2e/pages/29-3-the-beginning-of-the-universe",
      "Первинний нуклеосинтез і роль дейтерію."
    ],
    [
      "NASA · Webb Telescope & The Big Bang",
      "https://science.nasa.gov/mission/webb/big-bang-q-and-a/",
      "Межі електромагнітних спостережень і космічні місії."
    ],
    [
      "NASA · Big Bang and the Evolution of the Universe",
      "https://science.nasa.gov/astrophysics/programs/physics-of-the-cosmos/big-bang-and-the-evolution-of-the-universe/",
      "Розширення та охолодження реліктового випромінювання."
    ],
    [
      "Fields · The Primordial Lithium Problem",
      "https://www.annualreviews.org/content/journals/10.1146/annurev-nucl-102010-130445",
      "Огляд невідповідності літію."
    ],
    [
      "Cooke та ін. · Primordial deuterium",
      "https://doi.org/10.3847/0004-637X/830/2/148",
      "Приклад вимірювання D/H у бідному на метали газі."
    ],
    [
      "OpenStax · A Model of the Universe",
      "https://openstax.org/books/astronomy-2e/pages/29-2-a-model-of-the-universe",
      "Спільна космологічна модель та межі інтерпретації."
    ],
    [
      "NASA LAMBDA · FIRAS overview",
      "https://lambda.gsfc.nasa.gov/product/cobe/firas_overview.html",
      "Температура й форма спектра за вимірюваннями FIRAS."
    ],
    [
      "NASA LAMBDA · CMB and Radio Monopole Spectrum",
      "https://lambda.gsfc.nasa.gov/resources/lambda_graphics/cmb_monopole.html",
      "Графік реальних вимірювань і модельної кривої; оцінка температури Fixsen (2009)."
    ],
    [
      "Cooke · Precision cosmology with the lightest elements (2026)",
      "https://doi.org/10.1007/s10509-026-04551-x",
      "Сучасний огляд методу вимірювань дейтерію та космологічних обмежень."
    ]
  ],
  "storyGames": [
    {
      "kind": "match",
      "title": "Три докази",
      "prompt": "Зістав спостереження з виміряною величиною.",
      "pairs": [
        [
          "Галактики",
          "спектральні зміщення й відстані"
        ],
        [
          "CMB",
          "частотний спектр і карта неба"
        ],
        [
          "Первинний газ",
          "співвідношення легких елементів"
        ]
      ],
      "why": "Методи перевіряють різні фізичні процеси."
    }
  ],
  "shuffleQuiz": true,
  "quiz": [
    [
      "Що безпосередньо визначають із впізнаних спектральних ліній?",
      [
        "Червоне зміщення z",
        "Абсолютний вік Всесвіту",
        "Масу всіх галактик"
      ],
      0,
      "z — відносна зміна довжини хвилі."
    ],
    [
      "λлаб=500 нм, λспост=510 нм. Яке z?",
      [
        "0,2",
        "0,02",
        "2"
      ],
      1,
      "(510−500)/500=0,02."
    ],
    [
      "За H₀=70 і d=100 Мпк очікуємо:",
      [
        "70 км/с",
        "700 км/с",
        "7000 км/с"
      ],
      2,
      "У наближенні v=H₀d."
    ],
    [
      "Що може викликати розкид близьких галактик?",
      [
        "Власні рухи",
        "Відсутність спектрів у всіх галактик",
        "Тільки темна енергія"
      ],
      0,
      "Власні швидкості й похибки вимірювань."
    ],
    [
      "Приблизна середня температура CMB:",
      [
        "3000 K",
        "2,725 K",
        "273 K"
      ],
      1,
      "2,725 K сьогодні; 3000 K приблизно під час рекомбінації."
    ],
    [
      "Що вимірював COBE/FIRAS?",
      [
        "Хімічний склад Сонця",
        "Кількість усіх зір",
        "Спектр CMB"
      ],
      2,
      "FIRAS встановив близькість до чорного тіла."
    ],
    [
      "Кольори очищеної карти CMB передають:",
      [
        "Малі температурні відмінності",
        "Реальні видимі кольори зір",
        "Край Всесвіту"
      ],
      0,
      "Умовні кольори відображають анізотропії."
    ],
    [
      "92 H-1 і 8 He-4: масова частка He приблизно:",
      [
        "8%",
        "25,8%",
        "50%"
      ],
      1,
      "32/(92+32)≈0,258."
    ],
    [
      "Яка відома проблема стандартного BBN?",
      [
        "Відсутність водню",
        "Неможливість виміряти спектри",
        "Розбіжність літію-7"
      ],
      2,
      "Літій не слід приховувати."
    ],
    [
      "Який висновок виправданий?",
      [
        "Три лінії даних підтримують гаряче минуле",
        "Встановлено причину абсолютного початку",
        "Виміряно кожну мить до рекомбінації"
      ],
      0,
      "Докази сильні, але межі моделі лишаються."
    ]
  ],
  "storyVisuals": {
    "0": {
      "title": "Три лінії перевірки",
      "center": "ДОКАЗИ",
      "nodes": [
        [
          "ГАЛАКТИКИ",
          "розширення"
        ],
        [
          "CMB",
          "теплове минуле"
        ],
        [
          "ЯДРА",
          "ядерні реакції"
        ]
      ],
      "note": "Різні спостереження, спільна модель."
    },
    "4": {
      "title": "Три шари мікрохвильового неба",
      "center": "СИГНАЛ",
      "nodes": [
        [
          "ПЕРЕДНІЙ ПЛАН",
          "пил і газ"
        ],
        [
          "ДИПОЛЬ",
          "рух"
        ],
        [
          "CMB",
          "первинні зміни"
        ]
      ],
      "note": "Спрощена схема розділення сигналів."
    },
    "5": {
      "title": "Один гелій, чотири нуклони",
      "center": "МАСА",
      "nodes": [
        [
          "H-1",
          "1 нуклон"
        ],
        [
          "He-4",
          "4 нуклони"
        ],
        [
          "Y",
          "масова частка"
        ]
      ],
      "note": "Маси наближено пропорційні числу нуклонів."
    }
  },
  "finalCase": {
    "title": "Фінальна місія · Вердикт космічного детектива",
    "document": "Редакція отримала три різні набори даних. Підготуй короткий висновок, не перебільшуючи їхньої сили. Це тренувальний звіт, а не формальний іспит або підсумкова робота всього модуля.",
    "tasks": [
      [
        "Досьє А",
        "Знайди нахил за п’ятьма навчальними парами у лабораторії. Поясни, чому v/d однієї галактики недостатньо.",
        "Оцінка через початок координат: близько 69,91 км/с/Мпк. Власні рухи та похибки створюють розкид; це не реальна оцінка H₀."
      ],
      [
        "Досьє Б",
        "Поясни, чим відрізняються спектр і карта CMB.",
        "Спектр — інтенсивність за частотою; карта — зміни температури за напрямком."
      ],
      [
        "Досьє В",
        "Поясни, чому 25% гелію за масою не означає 25% ядер.",
        "Ядро He-4 має близько чотирьох мас ядра H-1."
      ],
      [
        "Висновок",
        "Склади 5–7 речень: три вимірювання, три інтерпретації, одна межа. Познач, де реальні дані, де умовні числа.",
        "Критерії самоперевірки: усі три докази; коректні одиниці; відокремлені дані й модель; хоча б одна невизначеність; посилання на джерело. Не вигадуй точності."
      ]
    ]
  },
  "projectNote": "Збережи три досьє та власний вердикт для підсумкової дослідницької роботи модуля 1. Вона буде окремою активністю, не дублюватиме цей тест.",
  "closing": {
    "title": "Справа трьох доказів розкрита",
    "points": [
      "Умієш пояснювати три лінії даних і їхні межі.",
      "Збережи звіт для підсумкової роботи модуля."
    ],
    "nextTitle": "Підсумкова робота першого модуля (готується)",
    "moduleHref": "#originals/module/cosmos/birth"
  },
  "closingNote": "Три заняття утворюють один маршрут: масштаби → модель → докази. Підсумкова модульна робота ще готується."
});
})();
