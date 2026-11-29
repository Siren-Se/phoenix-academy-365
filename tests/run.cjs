const fs=require('node:fs');
const path=require('node:path');
const {runChecks}=require('./checks.cjs');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html');
const files={'index.html':html,'tests/exam-contract.json':read('tests/exam-contract.json')};
for(const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)){
 const p=m[1].split('?')[0];
 if(!/^[a-zA-Z0-9._/-]+$/.test(p)||p.startsWith('/')||p.split('/').includes('..'))throw Error('Unsupported local script: '+p);
 files[p]=read(p);
}
for(const p of ['manifest.webmanifest','sw.js'])files[p]=read(p);
const result=runChecks(files,console.log);
console.log(JSON.stringify(result));
require('./original-storage.cjs').checkOriginalStorage(files['original-progress.js']);

Promise.all([require('./pwa.cjs').checkWorker(files),require('./beyond-cloud.cjs').checkCloud(files['beyond-progress.js'])]).catch(e=>{console.error(e);process.exitCode=1});
