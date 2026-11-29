/* Public, versioned snapshot only. No API, login, user data, external resource caching. */
const VERSION='70.2',PREFIX='phoenix-public-',CACHE=PREFIX+VERSION;
const ROOT=new URL(self.registration.scope),INDEX=new URL('index.html',ROOT).href;
const STATIC=['manifest.webmanifest','icons/phoenix-180.png','icons/phoenix-192.png','icons/phoenix-512.png'];
function localScript(src){return /^[a-z0-9][a-z0-9-]*\.js(?:\?v=[0-9.]+)?$/i.test(src)}
function scriptPaths(html){return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m=>m[1]).filter(localScript)}
function publicNavigation(url){if(url.origin!==ROOT.origin||![ROOT.pathname,new URL(INDEX).pathname].includes(url.pathname))return false;return [...url.searchParams].every(([k,v])=>(k==='v'&&/^[0-9.]+$/.test(v))||(k==='intro'&&v==='1'))}
async function publicResponse(url){const res=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});if(!res.ok||res.redirected)throw Error('Public asset unavailable');return res}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const index=await publicResponse(INDEX),html=await index.clone().text(),paths=scriptPaths(html);
 if(!html.includes('name="phoenix-release" content="'+VERSION+'"')||paths.length<9||!paths.includes('pwa.js?v='+VERSION))throw Error('Incomplete release');
 const fetched=await Promise.all([...new Set([...paths,...STATIC])].map(async p=>{const url=new URL(p,ROOT).href;return [url,await publicResponse(url)]}));
 const cache=await caches.open(CACHE);await cache.put(INDEX,index);for(const [url,res] of fetched)await cache.put(url,res);
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
async function offlinePage(){const cache=await caches.open(CACHE),res=await cache.match(INDEX);if(!res)return new Response('PHOENIX: спочатку відкрий академію з інтернетом.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});let html=await res.text();html=html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g,(tag,src)=>localScript(src)?tag.replace('src="'+src+'"','src="'+src+(src.includes('?')?'&':'?')+'phoenix-offline='+VERSION+'"'):tag);html=html.replace('<head>','<head><script>window.PhoenixOfflineSnapshot=true;</script>');return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})}
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==ROOT.origin)return;
 if(req.mode==='navigate'&&publicNavigation(u)){event.respondWith((async()=>{try{const res=await fetch(req);return res.status>=500?offlinePage():res}catch{return offlinePage()}})());return}
 if(u.searchParams.get('phoenix-offline')!==VERSION)return;
 u.searchParams.delete('phoenix-offline');if(!u.pathname.startsWith(ROOT.pathname)||!localScript(u.pathname.slice(ROOT.pathname.length)+u.search))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),res=await cache.match(u.href);return res||new Response('Offline asset missing',{status:503})})());
});