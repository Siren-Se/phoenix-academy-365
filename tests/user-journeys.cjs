/* Real browser journeys against repository files and synthetic in-browser API only. */
const {chromium,webkit}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),fixture=fs.readFileSync(path.join(__dirname,'fixtures/synthetic-auth.mjs'),'utf8');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',guest='Synthetic guest notebook',member='Synthetic account notebook';
let serverUnavailable=false;
const server=http.createServer((req,res)=>{if(serverUnavailable){res.writeHead(503,{'Cache-Control':'no-store'}).end('Synthetic network outage');return}const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
async function run(){await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,failures=[];
 async function setup(browser,worker){const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:worker?'allow':'block',acceptDownloads:true,reducedMotion:'reduce'});await context.route('**/*',r=>{const u=r.request().url();if(u.startsWith(base+'/'))return r.continue();if(u.startsWith('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@')&&u.endsWith('/+esm'))return r.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:fixture});return r.abort()});return context}
 async function scenario(name,fn){try{await fn();console.log('PASS '+name)}catch(e){failures.push(name+': '+e.stack);console.error('FAIL '+name+' '+e.stack)}}
 async function go(page,hash,id){await page.goto(base+'/#'+hash,{waitUntil:'domcontentloaded'});await page.locator(id).waitFor({state:'visible'});await page.waitForFunction(()=>document.getElementById('lesson').inert===false)}
 async function status(page,selector,pattern){await page.waitForFunction(({selector,source})=>new RegExp(source).test(document.querySelector(selector)?.textContent||''),{selector,source:pattern.source})}
 async function guestNote(page,value){await go(page,'lesson','#lesson');await page.locator('[data-tab="application"]').click();await page.locator('#reflection').fill(value)}
 async function downloaded(page,id){const event=page.waitForEvent('download');await page.locator(id).click();const file=await event;const stream=await file.createReadStream();let body='';for await(const chunk of stream)body+=chunk.toString();return JSON.parse(body)}
 async function practiceFlow(page,scope){
  const root=page.locator(scope+' [data-independent-practice]');
  await root.locator('summary').click();
  const area=root.locator('textarea');
  const reveal=root.getByRole('button',{name:'Відкрити критерії та зразок',exact:true});
  assert(await reveal.isDisabled(),'Cannot reveal without independent response');
  await area.fill('   ');assert(await reveal.isDisabled(),'Whitespace is not a response');
  await area.fill('Synthetic independent practice');await reveal.click();
  assert(await area.evaluate(e=>e.readOnly),'Answer locked for comparison');
  const checks=root.locator('input[type="checkbox"]');assert.equal(await checks.count(),4);
  for(let i=0;i<4;i++)await checks.nth(i).check();
  await root.getByText('За твоєю самооцінкою: 4 / 4 критеріїв.',{exact:true}).waitFor({state:'visible'});
  await root.getByRole('button',{name:'Поглиблений рівень',exact:true}).click();
  assert.equal(await area.inputValue(),'');assert(await reveal.isDisabled(),'Level change resets answer');
  await area.fill('Synthetic transient text');
 }
 async function guestFlow(browser){const c=await setup(browser,false);try{const p=await c.newPage();await guestNote(p,guest);await practiceFlow(p,'#mbtiIndependentPractice');await go(p,'originals','#originals');assert.equal(await p.locator('#mbtiIndependentPractice [data-independent-practice]').count(),0);await guestNote(p,guest);await p.locator('#saveLesson').click();assert.equal(await p.locator('#saveLesson').getAttribute('aria-pressed'),'true');await p.reload();await p.locator('#reflection').waitFor({state:'visible'});assert.equal(await p.locator('#reflection').inputValue(),guest);assert.equal(await p.locator('#saveLesson').getAttribute('aria-pressed'),'true');await go(p,'original-cosmos/birth/big-bang','#originalLesson');await p.getByRole('button',{name:'Позначити блок опрацьованим',exact:true}).click();await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportGuestData');assert.equal(data.scope,'guest-device');assert.equal(data.learning.reflection,guest);assert(data.learning.favorites.includes(1));assert(JSON.stringify(data.original_progress).includes('cosmos/birth/big-bang'),'Author course export');assert(!JSON.stringify(data).includes('access_token'));p.once('dialog',d=>d.dismiss());await p.locator('#clearGuestData').click();assert.equal((await downloaded(p,'#exportGuestData')).learning.reflection,guest);p.once('dialog',d=>d.accept());await p.locator('#clearGuestData').click();await status(p,'#dataStatus',/Гостьові дані очищено/);await guestNote(p,'');assert.equal(await p.locator('#saveLesson').getAttribute('aria-pressed'),'false');await p.reload();assert.equal(await p.locator('#reflection').inputValue(),'');await go(p,'weekPractice','#weekPractice');await status(p,'#weekPracticeRoot',/Зараховано 0 із 7 занять/);await go(p,'admin','#admin');assert.equal(await p.locator('#ownerContent').isVisible(),false);await go(p,'privacy','#privacy');assert.equal(await p.locator('#trafficToggle').textContent(),'Увімкнути аналітику');await p.locator('#trafficToggle').click();await status(p,'#trafficChoiceStatus',/Аналітику дозволено/);await p.locator('#trafficToggle').click();await status(p,'#trafficChoiceStatus',/Аналітику вимкнено/);await p.reload();await status(p,'#trafficChoiceStatus',/Аналітику вимкнено/);if(await p.locator('#basicTrafficToggle').isEnabled()){await p.locator('#basicTrafficToggle').click();await status(p,'#basicTrafficChoice',/лічильники вимкнено/);await p.reload();await status(p,'#basicTrafficChoice',/лічильники вимкнено/)} }finally{await c.close()}}
 async function accountFlow(browser){const c=await setup(browser,false);try{const p=await c.newPage();await guestNote(p,guest);await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);await p.locator('#ownerEntry').waitFor({state:'visible'});await p.locator('#ownerEntry').click();await status(p,'#ownerStatus',/Доступ власниці підтверджено/);await status(p,'#ownerWeekRows',/Synthetic learner/);await status(p,'#ownerWeekRows',/Маяк: 3\/7/);assert(!((await p.locator('#ownerWeekRows').textContent()).includes('Synthetic awaiting')));await p.locator('#ownerWeekFilter').selectOption('week');await status(p,'#ownerWeekRows',/Synthetic awaiting/);await p.locator('#ownerWeekFilter').selectOption('all');await status(p,'#ownerWeekStatus',/Показано 2 із 2/);await status(p,'#basicTrafficMetrics',/Гостьові перегляди/);await status(p,'#trafficMetrics',/Гостьові браузери/);assert.equal(await p.locator('#deleteControls').evaluate(e=>e.hidden),true,'Owner self-delete disabled');await go(p,'lesson','#lesson');await p.locator('[data-tab="application"]').click();assert.equal(await p.locator('#reflection').inputValue(),'','Guest note must not import');await p.locator('#reflection').fill(member);await p.locator('#saveReflection').click();await status(p,'#reflectionStatus',/Збережено в акаунті/);await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);await p.reload();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);await p.locator('[data-tab="application"]').click();assert.equal(await p.locator('#reflection').inputValue(),member,'Session and saved note survive reload');await go(p,'privacy','#privacy');const exported=await downloaded(p,'#exportGuestData');assert.equal(exported.learning.reflection,guest);assert(!JSON.stringify(exported).includes(member));await p.evaluate(({A,B})=>{const w=(k,v)=>localStorage.setItem('__phoenix_test_rows_'+k,JSON.stringify(v)),stamp='2026-12-03T08:00:00Z';w('academy_practice_results',[{user_id:A,week:1,score:7,completed_at:stamp},{user_id:B,week:1,score:3,completed_at:stamp}]);w('original_progress',[{user_id:A,lesson_key:'cosmos/birth/scale',version:'1.2',stage:3,marks:15,revision:2},{user_id:B,lesson_key:'cosmos/birth/scale',version:'1.2',stage:1,marks:1,revision:1}]);w('yoga_foundation',[{user_id:A,intro_marks:255,limbs_marks:255,modern_marks:255,best:6,last_score:5,project:15,first_earned:'2026-12-03',revision:1}])},{A,B});const accountExport=await downloaded(p,'#exportLearning');assert.equal(accountExport.export_version,3);assert.equal(accountExport.crossroads_result,null);assert.equal(accountExport.crossroads_draft,null);assert.equal(accountExport.notes[0].reflection,member);assert.equal(accountExport.original_progress[0].marks,15);assert.deepEqual(accountExport.practice_results,[{week:1,score:7,completed_at:'2026-12-03T08:00:00Z'}]);assert.equal(accountExport.yoga_foundation.best,6);assert(!JSON.stringify(accountExport).includes(guest));assert(!JSON.stringify(accountExport).includes(B));await p.evaluate(()=>window.__journey.failYogaExport=true);let unexpected=0;const onDownload=()=>unexpected++;p.on('download',onDownload);await p.locator('#exportLearning').click();await status(p,'#dataStatus',/Не вдалося експортувати дані/);assert.equal(unexpected,0,'Failed section must not yield incomplete file');p.off('download',onDownload);await p.evaluate(()=>window.__journey.failYogaExport=false);assert.equal((await downloaded(p,'#exportLearning')).yoga_foundation.best,6);await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);await go(p,'lesson','#lesson');await p.locator('[data-tab="application"]').click();assert.equal(await p.locator('#reflection').inputValue(),guest,'Guest state restored');await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);await go(p,'admin','#admin');await status(p,'#ownerStatus',/лише власниці/);assert.equal(await p.locator('#ownerContent').isVisible(),false);assert.equal(await p.locator('#ownerMetrics').count(),1);assert.equal(await p.locator('#ownerWeekRows').textContent(),'');assert.equal(await p.locator('#ownerWeekCounts').textContent(),'');assert.equal(await p.locator('#ownerMetrics').textContent(),'');await go(p,'privacy','#privacy');const otherExport=await downloaded(p,'#exportLearning');assert.equal(otherExport.yoga_foundation,null);assert.equal(otherExport.practice_results[0].score,3);assert.equal(otherExport.original_progress[0].marks,1);assert(!JSON.stringify(otherExport).includes(member));assert(!JSON.stringify(otherExport).includes(A));await go(p,'lesson','#lesson');await p.locator('[data-tab="application"]').click();assert.equal(await p.locator('#reflection').inputValue(),'','Other account cannot see owner note');await p.evaluate(()=>window.__journey.offline=true);await p.locator('#reflection').fill('Synthetic retry');await p.locator('#saveReflection').click();await p.locator('#syncBanner').waitFor({state:'visible'});await p.evaluate(()=>window.__journey.offline=false);await p.evaluate(()=>window.dispatchEvent(new Event('online')));await status(p,'#reflectionStatus',/Збережено в акаунті/);await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);await p.evaluate(()=>window.__journey.failReads=true);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/Зміни заблоковано/);assert.equal(await p.locator('#lesson').evaluate(e=>e.inert),true);await p.evaluate(()=>window.__journey.failReads=false);await p.locator('#retrySync').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);assert.equal(await p.locator('#lesson').evaluate(e=>e.inert),false)}finally{await c.close()}}
 async function dialogueAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-009','#moduleLesson');await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[2,0,3,1,2,3,0,1,3,0];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Діалог» ще закрита',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Мистецтво чути',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===9).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Мистецтво чути',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===9&&r.completed&&r.best_score===7),'Account export day 9');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-009','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Діалог» ще закрита',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-009','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Діалог» ще закрита',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function biologyAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-010','#moduleLesson');await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[1,2,1,0,3,2,1,3,0,2];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Біологія» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Картка навички «Декодер сигналів»',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===10).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Картка навички «Декодер сигналів»',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===10&&r.completed&&r.best_score===7),'Account export day 10');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-010','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Біологія» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-010','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Біологія» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function resourcesAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-011','#moduleLesson');await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByText('Додатково · Конструктор бюджету',{exact:true}).click();await p.locator('#budget011-income').fill('87654321');await p.getByRole('button',{name:'Показати заповнений шаблон',exact:true}).click();assert.equal(await p.evaluate(()=>JSON.stringify(window.__journey.events).includes('87654321')||Object.values(localStorage).some(s=>s.includes('87654321'))),false,'Private budget excluded from storage and account RPC');await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[1,2,0,3,1,2,0,3,1,2];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Ресурси» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Картка навички «Архітектор бюджету»',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===11).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Картка навички «Архітектор бюджету»',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===11&&r.completed&&r.best_score===7),'Account export day 11');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-011','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Ресурси» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-011','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Ресурси» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function historyAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-012','#moduleLesson');await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'𓂋 (рот)',exact:true}).click();await p.getByRole('button',{name:'𓈖 (вода)',exact:true}).click();await p.getByText(/Послідовність rn відновлено/).waitFor({state:'visible'});await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[1,2,0,3,1,2,0,3,1,2];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Минуле» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Картка навички «Хранитель історії»',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===12).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Картка навички «Хранитель історії»',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===12&&r.completed&&r.best_score===7),'Account export day 12');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-012','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Минуле» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-012','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Минуле» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function logicAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-013','#moduleLesson');await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'Зробити A порожньою',exact:true}).click();await p.getByText('Усі A є B: І',{exact:true}).waitFor({state:'visible'});await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[2,0,3,1,0,3,2,1,3,0];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Мислення» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Картка навички «Архітектор доказів»',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===13).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Картка навички «Архітектор доказів»',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===13&&r.completed&&r.best_score===7),'Account export day 13');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-013','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Мислення» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-013','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Мислення» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function democracyAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-014','#moduleLesson');await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'Два тури',exact:true}).click();await p.getByText('Другий тур: A 35 · B 65. Перемагає B.',{exact:true}).waitFor({state:'visible'});await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
 const key=[1,3,0,2,1,3,0,2,3,1];
 async function attempt(answers){for(const [i,x] of answers.entries()){await p.locator('#moduleRoot .options button').nth(x).click();await p.getByRole('button',{name:i===9?'Завершити іспит':'Наступне запитання',exact:true}).click()}}
 await attempt(key.map((x,i)=>i<6?x:(x+1)%4));
 await p.getByText('6 / 10',{exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 await p.getByText('Грань «Спільнота» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Повторити іспит',exact:true}).click();await attempt(key.map((x,i)=>i<7?x:(x+1)%4));
 await p.getByRole('heading',{name:'Картка навички «Архітектор спільних рішень»',exact:true}).waitFor({state:'visible'});await p.waitForFunction(()=>document.getElementById('syncBanner').hidden);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===14).best_score),7);
 await p.reload();await p.waitForFunction(()=>document.getElementById('moduleLesson').inert===false);
 await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByRole('heading',{name:'Картка навички «Архітектор спільних рішень»',exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const data=await downloaded(p,'#exportLearning');assert(data.progress.some(r=>r.lesson_id===14&&r.completed&&r.best_score===7),'Account export day 14');
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);
 await go(p,'lesson-014','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Спільнота» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'lesson-014','#moduleLesson');await p.getByRole('button',{name:'8. Результат',exact:true}).click();await p.getByText('Грань «Спільнота» відкриється після підтвердження зарахування.',{exact:true}).waitFor({state:'visible'});
 }finally{await c.close()}
 }
 async function crossroadsAccountFlow(browser){
 const c=await setup(browser,false);try{
 const p=await c.newPage();await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
 await go(p,'crossroads','#crossroads');await p.getByText(/Зараховано 0\/7 занять другого тижня/).waitFor({state:'visible'});
 // Seed synthetic credited lessons and a completed structured local draft; UI starts from restored plan.
 await p.evaluate(id=>{localStorage.setItem('__phoenix_test_rows_academy_progress',JSON.stringify(Array.from({length:7},(_,i)=>({user_id:id,lesson_id:8+i,stage:8,best_score:7,last_score:7,completed:true}))));localStorage.setItem('phoenix-crossroads-v1:account:'+id,JSON.stringify({version:1,answers:[1,2,0,1,2,0,1],hidden:[1,2,0],strategy:[0,0,0,0,0,0,2],contingency:true,phase:'final'}))},A);
 await p.reload();await p.getByRole('heading',{name:'Твій персональний звіт',exact:true}).waitFor({state:'visible'});await p.getByRole('button',{name:'Зарахувати місію в акаунті',exact:true}).click();await p.getByText('ВІДЗНАКА ЗАРАХОВАНА',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');const award=p.locator('#practiceAwardGrid .award-tile').filter({hasText:'Майстер семи перспектив'});await award.getByText('Отримано',{exact:true}).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const exportData=await downloaded(p,'#exportLearning');assert.equal(exportData.crossroads_result.completed,true);assert.equal(exportData.crossroads_result.reserve_today,25);assert.equal(exportData.crossroads_draft.phase,'final');assert.equal(exportData.export_version,3);assert.equal(exportData.crossroads_draft.notes,undefined);
 p.once('dialog',d=>d.accept());await p.locator('#clearCrossroadsDraft').click();await status(p,'#dataStatus',/Чернетку Перехрестя очищено/);assert.equal(await p.evaluate(id=>localStorage.getItem('phoenix-crossroads-v1:account:'+id),A),null);
 await go(p,'crossroads','#crossroads');await p.getByText(/Відзнаку «Майстер семи перспектив» вже зараховано/).waitFor({state:'visible'});await p.getByText('Докази: 0/7',{exact:true}).waitFor({state:'visible'});
 await go(p,'progress','#progress');await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);await p.locator('#practiceAwardGrid .award-tile').filter({hasText:'Майстер семи перспектив'}).getByText('Ще попереду',{exact:true}).waitFor({state:'visible'});
 await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);await go(p,'crossroads','#crossroads');await p.getByText(/Зараховано 0\/7 занять другого тижня/).waitFor({state:'visible'});
 await go(p,'privacy','#privacy');const second=await downloaded(p,'#exportLearning');assert.equal(second.crossroads_result,null);assert.equal(second.crossroads_draft,null);
 }finally{await c.close()}
 }
 // Explicit opt-in ONLY in the local synthetic browser harness.
 async function examV2Flow(browser){
  const c=await setup(browser,false);try{
   const p=await c.newPage();
   const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
   assert(source.includes('const EXAM_V2_ENABLED=false;'));
   const marker='<script src="pwa.js?v=151"></script><script>';
   assert.equal(source.split(marker).length,2);
   const staged=source.replace('const EXAM_V2_ENABLED=false;','const EXAM_V2_ENABLED=true;').replace(marker,'<script src="pwa.js?v=151"></script><script src="exam-v2-preview.js"></script><script>');
   await p.route('**/*',r=>r.request().resourceType()==='document'&&r.request().url().startsWith(base+'/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:staged}):r.fallback());
   await go(p,'progress','#progress');await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
   async function grade(scope,day){
    const exam=p.locator(scope);
    await exam.getByRole('button',{name:'Почати або продовжити',exact:true}).click();
    for(let i=0;i<10;i++){await exam.getByRole('button',{name:'Synthetic option 0',exact:true}).click();if(i<9)await exam.getByRole('button',{name:'Наступне',exact:true}).click()}
    await exam.getByRole('button',{name:'Перевірити та надіслати',exact:true}).click();
    await exam.getByRole('button',{name:'Надіслати всі відповіді',exact:true}).click();
    await exam.getByText('Прогрес акаунта оновлено.',{exact:true}).waitFor({state:'visible'});
    assert.equal(await p.evaluate(n=>JSON.parse(localStorage.getItem('__phoenix_test_rows_academy_progress')).find(r=>r.lesson_id===n).best_score,day),10);
    assert.equal(await p.evaluate(()=>window.__journey.events.filter(e=>e.name==='academy_submit_exam').length),0);
   }
   await go(p,'lesson','#lesson');await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
   await p.locator('[data-tab="quiz"]').click();await p.locator('#examV2One').getByRole('button',{name:'Почати або продовжити',exact:true}).waitFor({state:'visible'});assert(!await p.locator('#legacyExamOne').isVisible());
   await grade('#examV2One',1);
   await go(p,'lesson-009','#moduleLesson');await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
   await p.getByRole('button',{name:'7. Іспит',exact:true}).click();await grade('#moduleRoot',9);
   await p.getByRole('button',{name:'6. Конспект',exact:true}).click();
   await p.evaluate(()=>{window.__journey.v2StatusError=true});
   await p.getByRole('button',{name:'7. Іспит',exact:true}).click();
   await p.getByText(/Старий іспит не відкривається без підтвердження сервера/).waitFor({state:'visible'});
   assert.equal(await p.locator('#moduleRoot .options button').count(),0);
   await p.evaluate(()=>{window.__journey.v2StatusError=false;window.__journey.v2Mode='paused'});
   await p.getByRole('button',{name:'Повторити перевірку',exact:true}).click();
   await p.getByText(/Нові спроби тимчасово призупинено/).waitFor({state:'visible'});
   await p.evaluate(()=>{window.__journey.v2Mode='legacy'});
   await p.getByRole('button',{name:'Перевірити доступність',exact:true}).click();
   await p.locator('#moduleRoot .options button').first().waitFor({state:'visible'});
   await go(p,'progress','#progress');await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
   const map=p.locator('#examV2Profile');await map.getByText('Остання спроба v2: 10/10 · версія 2',{exact:true}).first().waitFor({state:'visible'});
   assert.equal(await map.getByText('Остання спроба v2: 10/10 · версія 2',{exact:true}).count(),2);
   await p.locator('#accountLogout').click();await status(p,'#progressStorage',/Гостьовий прогрес/);assert.equal(await map.textContent(),'');
   await p.evaluate(id=>window.__journey.next=id,B);await p.locator('#telegramLogin').click();await status(p,'#progressStorage',/синхронізується з твоїм акаунтом/);
   await map.getByText('Немає підтверджених даних v2 у цій карті',{exact:true}).first().waitFor({state:'visible'});
   assert.equal(await map.getByText('Остання спроба v2: 10/10 · версія 2',{exact:true}).count(),0);
  }finally{await c.close()}
 }
 async function offlineFlow(browser){const c=await setup(browser,true);try{const p=await c.newPage();await guestNote(p,guest);await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:45000});serverUnavailable=true;await c.setOffline(true);await p.goto(base+'/?v=135#lesson',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.PhoenixOfflineSnapshot===true);await p.locator('#offlineNotice').waitFor({state:'visible'});await p.locator('#reflection').waitFor({state:'visible'});assert.equal(await p.locator('#reflection').inputValue(),guest);await p.locator('#reflection').fill('Synthetic offline note');await p.evaluate(()=>{location.hash='original-cosmos/birth/big-bang'});await p.locator('#originalLesson').waitFor({state:'visible'});await p.locator('#originalLesson .yoga-stage-menu summary').click();await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'Рекомбінація · ≈ 3000 K',exact:true}).click();await p.getByText(/Частка вільних електронів падає поступово/).waitFor({state:'visible'});await p.evaluate(()=>{location.hash='lesson-009'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByText('Додатково · Ехо сигналу',{exact:true}).click();await p.getByRole('button',{name:/04 · Узагальнення/}).click();await p.getByText(/ставлення до всього проєкту/).waitFor({state:'visible'});await p.getByRole('button',{name:'5. Практика',exact:true}).click();await practiceFlow(p,'#moduleRoot');await go(p,'academy365','#academy365');assert.equal(await p.locator('#moduleRoot [data-independent-practice]').count(),0);await p.evaluate(()=>{location.hash='lesson-010'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'C = 16',exact:true}).click();await p.getByRole('button',{name:'K = 2',exact:true}).click();await p.getByText('89% рецепторів зайнято',{exact:true}).waitFor({state:'visible'});await p.evaluate(()=>{location.hash='lesson-011'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'Оренда: 15 число',exact:true}).click();await p.getByRole('button',{name:'Зарплата: 2 число',exact:true}).click();await p.getByRole('img',{name:/Прогноз залишку: мінімум/}).waitFor({state:'visible'});await p.evaluate(()=>{location.hash='lesson-012'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'𓂋 (рот)',exact:true}).click();await p.getByRole('button',{name:'𓈖 (вода)',exact:true}).click();await p.getByText(/Послідовність rn відновлено/).waitFor({state:'visible'});await p.evaluate(()=>{location.hash='lesson-013'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByText('Додатково · Конструктор логічних схем',{exact:true}).click();await p.getByRole('button',{name:'Блок 2 · OR',exact:true}).click();await p.getByText('Схема рівносильна цілі в усіх рядках.',{exact:true}).waitFor({state:'visible'});await p.evaluate(()=>{location.hash='lesson-014'});await p.locator('#moduleLesson').waitFor({state:'visible'});await p.getByRole('button',{name:'4. Лабораторія',exact:true}).click();await p.getByRole('button',{name:'Два тури',exact:true}).click();await p.getByText('Другий тур: A 35 · B 65. Перемагає B.',{exact:true}).waitFor({state:'visible'});serverUnavailable=false;await c.setOffline(false);await p.locator('#pwaOnline').waitFor({state:'visible'});await p.locator('#pwaOnline').click();await p.waitForFunction(()=>window.PhoenixOfflineSnapshot!==true);await go(p,'lesson','#lesson');await p.locator('[data-tab="application"]').click();assert.equal(await p.locator('#reflection').inputValue(),'Synthetic offline note')}finally{serverUnavailable=false;await c.close()}}
 try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){const browser=await engine.launch();try{await scenario(name+' guest journey',()=>guestFlow(browser));await scenario(name+' synthetic auth, owner, sync and recovery',()=>accountFlow(browser));await scenario(name+' day 9 account exam and scope isolation',()=>dialogueAccountFlow(browser));await scenario(name+' day 10 account exam and scope isolation',()=>biologyAccountFlow(browser));await scenario(name+' day 11 account exam, budget privacy and scope isolation',()=>resourcesAccountFlow(browser));await scenario(name+' day 12 account exam and scope isolation',()=>historyAccountFlow(browser));await scenario(name+' day 13 account exam and scope isolation',()=>logicAccountFlow(browser));await scenario(name+' day 14 account exam and scope isolation',()=>democracyAccountFlow(browser));await scenario(name+' Crossroads account credit and export isolation',()=>crossroadsAccountFlow(browser));await scenario(name+' explicitly enabled synthetic exam v2 integration',()=>examV2Flow(browser));if(name==='chromium')await scenario(name+' real service worker offline/reconnect',()=>offlineFlow(browser))}finally{await browser.close()}}}finally{await new Promise(r=>server.close(r))}if(failures.length){console.error(JSON.stringify(failures));process.exitCode=1}}
run().catch(e=>{console.error(e);process.exitCode=1});
