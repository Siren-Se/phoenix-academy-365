/* Offline integration tests for cloud journal. No live accounts or network. */
async function checkCloud(source){
 const assert=(v,m)=>{if(!v)throw Error(m)},same=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m+': '+JSON.stringify(a));
 const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',key='yale-psyc-110/lecture-1',prefix='phoenix-beyond-progress-v1:';
 let seq=0,uuidSeq=0,offline=false,lost=false,rows=[];
 const fakeDb=user=>({auth:{getSession:async()=>({data:{session:{user:{id:user}}}})},from(table){
 assert(table==='academy_beyond_events','Unexpected table');
 return {upsert:async (v,opts)=>{if(offline)return {error:Error('offline')};if(v.user_id!==user)return {error:Error('wrong user')};assert(opts.ignoreDuplicates&&opts.onConflict==='user_id,event_id','Idempotency contract');if(!rows.some(e=>e.user_id===user&&e.event_id===v.event_id))rows.push({...v,seq:++seq});if(lost){lost=false;return {error:Error('lost acknowledgment')}}return {error:null}},select(){let who,after=0;const query={eq(k,v){who=v;return query},gt(k,v){after=v;return query},order(){return query},limit:async n=>offline?{error:Error('offline')}:{data:rows.filter(e=>e.user_id===user&&e.user_id===who&&e.seq>after).sort((a,b)=>a.seq-b.seq).slice(0,n),error:null}};return query}}
 }});
 function browser(store=new Map()){
 let blocked=false;const localStorage={get length(){return store.size},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(blocked)throw Error('storage blocked');store.set(k,String(v))},removeItem:k=>store.delete(k)};
 const w={PhoenixAcademicReader:{has:k=>k===key},PhoenixBeyondContent:{has:(k,s)=>k===key&&['outline','science','lab','quiz'].includes(s)}};
 const crypto={randomUUID:()=> '10000000-0000-4000-8000-'+String(++uuidSeq).padStart(12,'0')};
 new Function('window','document','localStorage','crypto',source)(w,{},localStorage,crypto);
 return {p:w.PhoenixBeyondProgress,store,block:v=>{blocked=v}};
 }
 async function settle(){for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve))}
 const a=browser();a.store.set(prefix+owner,JSON.stringify({[key]:{marks:{translation:true,outline:true},scores:{basic:{last:6,best:8,attempts:2}}}}));
 a.p.select(owner);assert(a.p.connect(owner,fakeDb(owner)),'Connect legacy');await settle();
 assert(a.p.pendingCount()===0&&a.p.get(key).marks.translation,'Legacy marks');same(a.p.get(key).scores.basic,{last:6,best:8,attempts:2},'Legacy score');assert(rows.length===3,'Legacy import event count');
 const b=browser();b.p.select(owner);assert(b.p.connect(owner,fakeDb(owner)),'Second device');await settle();same(b.p.get(key),a.p.get(key),'Cross-device restore');
 assert(b.p.mark(key,'outline',false),'Unmark');await settle();await a.p.sync();assert(!a.p.get(key).marks.outline,'Unmark replicated');
 offline=true;assert(a.p.score(key,'basic',9),'Offline record');await settle();assert(a.p.pendingCount()===1,'Pending retained offline');a.p.select(owner);assert(a.p.connect(owner,fakeDb(owner)),'Reconnect offline');await settle();same(a.p.get(key).scores.basic,{last:9,best:9,attempts:3},'Offline reload');
 offline=false;lost=true;await a.p.sync();assert(a.p.pendingCount()===1,'Lost acknowledgement retains pending');await a.p.sync();assert(a.p.pendingCount()===0,'Retry acknowledges');same(a.p.get(key).scores.basic,{last:9,best:9,attempts:3},'Retry not double-counted');
 await b.p.sync();same(b.p.get(key),a.p.get(key),'Second device receives updated result');const stale=a.p.tracker(key);a.p.select(other);assert(!stale('basic',10),'Old callback prevented');a.p.connect(other,fakeDb(other));await settle();assert(a.p.stats(key).done===0,'Other account isolated');
 a.p.select(owner);a.p.connect(owner,fakeDb(owner));await settle();assert(rows.length===5,'Legacy not reimported');assert(a.p.clear(owner),'Local account cleanup');assert(![...a.store.keys()].some(k=>k.includes(owner)),'Local cache and pending removed');const retry=browser();retry.p.select(owner);retry.block(true);assert(!retry.p.connect(owner,fakeDb(owner)),'Failed storage init');assert(!retry.p.mark(key,'lab',true),'No silent local fallback');retry.block(false);assert(await retry.p.retry(),'Retry connection');await settle();assert(retry.p.cloudActive(),'Recovered cloud');
 const tab=browser(retry.store);tab.p.select(owner);tab.p.connect(owner,fakeDb(owner));await settle();offline=true;assert(retry.p.mark(key,'lab',true),'First tab mark');await settle();const pendingKey=[...retry.store.keys()].find(k=>k.includes(':pending:'));assert(pendingKey,'Durable event');tab.p.storageChanged({key:pendingKey,newValue:retry.store.get(pendingKey)});await settle();assert(tab.p.get(key).marks.lab,'Other tab sees pending');assert(tab.p.score(key,'advanced',4),'Other tab score');await settle();offline=false;await Promise.all([tab.p.sync(),retry.p.sync()]);await settle();await retry.p.sync();assert(retry.p.get(key).marks.lab&&retry.p.get(key).scores.advanced.attempts===1,'No lost or doubled cross-tab event');console.log('PASS Beyond cloud: legacy, two devices, offline, idempotency, retry, two tabs and isolation');
}
module.exports={checkCloud};
