/* Read-only smoke test: the public deployment must match the released main snapshot.
 * Never sends cookies, auth tokens or participant data. No third-party URL probing.
 */
const fs=require('node:fs/promises'),crypto=require('node:crypto');
const base=new URL('https://siren-se.github.io/phoenix-academy-365/');
const expected=process.env.EXPECT_RELEASE||'150';
if(!/^\d+$/.test(expected))throw Error('Invalid expected release');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
async function fetchAsset(name){
 const url=new URL(name,base);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('Invalid public path');
 const response=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000),headers:{'cache-control':'no-cache'}});
 if(!response.ok)throw Error('HTTP '+response.status+' '+url.pathname);
 return Buffer.from(await response.arrayBuffer());
}
async function main(){
 const index=await fetchAsset('index.html');const html=index.toString('utf8');
 if(!html.includes('name="phoenix-release" content="'+expected+'"'))throw Error('Live release marker does not match '+expected);
 const sw=await fetchAsset('sw.js');if(!sw.toString().includes("VERSION='"+expected+"'"))throw Error('Live worker release mismatch');
 const assets=['yale-psyc110-lecture07-ua.js','beyond-yale-lecture07.js','pwa.js'];
 for(const name of assets){
  if(!html.includes(name+'?v='+expected))throw Error('Missing live script '+name);
  const actual=await fetchAsset(name+'?v='+expected);
  const local=await fs.readFile(name);
  if(digest(actual)!==digest(local))throw Error('Live asset content mismatch '+name);
  console.log('PASS '+name);
 }
 for(const [name,actual] of [['index.html',index],['sw.js',sw]]){
  if(digest(actual)!==digest(await fs.readFile(name)))throw Error('Live file mismatch '+name);
 }
 console.log('PASS public release '+expected+' · index, service worker, three scripts');
}
main().catch(e=>{console.error('FAIL public deployment: '+e.message);process.exitCode=1});
