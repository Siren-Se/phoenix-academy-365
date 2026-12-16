/* Isolated candidate verification. No production requests, sessions, or user data.
 * Run: node tests/day-015-candidate.cjs (Playwright Chromium installed).
 * PHOENIX_BROWSER=webkit selects WebKit. Uses production CSS with isolated state.
 * Set PHOENIX_CHROMIUM_EXECUTABLE to a trusted local executable if needed. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const engine=process.env.PHOENIX_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium&&process.env.PHOENIX_CHROMIUM_EXECUTABLE?{executablePath:process.env.PHOENIX_CHROMIUM_EXECUTABLE}:{});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.abort());
  const production=fs.readFileSync(path.join(root,'index.html'),'utf8'),styles=production.match(/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/g);
  assert(styles?.length,'Missing production styles');
  await page.setContent('<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+styles.join('\n')+'</head><body><main><section id="moduleLesson"><div id="moduleRoot"></div></section></main></body></html>');
  for(const file of ['lesson-standard.js','lesson-engine.js','lesson-015.js'])await page.addScriptTag({path:path.join(root,file)});
  await page.evaluate(()=>{
   const state={stage:1,best:0,done:false};const r=document.getElementById('moduleRoot');
   window.__day15={state,go:null};
   const ctx={state:()=>state,category:()=> 'Психологія',title:()=> 'Темперамент',favorite:()=>false,toggle(){},catalog(){},go(id,n){state.stage=n;window.PhoenixLessons.show(r,id,ctx,n)},draft(){},account:()=>false,note(){},pending:()=>false,exam(id,score,answers){state.lastScore=score;state.best=Math.max(state.best,score);state.done=state.best>=7;window.PhoenixLessonStandard.remember(id,answers,score);return true},profile(){}};
   window.__day15.go=n=>ctx.go(15,n);ctx.go(15,1);
  });
  const meta=await page.evaluate(()=>{const m=PhoenixLessons.get(15),s=PhoenixLessonStandard.get(15);return {stages:m.stages.length,quiz:m.quiz.map(q=>({correct:q.correct,options:q.options,explanation:q.explanation})),goals:s.goals.length,glossary:s.glossary.length,sources:s.reading.map(x=>x[1])}});
  assert.equal(meta.stages,6);assert.equal(meta.quiz.length,10);assert.equal(meta.goals,6);assert.equal(meta.glossary,18);assert.equal(meta.sources.length,13);
  assert.equal(new Set(meta.sources).size,13);assert(meta.sources.every(s=>s.startsWith('https://')));
  assert(meta.quiz.every(q=>q.options.length===4&&new Set(q.options).size===4&&q.correct>=0&&q.correct<4&&q.explanation));
  const key=meta.quiz.map(q=>q.correct);assert.deepEqual(key,[1,2,0,3,1,2,3,0,2,1]);
  const go=n=>page.evaluate(n=>window.__day15.go(n),n);
  const b=name=>page.getByRole('button',{name,exact:true});
  const contains=async text=>assert(await page.getByText(text,{exact:true}).count()>0,text);
  for(let i=1;i<=8;i++){await go(i);assert(await page.locator('main').innerText());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow in stage '+i)}
  await go(3);
  for(const name of ['Сангвінічний','Холеричний','Флегматичний','Меланхолічний']){await b(name).click();assert.equal(await b(name).getAttribute('aria-pressed'),'true');await contains('Історична асоціація, не сучасне пояснення поведінки.')}
  for(const name of ['Активність','Регулярність','Реакція на новизну','Адаптивність','Поріг','Інтенсивність','Переважний настрій','Відволікання','Стійкість уваги']){await b(name).click();assert.equal(await b(name).getAttribute('aria-pressed'),'true')}
  for(const name of ['Негативна афективність','Екстраверсійність / surgency','Довільний контроль','Орієнтувальна чутливість']){await b(name).click();assert.equal(await b(name).getAttribute('aria-pressed'),'true')}
  await go(4);
  const readCurves=async()=>{const label=await page.locator('svg[role="img"]').getAttribute('aria-label');return label.split('; ').map((part,i)=>part.split(i===0?'А: ':i===1?'Б: ':'В: ')[1].split(', ').map(Number))};
  const first=a=>a.findIndex(v=>v>0),last=a=>a.reduce((j,v,k)=>v>0?k:j,-1),peak=a=>Math.max(...a);
  for(const stimulus of [1,3,6,8]){
   await b('Стимул: '+stimulus).click();
   const a=await readCurves();assert(a.every(x=>x.length===11&&x.every(v=>v>=0&&v<=8)));
   if(stimulus===1)assert(a.every(x=>x.every(v=>v===0)));
   if(stimulus===3){assert(peak(a[0])>0&&peak(a[1])>0&&peak(a[2])===0)}
   if(stimulus>=6){assert(first(a[0])<first(a[1]));assert.equal(peak(a[0]),peak(a[1]));assert(last(a[0])<last(a[1]));assert(peak(a[2])>0)}
   await b('Підготовка: вимкнена').click();const c=await readCurves();for(let i=0;i<3;i++){assert.equal(first(c[i]),first(a[i]));assert.equal(peak(c[i]),peak(a[i]));assert(last(c[i])<=last(a[i]))}
   await b('Підготовка: увімкнена').click();assert.deepEqual(await readCurves(),a);
  }
  // Deep inquiry and all regulatory tabs are available.
  for(const name of ['Перемикання уваги','Гальмування','Активація']){await b(name).click();assert.equal(await b(name).getAttribute('aria-pressed'),'true')}
  assert(!(await b('Наступний прогноз').isEnabled()));await b('А і Б').click();await contains('Прогноз збігся. А і Б мають поріг 2, а В — 5.');await b('Наступний прогноз').click();await b('А і В').click();await b('Наступний прогноз').click();await b('Скорочує спад, не змінюючи пік і початок').click();await b('Підсумок прогнозів').click();await contains('Збіглися перші прогнози: 2/3. Це навчальна вправа, не іспит і не тест особистості.');
  await b('Зробити нові прогнози').click();assert(!(await b('Наступний прогноз').isEnabled()));
  await contains('Відкрито джерел: 1/3');await b('Самозвіт Іви').click();await b('Повторний візит').click();await contains('Відкрито джерел: 3/3');await b('Шум міг вплинути на поведінку; потрібні зіставні умови та зворотний зв’язок').click();
  await page.getByText('Додатково · Дослідницькі межі',{exact:true}).click();
  assert(await page.getByText('Що потрібно врахувати, коли частина учасників вибула?',{exact:true}).isVisible());
  await go(5);
  await contains('Використано: 0/5 · залишок: 5');
  await b('Тихий маршрут · 2').click();await b('Попередня карта · 1').click();await b('Активна майстерня · 2').click();
  await contains('Використано: 5/5 · залишок: 0');assert(!(await b('Пункт перепочинку · 1').isEnabled()));await contains('Лев: доступні 0 із 2 зазначених варіантів.');
  await b('Активна майстерня · 2').click();await b('Гнучкі формати · 2').click();await contains('Використано: 5/5 · залишок: 0');await contains('У кожного є хоча б один заявлений маршрут участі. Перевір компроміси; це не гарантія задоволеності.');
  await b('Один спільний гучний маршрут · 0').click();await contains('Використано: 0/5 · залишок: 5');await contains('Марк: доступні 1 із 2 зазначених варіантів.');assert.equal(await b('Тихий маршрут · 2').getAttribute('aria-pressed'),'false');
  await b('Пункт перепочинку · 1').click();await contains('Використано: 1/5 · залишок: 4');assert.equal(await b('Один спільний гучний маршрут · 0').getAttribute('aria-pressed'),'false');
  await b('Очистити план').click();await contains('Використано: 0/5 · залишок: 5');
  // Visit every budget-respecting subset of the five non-exclusive options.
  const costs=[2,1,2,1,2],names=['Тихий маршрут · 2','Попередня карта · 1','Активна майстерня · 2','Пункт перепочинку · 1','Гнучкі формати · 2'];
  const features=['quiet','predict','active','rest','flex'],needs=[['quiet','rest'],['active','flex'],['predict','flex'],['rest','flex']],residents=['Іва','Марк','Міра','Лев'];let cases=0;
  const conditions=['Звичайний день','Тихий маршрут недоступний','Пункт перепочинку недоступний','Гнучкі формати недоступні'],blocked=[null,'quiet','rest','flex'];let conditionCases=0;
  for(let mask=0;mask<32;mask++){const ids=costs.map((_,i)=>i).filter(i=>mask&(1<<i));const cost=ids.reduce((n,i)=>n+costs[i],0);if(cost>5)continue;await b('Очистити план').click();for(const i of ids)await b(names[i]).click();await contains('Використано: '+cost+'/5 · залишок: '+(5-cost));for(let k=0;k<4;k++){await b(conditions[k]).click();const available=needs.map(ns=>ns.filter(f=>f!==blocked[k]&&ids.some(i=>features[i]===f)).length),base=needs.map(ns=>ns.filter(f=>ids.some(i=>features[i]===f)).length);for(let j=0;j<4;j++)await contains(residents[j]+': доступні '+available[j]+' із 2 зазначених варіантів.');await contains('Мають хоча б один заявлений маршрут: '+available.filter(n=>n>0).length+'/4'+(k?' · у звичайний день: '+base.filter(n=>n>0).length+'/4':''));conditionCases++}cases++}
  await page.getByText('Самостійна задача · Без варіантів відповіді',{exact:true}).click();
  const response=page.getByRole('textbox',{name:'Самостійна відповідь: схема реакції'});assert(!(await b('Відкрити зразок розв’язання').isEnabled()));await response.fill('2, 5, 3, 5');await b('Відкрити зразок розв’язання').click();assert(await response.evaluate(e=>e.readOnly));await b('Очистити відповідь').click();assert.equal(await response.inputValue(),'');assert(!(await b('Відкрити зразок розв’язання').isEnabled()));
  await go(6);assert(await page.getByText('Словник термінів · 18',{exact:true}).isVisible());assert(await page.getByText('Додаткове читання',{exact:true}).isVisible());
  // Test authentic shared engine grading with a local synthetic state only.
  async function exam(correctCount){
   await go(7);for(let i=0;i<10;i++){const q=meta.quiz[i];const index=i<correctCount?q.correct:(q.correct+1)%4;await b(q.options[index]).click();await b(i===9?'Завершити іспит':'Наступне запитання').click()}
   return page.evaluate(()=>({...window.__day15.state}));
  }
  let result=await exam(6);assert.equal(result.lastScore,6);assert.equal(result.done,false);
  await b('Повторити іспит').click();result=await exam(7);assert.equal(result.lastScore,7);assert(result.done);assert.equal(result.best,7);
  await b('Повторити іспит').click();result=await exam(10);assert.equal(result.lastScore,10);assert.equal(result.best,10);
  await b('Повторити іспит').click();result=await exam(0);assert.equal(result.lastScore,0);assert.equal(result.best,10);assert(result.done);
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(engine.name()+' PASS: eight lesson stages; 17 atlas selections; 8 curve configurations; '+cases+' valid spatial designs, '+conditionCases+' condition cases; forecast, source comparison, independent response; four shared-engine exam attempts (6/7/10/0); zero page errors; narrow viewport.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
