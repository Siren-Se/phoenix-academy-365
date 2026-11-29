/* Synthetic tabs sharing local storage. No production accounts. */
const assert=require('node:assert/strict');
function checkOriginalStorage(source){
 const store=new Map();let fail=false;
 const ls={getItem:k=>store.get(k)??null,setItem(k,v){if(fail)throw Error('quota');store.set(k,v)},removeItem(k){if(fail)throw Error('blocked');store.delete(k)}};
 const tab=()=>{const w={};new Function('window','localStorage',source)(w,ls);return w.PhoenixOriginalProgress};
 const a=tab(),b=tab(),x='cosmos/birth/scale',y='yoga/history/intro';a.select('guest');b.select('guest');
 assert(a.saveNote(x,'A',''));assert(b.saveNote(y,'B',''));assert.equal(a.note(y),'B');assert.equal(b.note(x),'A');
 assert(a.put(x,'1.2',1,[0],[]));assert(b.put(x,'1.2',2,[1],[]));assert.deepEqual(a.get(x,'1.2').done,[0,1]);
 assert(a.put(x,'1.2',3,[1],[0,1]));assert.deepEqual(b.get(x,'1.2').done,[1]);
 assert(a.saveNote(x,'A2','A'));assert(!b.saveNote(x,'B2','A'));assert.equal(b.issue(),'conflict');assert.equal(a.note(x),'A2');
 assert(!b.saveNote(x,'','A'));assert.equal(a.note(x),'A2');
 assert(a.settings({size:22}));assert(b.settings({spacing:1.9}));assert.deepEqual(a.prefs(),{size:22,spacing:1.9});
 fail=true;assert(!a.saveNote(x,'lost','A2'));assert.equal(a.note(x),'A2');assert(!a.clear());assert.equal(a.note(x),'A2');
 fail=false;const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';b.select(owner);assert.equal(b.note(x),'');assert(b.saveNote(x,'private',''));assert(a.clear());assert.equal(b.note(x),'private');assert.equal(a.note(x),'');
 store.set('phoenix-originals-v1:guest','broken JSON');assert(!a.saveNote(x,'replacement',''));assert.equal(store.get('phoenix-originals-v1:guest'),'broken JSON');assert.equal(a.snapshot(),null);assert(a.clear());
 console.log('PASS Original local storage: tab merge, notebook conflict, failed writes and clears, corruption, account isolation');
}
module.exports={checkOriginalStorage};
