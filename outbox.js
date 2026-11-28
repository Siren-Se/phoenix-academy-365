/* Durable, per-account outbox. No auth tokens, no unsubmitted drafts. */
(function(){
const prefix='phoenix-academy-outbox-v1:',uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,slug=/^[a-z0-9][a-z0-9-]{0,119}$/;
const lesson=n=>Number.isInteger(n)&&n>=1&&n<=365,txt=x=>typeof x==='string'&&x.length<=20000;
function valid(op){if(!op||!uuid.test(op.id)||!Number.isSafeInteger(op.at)||op.at<0||!op.payload||typeof op.payload!=='object')return false;const v=op.payload;switch(op.kind){case'stage':return lesson(v.n)&&Number.isInteger(v.stage)&&v.stage>=1&&v.stage<=7;case'exam':return lesson(v.n)&&uuid.test(v.attempt)&&Array.isArray(v.answers)&&v.answers.length===10&&Array.from(v.answers).every(n=>Number.isInteger(n)&&n>=0&&n<=255);case'favorite':return lesson(v.n)&&typeof v.on==='boolean';case'note':return lesson(v.n??1)&&['reflection','learning_note'].includes(v.field)&&txt(v.value);case'course':return typeof v.course_key==='string'&&typeof v.unit_key==='string'&&slug.test(v.course_key)&&slug.test(v.unit_key)&&typeof v.source_read==='boolean'&&txt(v.note);default:return false}}
function base(uid){if(!uuid.test(uid))throw Error('Invalid account');return prefix+uid+':'}
function key(uid,id){if(!uuid.test(id))throw Error('Invalid operation');return base(uid)+id}
function create(kind,payload){const op={id:crypto.randomUUID(),at:Date.now(),kind,payload:JSON.parse(JSON.stringify(payload))};if(!valid(op))throw Error('Invalid saved action');return op}
function store(uid,op){if(!valid(op))return false;try{localStorage.setItem(key(uid,op.id),JSON.stringify(op));return true}catch{return false}}
function read(uid){try{const pre=base(uid),ops=[],bad=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(pre))continue;try{const op=JSON.parse(localStorage.getItem(k));if(!valid(op)||k!==key(uid,op.id))throw Error('Invalid operation');ops.push(op)}catch{bad.push(k)}}ops.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));return {ok:true,ops,invalid:bad.length}}catch{return {ok:false,ops:[],invalid:0}}}
function remove(uid,id){try{localStorage.removeItem(key(uid,id));return true}catch{return false}}
function clear(uid){try{const pre=base(uid),keys=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(pre))keys.push(k)}keys.forEach(k=>localStorage.removeItem(k));return true}catch{return false}}
window.PhoenixOutbox={create,store,read,remove,clear,valid};
})();