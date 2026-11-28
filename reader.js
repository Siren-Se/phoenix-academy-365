/* Reading locations, independent of scores and server-side stage achievements. */
(function(){
const prefix='phoenix-academy-reader-v1:',uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let scope=null,records={},available=true;
const validLesson=n=>Number.isInteger(n)&&n>=1&&n<=365;
const valid=r=>r&&validLesson(r.lesson)&&Number.isInteger(r.stage)&&r.stage>=1&&r.stage<=8&&typeof r.heading==='string'&&r.heading.length<=240&&Number.isInteger(r.occurrence)&&r.occurrence>=0&&r.occurrence<=500&&Number.isFinite(r.offset)&&r.offset>=0&&r.offset<=1000000&&Number.isFinite(r.ratio)&&r.ratio>=0&&r.ratio<=1&&Number.isFinite(r.at)&&r.at>=0;
function select(owner){scope=owner==='guest'||uuid.test(owner||'')?owner:null;records={};available=true;if(!scope)return;try{const raw=JSON.parse(localStorage.getItem(prefix+scope)||'{}');for(const [key,r] of Object.entries(raw||{}))if(valid(r)&&String(r.lesson)===key)records[key]=r}catch{available=false}}
function save(r){if(!scope||!valid(r))return false;records[r.lesson]={...r};try{localStorage.setItem(prefix+scope,JSON.stringify(records));available=true;return true}catch{available=false;return false}}
function get(n){const r=records[n];return r?{...r}:null}
function latest(){const r=Object.values(records).sort((a,b)=>b.at-a.at)[0];return r?{...r}:null}
function clear(owner=scope){if(owner!=='guest'&&!uuid.test(owner||''))return false;if(owner===scope)records={};try{localStorage.removeItem(prefix+owner);return true}catch{return false}}
function headings(root){return [...root.querySelectorAll('h2,h3,h4')].filter(el=>el.getClientRects().length&&el.textContent.trim())}
function headingKey(el){return el.textContent.trim().replace(/\s+/g,' ').slice(0,240)}
function capture(root,n,stage,viewport,scroll){const start=root.getBoundingClientRect().top+scroll,range=Math.max(1,root.getBoundingClientRect().height-viewport);const hs=headings(root);let match=null;for(const el of hs){if(el.getBoundingClientRect().top<=110)match=el;else break}const heading=match?headingKey(match):'',occurrence=match?hs.filter(el=>headingKey(el)===heading).indexOf(match):0;return {lesson:n,stage,heading,occurrence,offset:match?Math.max(0,Math.min(1000000,110-match.getBoundingClientRect().top)):0,ratio:Math.max(0,Math.min(1,(scroll+110-start)/range)),at:Date.now()}}
function target(root,r,viewport,scroll){const hs=headings(root),match=r.heading?hs.filter(el=>headingKey(el)===r.heading)[r.occurrence]:null;if(match){const i=hs.indexOf(match),next=hs[i+1],top=match.getBoundingClientRect().top+scroll;const maxOffset=Math.max(0,(next?next.getBoundingClientRect().top+scroll:root.getBoundingClientRect().bottom+scroll)-top-24);return Math.max(0,top-110+Math.min(r.offset,maxOffset))}const rect=root.getBoundingClientRect();return Math.max(0,rect.top+scroll-110+r.ratio*Math.max(1,rect.height-viewport))}
window.PhoenixReader={select,save,get,latest,clear,capture,target,available:()=>available,active:()=>scope!==null};
})();