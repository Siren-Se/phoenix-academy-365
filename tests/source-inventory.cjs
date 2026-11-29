/* Read-only inventory of public learning URLs; no network or user data. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const names=fs.readdirSync(root).filter(p=>/^(?:index\.html|courses\.js|(?:cosmos|yoga|military|lesson)-\d+\.js|(?:military|yoga)-atlas\.js|beyond-content\.js|yale-psyc110-lecture01-ua\.js|lessons\.js|week-practice\.js)$/.test(p));
const found=new Map(),excluded=new Set(['send.monobank.ua','siren-se.github.io','cdn.jsdelivr.net']);
function add(value,file){let u;try{u=new URL(value)}catch{return}if(u.protocol!=='https:'||u.username||u.password||u.hostname.endsWith('.supabase.co')||excluded.has(u.hostname))return;if([...u.searchParams.keys()].some(k=>/token|key|secret|auth|code|password/i.test(k)))return;const normalized=u.href;if(!found.has(normalized))found.set(normalized,new Set());found.get(normalized).add(file)}
for(const name of names){const body=fs.readFileSync(path.join(root,name),'utf8');for(const m of body.matchAll(/https:\/\/[^\s"'<>\x60\\]+/g)){const v=m[0];if(name==='courses.js'&&v.endsWith('/psychology/psyc-110/'))continue;add(v,name)}}
const w={};vm.runInNewContext(fs.readFileSync(path.join(root,'courses.js'),'utf8'),{window:w},{timeout:1000});for(const c of w.PhoenixCourses.list()){add(c.source,'courses.js');add(c.license,'courses.js');for(const u of c.units)add(u.url,'courses.js')}
const rows=[...found].sort(([a],[b])=>a.localeCompare(b)).map(([url,files])=>({url,files:[...files].sort(),kind:/\.(?:png|jpe?g|webp|svg)(?:\?|$)/i.test(url)&&!url.includes('/wiki/File:')?'image':'reference-or-base'}));
const hosts=new Set(rows.map(r=>new URL(r.url).hostname));
const summary={scope:'Static public reference inventory, includes some dynamically assembled base URLs; not an HTTP check',count:rows.length,hosts:hosts.size,files:names.length};
if(!rows.length||!rows.some(r=>r.url==='https://oyc.yale.edu/psychology/psyc-110/lecture-20')||!rows.some(r=>r.url==='https://openmedia.yale.edu/projects/iphone/departments/psyc/psyc110/transcript01.html')||!rows.some(r=>r.url==='https://bezpeka.dsns.gov.ua/contacts'))throw Error('Incomplete public inventory');
console.log(JSON.stringify(process.argv.includes('--summary')?summary:{...summary,rows},null,2));
