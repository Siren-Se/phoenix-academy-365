/* Test-only Supabase-shaped ESM adapter. No network, tokens or real accounts. */
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',prefix='__phoenix_test_';
const read=(k,d)=>JSON.parse(localStorage.getItem(prefix+k)||JSON.stringify(d)),write=(k,v)=>localStorage.setItem(prefix+k,JSON.stringify(v));
const session=()=>{const id=read('session',null);return id?{user:{id,user_metadata:{full_name:id===A?'Synthetic owner':'Synthetic learner'}}}:null};
const ok=data=>({data,error:null}),bad=()=>({data:null,error:{message:'synthetic network error'}}),events=[],listeners=[];
function emit(s){for(const f of listeners)f(s?'SIGNED_IN':'SIGNED_OUT',s)}
function rows(t){return read('rows_'+t,[])}function setRows(t,r){write('rows_'+t,r)}
function query(t){let filters=[],mode='select',payload=null,start=0,end=Infinity;const obj={select(){return obj},eq(k,v){filters.push(r=>r[k]===v);return obj},gt(k,v){filters.push(r=>r[k]>v);return obj},order(){return obj},range(a,b){start=a;end=b+1;return obj},limit(n){end=n;return obj},delete(){mode='delete';return obj},upsert(v){mode='upsert';payload=Array.isArray(v)?v:[v];return obj},insert(v){mode='upsert';payload=Array.isArray(v)?v:[v];return obj},then(resolve,reject){try{if(window.__journey.failReads&&t==='academy_progress'&&mode==='select')return Promise.resolve(bad()).then(resolve,reject);const owner=session()?.user.id,rs=rows(t),allowed=r=>r.user_id===owner&&filters.every(f=>f(r));if(mode==='delete'){setRows(t,rs.filter(r=>!allowed(r)));return Promise.resolve(ok([])).then(resolve,reject)}if(mode==='upsert'){if(window.__journey.offline||!owner||payload.some(r=>r.user_id!==owner))return Promise.resolve(bad()).then(resolve,reject);for(const r of payload){const k=t==='academy_favorites'?'lesson_id':'event_id';if(!rs.some(x=>x.user_id===owner&&x[k]===r[k]))rs.push({...r,seq:rs.length+1})}setRows(t,rs);return Promise.resolve(ok([])).then(resolve,reject)}const result=rs.filter(allowed);return Promise.resolve({...ok(result.slice(start,end)),count:result.length}).then(resolve,reject)}catch(e){return Promise.reject(e).then(resolve,reject)}}};return obj}
function dash(){return {generated_at:'2026-12-03T08:00:00Z',accounts:2,new_week:2,active_today:1,active_week:1,attempts:0,completions:0,average_score:null,learners_completed:0,favorites:0,note_records:0,suggestions:0,new_suggestions:0,year_started:0,year_unfinished:0,year_finished:0,course_sources:0,course_notes:0,course_groups:[],total_xp:0,rank_counts:{1:2},days:[],lessons:[],beyond:{learners:0,enrollments:0,completed_units:0,completed_stages:0,practice_learners:0,practice_attempts:0,basic_average_pct:null,exam_enabled:0,exam_started:0,exam_submitted:0,exam_passed:0,exam_expired:0,stage_counts:{},units:[],courses:[{course_key:'yale-psyc-110',published_units:4,learners:0,practice_attempts:0,completed_units:0,exam_passed:0}]}}}
export function createClient(){window.__journey={next:A,offline:false,failReads:false,failYogaExport:false,events,resetSession(id){write('session',id);emit(session())}};return {auth:{getSession:async()=>ok({session:session()}),onAuthStateChange(f){listeners.push(f);return {data:{subscription:{unsubscribe(){}}}}},signInWithOAuth:async()=>{write('session',window.__journey.next);emit(session());return ok({})},signOut:async()=>{write('session',null);emit(null);return ok({})}},from:query,rpc:async(name,p={})=>{events.push({name,p});const owner=session()?.user.id;if(window.__journey.offline)return bad();switch(name){
case 'academy_crossroads_get':{if(!owner)return bad();const row=rows('crossroads').find(x=>x.user_id===owner);if(!row)return ok(null);const {user_id,...r}=row;return ok(r)}
case 'academy_crossroads_submit':{
 if(!owner||p.p_version!==1||JSON.stringify(p.p_answers)!=='[1,2,0,1,2,0,1]'||JSON.stringify(p.p_hidden)!=='[1,2,0]'||p.p_contingency!==true||!Array.isArray(p.p_strategy)||p.p_strategy.length!==7||p.p_strategy.some((v,i)=>!Number.isInteger(v)||v<0||v>(i===6?2:1))||new Set(rows('academy_progress').filter(x=>x.user_id===owner&&x.completed&&x.lesson_id>=8&&x.lesson_id<=14).map(x=>x.lesson_id)).size!==7)return bad();
 const rs=rows('crossroads'),prior=rs.find(x=>x.user_id===owner);if(prior){const {user_id,...r}=prior;return ok(r)}
 const st=p.p_strategy,first=[[20,5],[3,5],[2,3],[2,4],[3,5],[5,4]].reduce((a,c,i)=>a+c[st[i]],0),planned=[0,20,45][st[6]],paid=100-first-planned>=10?planned:0;if(60-first<10)return bad();
 const r={version:1,completed:true,strategy:st,first_cost:first,planned_second:planned,second_with_transfer:paid,reserve_today:60-first,reserve_with_transfer:100-first-paid,reserve_without_transfer:60-first,completed_at:'2026-12-11T08:00:00Z'};rs.push({user_id:owner,...r});setRows('crossroads',rs);return ok(r)}
// Synthetic v2 responses, used only by the explicitly enabled local QA document.
case 'academy_exam_v2_status':{
 if(!owner||window.__journey.v2StatusError)return bad();
 const n=p.p_lesson,mode=window.__journey.v2Mode||'v2';
 return ok({mode,lesson_id:n,version:mode==='v2'?2:null})
}
case 'academy_exam_v2_start':{
 if(!owner||window.__journey.v2Mode==='paused')return ok({status:'unavailable'});
 const n=p.p_lesson,rs=rows('v2_attempts');
 let r=rs.find(x=>x.user_id===owner&&x.lesson_id===n&&!x.receipt);
 if(!r){r={user_id:owner,status:'open',attempt_id:crypto.randomUUID(),lesson_id:n,version:2,expires_at:'2099-01-01T00:00:00Z',questions:Array.from({length:10},(_,i)=>({id:'synthetic-'+n+'-'+i,prompt:'Synthetic question '+i,options:Array.from({length:4},(_,j)=>({id:'opt-'+j,text:'Synthetic option '+j}))}))};rs.push(r);setRows('v2_attempts',rs)}
 const {user_id,receipt,submitted_at,...safe}=r;return ok(safe)
}
case 'academy_exam_v2_submit':{
 if(!owner)return bad();
 const rs=rows('v2_attempts'),r=rs.find(x=>x.user_id===owner&&x.attempt_id===p.p_attempt);if(!r)return ok({status:'not_found'});
 if(r.receipt)return ok(r.receipt);
 const a=p.p_answers;
 if(!a||Object.keys(a).length!==10||r.questions.some(q=>!q.options.some(o=>o.id===a[q.id])))return bad();
 const n=r.lesson_id,score=r.questions.filter(q=>a[q.id]==='opt-0').length,pr=rows('academy_progress'),attempts=rows('academy_attempts');
 let row=pr.find(x=>x.user_id===owner&&x.lesson_id===n);
 if(!row){row={user_id:owner,lesson_id:n};pr.push(row)}
 const submitted_at=new Date().toISOString();
 Object.assign(row,{stage:8,best_score:Math.max(row.best_score??0,score),last_score:score,updated_at:submitted_at});row.completed=row.best_score>=7;
 r.receipt={status:'graded',attempt_id:r.attempt_id,lesson_id:n,version:2,score,passed:score>=7,best_score:row.best_score,last_score:score,completed:row.completed,stage:8,topics_to_review:r.questions.filter(q=>a[q.id]!=='opt-0').map(q=>'Synthetic topic '+q.id)};
 r.submitted_at=submitted_at;attempts.push({user_id:owner,id:r.attempt_id,lesson_id:n,score,attempted_at:submitted_at});setRows('v2_attempts',rs);setRows('academy_progress',pr);setRows('academy_attempts',attempts);
 return ok(r.receipt)
}
case 'academy_exam_v2_history':{
 if(!owner)return bad();
 const recent=rows('v2_attempts').filter(x=>x.user_id===owner&&x.receipt).map(x=>({...x.receipt,submitted_at:x.submitted_at})).sort((a,b)=>b.submitted_at.localeCompare(a.submitted_at)),latest=[...new Map(recent.slice().reverse().map(x=>[x.lesson_id,x])).values()];return ok({status:'ready',latest,recent:recent.slice(0,50),has_more:recent.length>50})
}
case 'academy_submit_exam':{
 const lesson=p.p_lesson,key={9:[2,0,3,1,2,3,0,1,3,0],10:[1,2,1,0,3,2,1,3,0,2],11:[1,2,0,3,1,2,0,3,1,2],12:[1,2,0,3,1,2,0,3,1,2],13:[2,0,3,1,0,3,2,1,3,0],14:[1,3,0,2,1,3,0,2,3,1]}[lesson];
 if(!owner||!key||!Array.isArray(p.p_answers)||p.p_answers.length!==10||p.p_answers.some(x=>!Number.isInteger(x)||x<0||x>3)||typeof p.p_attempt!=='string')return bad();
 const score=p.p_answers.reduce((n,x,i)=>n+Number(x===key[i]),0),attempts=rows('academy_attempts'),prior=attempts.find(x=>x.id===p.p_attempt),rs=rows('academy_progress');
 let row=rs.find(x=>x.user_id===owner&&x.lesson_id===lesson);
 if(prior){if(prior.user_id!==owner||prior.lesson_id!==lesson||prior.score!==score||!row)return bad()}
 else{attempts.push({id:p.p_attempt,user_id:owner,lesson_id:lesson,score,attempted_at:'2026-12-03T08:00:00Z'});setRows('academy_attempts',attempts);if(!row){row={user_id:owner,lesson_id:lesson,stage:8,best_score:score,last_score:score,completed:score>=7};rs.push(row)}else{row.stage=8;row.best_score=Math.max(row.best_score??0,score);row.last_score=score;row.completed=row.best_score>=7}setRows('academy_progress',rs)}
 return ok({score,best_score:row.best_score,last_score:row.last_score,completed:row.completed,stage:row.stage})
}
case 'academy_visit_stage':{const t='academy_progress',rs=rows(t),r=rs.find(x=>x.user_id===owner&&x.lesson_id===p.p_lesson);if(r)r.stage=Math.max(r.stage,p.p_stage);else rs.push({user_id:owner,lesson_id:p.p_lesson,stage:p.p_stage,best_score:null,last_score:null,completed:false,updated_at:'2026-12-03T08:00:00Z'});setRows(t,rs);return ok(true)}
case 'academy_save_note_checked':{const t='academy_notes',rs=rows(t);let r=rs.find(x=>x.user_id===owner&&x.lesson_id===p.p_lesson);if(!r){r={user_id:owner,lesson_id:p.p_lesson,reflection:'',learning_note:'',updated_at:'2026-12-03T08:00:00Z'};rs.push(r)}if(r[p.p_field]!==p.p_base)return ok({status:'conflict',server:r[p.p_field]});r[p.p_field]=p.p_value;setRows(t,rs);return ok({status:'saved'})}
case 'academy_owner_dashboard_v3':return ok(owner===A?dash():null);
case 'academy_owner_week_one':{if(owner!==A)return ok(null);const rows=[{id:B,display_name:'Synthetic learner',days:7,completed_days:[1,2,3,4,5,6,7],beacon_score:3,beacon_recorded_at:'2026-12-03T08:00:00Z',status:'eligible'},{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',display_name:'Synthetic awaiting',days:7,completed_days:[1,2,3,4,5,6,7],beacon_score:null,beacon_recorded_at:null,status:'week'}];const filtered=rows.filter(r=>p.p_filter==='all'||r.status===p.p_filter);return ok({counts:{all:2,eligible:1,week:2,awaiting:1,progress:0,not_started:0,beacon:1},total:filtered.length,rows:filtered.slice(p.p_offset,p.p_offset+50)})}
case 'academy_traffic_basic_dashboard':return ok(owner===A?{entries:9,guest_entries:6,member_entries:3,views:15,guest_views:10,member_views:5,lesson_views:8,daily:[],programs:[],popular:[]}:null);
case 'academy_traffic_dashboard':return ok(owner===A?{browsers:3,guests:2,members:1,visits:4,views:7,repeat:1,transition:0,guest_lesson_starts:2,guest_tests:0,guest_passes:0,active_sample:0,active_minutes:0,daily:[],programs:[],popular:[]}:null);
case 'academy_traffic_record':case 'academy_traffic_basic_record':case 'academy_traffic_erase':return ok(true);
case 'academy_owner_suggestions':case 'academy_owner_reports':return ok(owner===A?{rows:[],counts:{}}:null);
case 'academy_export_my_learning':{if(!owner)return bad();const keys={profiles:'academy_profiles',progress:'academy_progress',favorites:'academy_favorites',notes:'academy_notes',attempts:'academy_attempts',suggestions:'academy_suggestions',course_study:'academy_course_study',beyond_events:'academy_beyond_events',beyond_exams:'academy_beyond_exam_attempts',reports:'academy_reports'};return ok({exported_at:'2026-12-03T08:00:00Z',...Object.fromEntries(Object.entries(keys).map(([k,t])=>[k,rows(t).filter(r=>r.user_id===owner).map(({user_id,...r})=>r)]))})}
case 'academy_original_list':return ok(rows('original_progress').filter(r=>r.user_id===owner).map(({user_id,...r})=>r));
case 'academy_yoga_foundation_get':{if(window.__journey.failYogaExport)return bad();const r=rows('yoga_foundation').find(r=>r.user_id===owner);if(!r)return ok(null);const {user_id,...data}=r;return ok(data)}
default:return ok(null)
}}}}
