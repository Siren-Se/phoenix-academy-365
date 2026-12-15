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
for(const [name,run] of [['Day 008',()=>{const mod={exports:{}};new Function('module','require',read('tests/prism-008.cjs')+'\nmodule.exports=checkPrism')(mod,require);mod.exports(files)}],['Day 009',()=>require('./prism-009.cjs').checkDialogue(files)],['Day 010',()=>require('./prism-010.cjs').checkBiology(files)],['Day 011',()=>require('./prism-011.cjs').checkResources(files)],['Day 012',()=>require('./prism-012.cjs').checkHistory(files)],['Day 013',()=>require('./prism-013.cjs').checkLogic(files)],['Day 014',()=>require('./prism-014.cjs').checkDemocracy(files)],['Crossroads',()=>require('./crossroads.cjs').checkCrossroads(files['week-crossroads.js'])]]){try{run()}catch(e){console.error('FAIL '+name,e);process.exitCode=1}}
try{console.log('PASS Lecture 05 isolated regression',require('./beyond-lecture05.cjs').checkLecture05(files['beyond-yale-lecture05.js']))}catch(e){console.error('FAIL Lecture 05 isolated regression',e);process.exitCode=1}
try{console.log('PASS Lecture 06 isolated regression',require('./beyond-lecture06.cjs').checkLecture06(files['beyond-yale-lecture06.js']))}catch(e){console.error('FAIL Lecture 06 isolated regression',e);process.exitCode=1}
try{console.log('PASS Lecture 07 isolated regression',require('./beyond-lecture07.cjs').checkLecture07(files['beyond-yale-lecture07.js']))}catch(e){console.error('FAIL Lecture 07 isolated regression',e);process.exitCode=1}
console.log(JSON.stringify(result));
if(result.failures?.length)process.exitCode=1;
try{require('./original-storage.cjs').checkOriginalStorage(files['original-progress.js']);console.log('PASS Original storage suite')}catch(e){console.error('FAIL Original storage suite',e);process.exitCode=1}

Promise.allSettled([Promise.resolve().then(()=>require('./crossroads.cjs').checkCrossroadsPersistence(files['week-crossroads.js'])),Promise.resolve().then(()=>require('./pwa.cjs').checkWorker(files)),Promise.resolve().then(()=>require('./beyond-cloud.cjs').checkCloud(files['beyond-progress.js']))]).then(results=>{results.forEach((r,i)=>{const name=['Crossroads persistence suite','PWA worker suite','Beyond cloud suite'][i];if(r.status==='fulfilled')console.log('PASS '+name);else{console.error('FAIL '+name,r.reason);process.exitCode=1}})});
