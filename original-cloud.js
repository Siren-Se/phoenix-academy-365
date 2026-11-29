/* Explicit account sync for self-reported author course progress. No guest import, scores or drafts. */
(function(){
let scope=null,client=null,epoch=0;
const isOwner=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function select(s){scope=isOwner(s)?s:null;client=null;epoch++}
function connect(owner,db){if(scope!==owner||!db||typeof db.rpc!=='function')return false;client=db;return true}
const ready=()=>!!client&&!!scope,mask=done=>done.reduce((n,i)=>Number.isInteger(i)&&i>=0&&i<8?n|(1<<i):n,0),decode=n=>Array.from({length:8},(_,i)=>i).filter(i=>(n&(1<<i))!==0);
function valid(r){return r&&typeof r.lesson_key==='string'&&typeof r.version==='string'&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<8&&Number.isInteger(r.marks)&&r.marks>=0&&r.marks<=255&&Number.isInteger(r.revision)&&r.revision>0}
async function call(fn,args){if(!ready())throw Error('Cloud unavailable');const owner=scope,g=epoch,db=client;const res=await db.rpc(fn,args);if(g!==epoch||owner!==scope||db!==client)throw Error('Scope changed');if(res.error)throw Error('Server error');return res.data}
async function list(){const d=await call('academy_original_list');if(!Array.isArray(d)||!d.every(valid))throw Error('Invalid response');return d}
async function save(key,version,stage,done,expected){const d=await call('academy_original_save',{p_key:key,p_version:version,p_stage:stage,p_marks:mask(done),p_expected:expected});if(!d||!['saved','conflict'].includes(d.status)||(d.record!==null&&(!valid(d.record)||d.record.lesson_key!==key||d.record.version!==version))||(d.status==='saved'&&!d.record))throw Error('Invalid response');return d}
window.PhoenixOriginalCloud={select,connect,ready,list,save,mask,decode,epoch:()=>epoch};
})();