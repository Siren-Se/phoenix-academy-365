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
 console.log('PASS Exam v2 preview: validation, 10 choices, confirmation, idempotent retry, stale account guard, honest knowledge map');
}
if(require.main===module)checkExamPreview(fs.readFileSync(path.join(__dirname,'..','exam-v2-preview.js'),'utf8')).catch(e=>{console.error(e);process.exitCode=1});
module.exports={checkExamPreview};
