/* Isolated prototype tests. Synthetic data only. */
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.disabled=false;this._text=''}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attrs[k]=String(v)}
 set textContent(t){this._text=String(t);this.children=[]}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ')}
}
const all=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(x=>all(x,p))];
const btn=(root,name)=>all(root,x=>x.tag==='button'&&x.textContent===name)[0];
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
async function checkExamPreview(code){
 const w={};new Function('window','document',code)(w,{createElement:t=>new E(t)});
 const api=w.PhoenixExamV2Preview,root=new E('root');
 const open={status:'open',attempt_id:'synthetic-attempt',lesson_id:1,version:2,expires_at:'2099-01-01T00:00:00Z',questions:Array.from({length:10},(_,i)=>({id:'q'+i,prompt:'Synthetic '+i,options:Array.from({length:4},(_,j)=>({id:'opaque-'+i+'-'+j,text:'Option '+j}))}))};
 const receipt={status:'graded',attempt_id:open.attempt_id,lesson_id:1,version:2,score:6,passed:false,completed:true,best_score:9,last_score:6,stage:8,topics_to_review:['Synthetic topic']};
 assert(api.validOpen(open,1));assert(!api.validOpen({...open,lesson_id:2},1));assert(!api.validOpen({...open,questions:open.questions.map(q=>({...q,correct_option_id:'private'}))},1));assert(!api.validOpen({...open,questions:open.questions.map(q=>({...q,options:q.options.map(o=>({...o,correct:true}))}))},1));assert(api.validReceipt(receipt,1,open.attempt_id));assert(!api.validReceipt({...receipt,passed:true},1,open.attempt_id));assert(!api.validReceipt({...receipt,attempt_id:undefined},1,undefined));
 let current=true,send=0,reported=0,payload,token;
 api.render(root,{lesson:1,start:async()=>open,submit:async(t,a)=>{send++;token=t;payload=a;if(send===1)throw Error('offline');return receipt},isCurrent:()=>current,onReceipt:()=>reported++});
 await btn(root,'Почати або продовжити').onclick();
 assert(btn(root,'Перевірити та надіслати').disabled);
 for(let i=0;i<10;i++){btn(root,'Option 1').onclick();if(i<9)btn(root,'Наступне').onclick()}
 assert(!btn(root,'Перевірити та надіслати').disabled);
 btn(root,'Перевірити та надіслати').onclick();assert.equal(send,0);btn(root,'Повернутися до запитань').onclick();
 btn(root,'Перевірити та надіслати').onclick();await btn(root,'Надіслати всі відповіді').onclick();assert.equal(send,1);assert.equal(reported,0);assert.equal(Object.keys(payload).length,10);assert.equal(token,open.attempt_id);assert.equal(payload.q9,'opaque-9-1');const first=JSON.stringify(payload);
 await btn(root,'Повторити надсилання').onclick();assert.equal(send,2);assert.equal(JSON.stringify(payload),first);assert.equal(reported,1);assert(root.textContent.includes('Найкращий результат: 9 / 10'));assert(root.textContent.includes('День зараховано.'));assert(root.textContent.includes('Synthetic topic'));
 api.renderKnowledge(root,[receipt]);assert(root.textContent.includes('Особистість'));assert(root.textContent.includes('День 14'));assert(root.textContent.includes('Немає підтверджених даних v2'));assert(!root.textContent.includes('опановано'));
 let resolve;current=true;api.render(root,{lesson:1,start:()=>new Promise(r=>resolve=r),submit:async()=>receipt,isCurrent:()=>current,onReceipt:()=>reported++});const pending=btn(root,'Почати або продовжити').onclick();current=false;root.replaceChildren();resolve(open);await pending;assert.equal(root.children.length,0);
 current=true;api.render(root,{lesson:1,start:async()=>({status:'unavailable'}),submit:async()=>receipt,isCurrent:()=>true});await btn(root,'Почати або продовжити').onclick();assert(root.textContent.includes('поки недоступний'));assert(!btn(root,'Option 1'));
 // Account transport uses only explicit v2 RPCs and cannot apply old receipts.
 let scope={uid:'owner-A',generation:4,loaded:true,online:true},calls=[],refreshes=0,hold=null;
 const historical={...receipt,submitted_at:'2026-12-15T09:00:00Z'};
 const snapshot={status:'ready',latest:[historical],recent:[historical],has_more:false};
 const canonical=[{lesson_id:1,best_score:10,last_score:8,completed:true},{lesson_id:8,best_score:7,last_score:7,completed:true}];
 const newer={...historical,attempt_id:'newer-receipt',score:4,last_score:4,topics_to_review:['Latest topic'],submitted_at:'2026-12-15T10:00:00Z'};
 const mapped=api.knowledgeData([newer,historical],canonical)[0].days;
 assert.equal(mapped[0].canonical.best,10);assert.equal(mapped[0].canonical.last,8);
 assert.equal(mapped[0].receipt.attempt_id,'newer-receipt');assert.equal(mapped[1].receipt,null);
 assert.equal(mapped[1].canonical.completed,true);
 api.renderKnowledge(root,[newer,historical],canonical);
 assert(root.textContent.includes('Поточний прогрес: зараховано · найкращий 10/10 · останній 8/10'));
 assert(root.textContent.includes('Остання спроба v2: 4/10'));
 assert(root.textContent.includes('Latest topic'));assert(!root.textContent.includes('Synthetic topic'));
 assert.equal(api.knowledgeData([historical],[canonical[0],canonical[0]])[0].days[0].canonical,null);
 assert.equal(api.knowledgeData([historical],[{...canonical[0],completed:false}])[0].days[0].canonical,null);
 const profileRoot=new E('root');let profileCurrent=true,finishHistory,finishCanonical;
 const profile=api.knowledgeProfile(profileRoot,{transport:{isCurrent:()=>profileCurrent,history:async()=>snapshot},readCanonical:async()=>canonical});
 assert.equal(await profile.refresh(),true);assert(profileRoot.textContent.includes('Поточний прогрес'));
 profile.dispose();assert.equal(profileRoot.children.length,0);assert.equal(await profile.refresh(),false);
 const staleProfile=api.knowledgeProfile(profileRoot,{transport:{isCurrent:()=>profileCurrent,history:()=>new Promise(r=>finishHistory=r)},readCanonical:()=>new Promise(r=>finishCanonical=r)});
 const profilePending=staleProfile.refresh();profileCurrent=false;staleProfile.dispose();finishHistory(snapshot);finishCanonical(canonical);
 assert.equal(await profilePending,false);assert.equal(profileRoot.children.length,0);
 const brokenProfile=api.knowledgeProfile(profileRoot,{transport:{isCurrent:()=>true,history:async()=>{throw Error('offline')}},readCanonical:async()=>canonical});
 assert.equal(await brokenProfile.refresh(),false);assert(profileRoot.textContent.includes('Не вдалося підтвердити карту знань'));

 let routing={mode:'legacy',lesson_id:1,version:null};
 const db={rpc:async(name,args)=>{calls.push({name,args});if(hold)return hold;return {data:name==='academy_exam_v2_status'?routing:name==='academy_exam_v2_start'?open:name==='academy_exam_v2_history'?snapshot:receipt,error:null}}};
 const config={db,scope:()=>scope,refreshCanonical:async ctx=>{assert(ctx.isCurrent());assert.equal(ctx.uid,'owner-A');refreshes++}};
 assert.equal(api.accountTransport(config),null);
 assert.equal(api.accountTransport({...config,enabled:true,scope:()=>({...scope,online:false})}),null);
 assert.equal(calls.length,0);
 const bridge=api.accountTransport({...config,enabled:true});
 assert.equal((await bridge.start(1)).attempt_id,open.attempt_id);
 assert.equal(calls[0].name,'academy_exam_v2_start');assert.equal(calls[0].args.p_lesson,1);
 await bridge.submit(open.attempt_id,payload);
 assert.equal(calls[1].name,'academy_exam_v2_submit');assert.equal(calls[1].args.p_attempt,open.attempt_id);assert.equal(JSON.stringify(calls[1].args.p_answers),JSON.stringify(payload));
 assert.equal((await bridge.history()).latest[0].attempt_id,open.attempt_id);
 assert.equal(calls[2].name,'academy_exam_v2_history');assert.equal(Object.keys(calls[2].args).length,0);
 assert.equal(await bridge.reconcile(receipt),true);assert.equal(refreshes,1);
 scope={...scope,online:false};assert(bridge.isCurrent(),'Network loss is not account switch');
 let offlineRejected=false;try{await bridge.history()}catch{offlineRejected=true}assert(offlineRejected);assert.equal(calls.length,3);
 assert.equal(await bridge.reconcile(receipt),false);scope={...scope,online:true};assert(bridge.isCurrent());
 assert(!api.validOpen({...open,key_map:{}},1));assert(!api.validOpen({...open,version:1},1));
 let rejected=false;try{await bridge.submit(open.attempt_id,{q1:'a'})}catch{rejected=true}assert(rejected);assert.equal(calls.length,3);
 snapshot.latest=[{...historical,key_map:{secret:true}}];rejected=false;try{await bridge.history()}catch{rejected=true}assert(rejected);snapshot.latest=[historical];
 assert.equal((await bridge.status(1)).mode,'legacy');
 routing={mode:'v2',lesson_id:1,version:2};assert.equal((await bridge.status(1)).version,2);
 routing={mode:'paused',lesson_id:1,version:null};assert.equal((await bridge.status(1)).mode,'paused');
 routing={mode:'v2',lesson_id:1,version:null};rejected=false;try{await bridge.status(1)}catch{rejected=true}assert(rejected);
 routing={mode:'legacy',lesson_id:1,version:null,key_map:{}};rejected=false;try{await bridge.status(1)}catch{rejected=true}assert(rejected);
 routing={mode:'v2',lesson_id:2,version:2};rejected=false;try{await bridge.status(1)}catch{rejected=true}assert(rejected);
 let finish;hold=new Promise(r=>finish=r);const waiting=bridge.history();scope={...scope,uid:'owner-B',generation:5};finish({data:snapshot});rejected=false;try{await waiting}catch{rejected=true}assert(rejected);
 assert.equal(await bridge.reconcile(receipt),false);assert.equal(refreshes,1);
 const count=calls.length;rejected=false;try{await bridge.start(1)}catch{rejected=true}assert(rejected);assert.equal(calls.length,count);
 assert(calls.every(x=>x.name.startsWith('academy_exam_v2_')));
 // Route both lesson layouts through a single server-controlled entry point.
 for(const day of [1,2,14]){
  const routeRoot=new E('root');let mode='legacy',legacyCalls=0,active=true,confirmation=0,resolveStatus;
  const attemptDay={...open,lesson_id:day};
  const receiptDay={...receipt,lesson_id:day};
  const transport={isCurrent:()=>active,status:async n=>{assert.equal(n,day);if(mode==='error')throw Error('offline');if(mode==='pending')return new Promise(r=>resolveStatus=r);return {mode,lesson_id:day,version:mode==='v2'?2:null}},start:async n=>{assert.equal(n,day);return attemptDay},submit:async()=>receiptDay,reconcile:async()=>true};
  const route=api.routeLesson(routeRoot,{lesson:day,transport,legacy:()=>legacyCalls++,onConfirmed:()=>confirmation++});
  assert.equal(await route.open(),true);assert.equal(legacyCalls,1);
  mode='paused';await route.open();assert.equal(legacyCalls,1);assert(routeRoot.textContent.includes('призупинено'));
  mode='error';assert.equal(await route.open(),false);assert.equal(legacyCalls,1);assert(btn(routeRoot,'Повторити перевірку'));
  mode='v2';assert.equal(await route.open(),true);assert.equal(legacyCalls,1);
  await btn(routeRoot,'Почати або продовжити').onclick();
  for(let i=0;i<10;i++){btn(routeRoot,'Option 1').onclick();if(i<9)btn(routeRoot,'Наступне').onclick()}
  btn(routeRoot,'Перевірити та надіслати').onclick();await btn(routeRoot,'Надіслати всі відповіді').onclick();await tick();
  assert.equal(confirmation,1);assert(routeRoot.textContent.includes('Прогрес акаунта оновлено.'));
  mode='pending';const waitingRoute=route.open();active=false;route.dispose();resolveStatus({mode:'legacy',lesson_id:day,version:null});
  assert.equal(await waitingRoute,false);assert.equal(routeRoot.children.length,0);assert.equal(legacyCalls,1);
 }
 console.log('PASS Exam v2 preview: validation, 10 choices, confirmation, idempotent retry, stale account guard, honest knowledge map');
}
if(require.main===module)checkExamPreview(fs.readFileSync(path.join(__dirname,'..','exam-v2-preview.js'),'utf8')).catch(e=>{console.error(e);process.exitCode=1});
module.exports={checkExamPreview};
