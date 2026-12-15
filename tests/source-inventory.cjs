/* Read-only inventory of public learning URLs; no network or user data. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const names=fs.readdirSync(root).filter(p=>/^(?:index\.html|courses\.js|(?:cosmos|yoga|military|lesson)-\d+\.js|(?:military|yoga)-atlas\.js|beyond-content\.js|yale-psyc110-lecture\d+-ua\.js|beyond-yale-lecture\d+\.js|lessons\.js|week-(?:practice|prism|crossroads)\.js|(?:cosmos|military)-module-\d+\.js|astronomy-labs\.js|originals\.js|original-browse\.js|curriculum\.js)$/.test(p));
const found=new Map(),excluded=new Set(['send.monobank.ua','siren-se.github.io','cdn.jsdelivr.net']);
function add(value,file){value=value.replace(/[.,;!?]+$/u,'');while(value.endsWith(')')&&(value.match(/\)/g)||[]).length>(value.match(/\(/g)||[]).length)value=value.slice(0,-1);let u;try{u=new URL(value)}catch{return}if(u.protocol!=='https:'||u.username||u.password||u.hostname.endsWith('.supabase.co')||excluded.has(u.hostname))return;if([...u.searchParams.keys()].some(k=>/token|key|secret|auth|code|password/i.test(k)))return;const normalized=u.href;if(!found.has(normalized))found.set(normalized,new Set());found.get(normalized).add(file)}
for(const name of names){const body=fs.readFileSync(path.join(root,name),'utf8');for(const m of body.matchAll(/https:\/\/[^\s"'<>\x60\\]+/g)){const v=m[0];if((name==='courses.js'&&v.endsWith('/psychology/psyc-110/'))||(name==='lesson-007.js'&&v==='https://openstax.org/books/introduction-sociology-3e/pages/')||(name==='lesson-005.js'&&['https://www.metmuseum.org/art/collection/search/','https://collectionapi.metmuseum.org/api/collection/v1/iiif/'].includes(v)))continue;add(v,name)}}
const w={};vm.runInNewContext(fs.readFileSync(path.join(root,'courses.js'),'utf8'),{window:w},{timeout:1000});for(const c of w.PhoenixCourses.list()){add(c.source,'courses.js');add(c.license,'courses.js');for(const u of c.units)add(u.url,'courses.js')}
// Resolve the actual dynamic museum and textbook destinations rather than
// sending incomplete URL prefixes to external servers.
const society=fs.readFileSync(path.join(root,'lesson-007.js'),'utf8');
const base=society.match(/const base='([^']+)'/)?.[1];
const sections=[...new Set([...society.matchAll(/base\+'([^']+)'/g)].map(m=>m[1]))];
if(!base||sections.length<8)throw Error('Missing textbook references');
for(const suffix of sections)add(base+suffix,'lesson-007.js');
const archaeology=fs.readFileSync(path.join(root,'lesson-005.js'),'utf8');
const raw=archaeology.match(/const museumObjects=(\[.*?\]);/s)?.[1];
if(!raw)throw Error('Missing museum inventory');
const objects=JSON.parse(raw);
if(objects.length!==8)throw Error('Unexpected museum inventory');
for(const [, , ,id,img] of objects){if(!Number.isInteger(id)||!Number.isInteger(img))throw Error('Invalid object ID');add('https://www.metmuseum.org/art/collection/search/'+id,'lesson-005.js');add('https://collectionapi.metmuseum.org/api/collection/v1/iiif/'+id+'/'+img+'/main-image','lesson-005.js')}
const rows=[...found].sort(([a],[b])=>a.localeCompare(b)).map(([url,files])=>({url,files:[...files].sort(),kind:(/\.(?:png|jpe?g|webp|svg)(?:\?|$)/i.test(url)&&!url.includes('/wiki/File:')||url.includes('collectionapi.metmuseum.org/api/collection/v1/iiif/')&&url.endsWith('/main-image'))?'image':'reference-or-base'}));
const hosts=new Set(rows.map(r=>new URL(r.url).hostname));
const summary={scope:'Static public reference inventory, includes some dynamically assembled base URLs; not an HTTP check',count:rows.length,hosts:hosts.size,files:names.length};
if(!rows.length||!rows.some(r=>r.url==='https://oyc.yale.edu/psychology/psyc-110/lecture-20')||!rows.some(r=>r.url==='https://openmedia.yale.edu/projects/iphone/departments/psyc/psyc110/transcript01.html')||!rows.some(r=>r.url==='https://bezpeka.dsns.gov.ua/contacts'))throw Error('Incomplete public inventory');
const published=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script\b[^>]*\bsrc="((?:yale-psyc110-lecture\d+-ua|beyond-yale-lecture\d+)\.js)(?:\?v=\d+)?"/g)].map(m=>m[1]);
for(const file of published){if(!names.includes(file)||!rows.some(r=>r.files.includes(file)))throw Error('Uninventoried published Yale module: '+file)}
for(const url of ['https://pubmed.ncbi.nlm.nih.gov/26954097/','https://pubmed.ncbi.nlm.nih.gov/8943209/','https://pubmed.ncbi.nlm.nih.gov/6641127/','https://oyc.yale.edu/terms'])if(!rows.some(r=>r.url===url))throw Error('Missing published reference '+url);
if(rows.some(r=>r.url==='https://oyc.yale.edu/terms.'))throw Error('Trailing sentence punctuation not normalized');
console.log(JSON.stringify(process.argv.includes('--summary')?summary:{...summary,rows},null,2));
