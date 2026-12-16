/* Service-worker behavior test using memory caches and mocked network (no live data). */
async function checkWorker(files,URLImpl=URL,ResponseImpl=Response,log=console.log){
 const version=files['index.html'].match(/name="phoenix-release" content="([0-9.]+)"/)?.[1];if(!version)throw Error('Missing version');
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)},scope='https://example.test/phoenix-academy-365/',listeners={},stores=new Map(),calls=[];let online=true,claimed=false;
 const self={registration:{scope},addEventListener:(name,fn)=>listeners[name]=fn,clients:{claim:async()=>{claimed=true}}};
 const caches={keys:async()=>[...stores.keys()],delete:async key=>stores.delete(key),open:async key=>{if(!stores.has(key))stores.set(key,new Map());const store=stores.get(key);return {put:async(k,v)=>store.set(k,v.clone()),match:async k=>store.get(k)?.clone()}}};
 const fetch=async(input,opts)=>{const url=typeof input==='string'?input:input.url;calls.push({url,opts});if(!online)throw Error('offline');const u=new URLImpl(url);const key=u.pathname.slice(new URLImpl(scope).pathname.length)||'index.html';const body=files[key]??'public asset';return new ResponseImpl(body,{status:200,headers:{'Content-Type':'text/plain'}})};
 new Function('self','caches','fetch','URL','Response',files['sw.js'])(self,caches,fetch,URLImpl,ResponseImpl);
 const run=async name=>{let p;listeners[name]({waitUntil:v=>p=v});await p};
 const intercept=async(url,mode='navigate',method='GET')=>{let result;listeners.fetch({request:{url,mode,method},respondWith:p=>result=p});return result?await result:null};
 await run('install');assert(calls.every(c=>c.opts?.credentials==='omit'&&!c.url.includes('/auth/')),'Install must use public, credential-free fetches');
 await run('activate');assert(claimed,'Worker did not claim');
 const cacheCount=[...stores.values()].reduce((n,m)=>n+m.size,0);
 assert(await intercept(scope+'?v='+version),'Public online navigation not handled');
 online=false;
 const res=await intercept(scope+'?v='+version),html=await res.text();
 assert(html.includes('window.PhoenixOfflineSnapshot=true'),'Missing offline guest marker');
 assert(html.includes('pwa.js?v='+version+'&phoenix-offline='+version),'Snapshot asset not pinned');
 const js=await intercept(scope+'pwa.js?v='+version+'&phoenix-offline='+version,'cors');assert(js&&await js.text()===files['pwa.js'],'Snapshot asset mismatch');
 for(const path of ['lesson-015.js','week-polis.js']){const tag=files['index.html'].match(new RegExp('src="('+path.replace('.','\\.')+'\\?v=[0-9.]+)"'));assert(tag,'Missing candidate asset '+path);const asset=await intercept(scope+tag[1]+'&phoenix-offline='+version,'cors');assert(asset&&await asset.text()===files[path],'Offline candidate asset mismatch '+path)}
 for(const url of [scope+'?code=private',scope+'?error=denied',scope+'?token=private',scope+'recovery/schema-replay.sql','https://example.test/other/','https://api.example.test/rest/v1/academy_notes'])assert((await intercept(url))===null,'Intercepted private/unknown URL '+url);
 assert((await intercept(scope,'navigate','POST'))===null,'Intercepted POST');
 assert((await intercept(scope+'index.html?phoenix-offline='+version,'cors'))===null,'Intercepted non-script');
 assert([...stores.values()].reduce((n,m)=>n+m.size,0)===cacheCount,'Runtime responses added to cache');
 log('PASS Service worker: install, offline snapshot, exact assets, API/auth bypass and no runtime cache');
 return true;
}
if(typeof module!=='undefined')module.exports={checkWorker};