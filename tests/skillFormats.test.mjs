import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRound, keyPair } from '../src/utils.js';
import { buildSkillRound, regenerateSkillSchedule } from '../src/services/skillScheduling.mjs';
import { emptyRosterData, addSavedPlayer, setSavedSkillLevel, migrateRosterData, saveNamedRoster } from '../src/services/rosterData.mjs';
import { createRosterPersistence, ROSTER_STORAGE_KEY } from '../src/services/rosterPersistence.mjs';
import { prepareRosterEditorSave } from '../src/services/rosterEditor.mjs';
import { reconcileToday, applySavedDefaults } from '../src/services/skillRoster.mjs';
const rng = (seed=1) => () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const people=(a,b)=>Array.from({length:a+b},(_,i)=>({id:i+1,name:`Player ${i+1}`,skillLevel:i<a?'A':'B',sitOuts:0,lastSatRound:-Infinity}));
function schedule(a,b,courts,rounds,format,seed=1) {
 const roster=people(a,b),partners=new Map(),matchups=new Map(),opponents=new Map(),random=rng(seed),result=[];
 for(let r=1;r<=rounds;r++) {
  const round=buildSkillRound(roster,r,courts,partners,matchups,opponents,format,random);
  round.sitOut.forEach(p=>{p.sitOuts++;p.lastSatRound=r;}); result.push(round);
 }
 return {result,partners,roster};
}
test('Standard delegates exactly to legacy builder regardless of saved levels',()=>{
 const old=Math.random;
 try {
  Math.random=rng(94);const expected=buildRound(people(4,4),1,2,new Map(),new Map(),new Map());
  Math.random=rng(94);const actual=buildSkillRound(people(4,4),1,2,new Map(),new Map(),new Map(),'standard');
  assert.deepEqual(actual,expected);
 } finally {Math.random=old;}
});
for(const [a,b,c,r,total] of [[4,4,2,4,16],[8,8,4,8,64]])test(`Balanced ${a}+${b} exhausts ${total} partnerships`,()=>{
 for(let seed=1;seed<=5;seed++) {
  const {result,partners}=schedule(a,b,c,r,'balanced',seed);
  assert.equal(partners.size,total);assert.equal(Math.max(...partners.values()),1);
  for(const round of result)for(const court of round.courts){const p=court.players;assert.notEqual(p[0].skillLevel,p[1].skillLevel);assert.notEqual(p[2].skillLevel,p[3].skillLevel);}
 }
});
for(const [a,b,c,r,total] of [[8,0,2,7,28],[4,4,2,3,12],[8,8,4,7,56]])test(`Grouped ${a}+${b} exhausts eligible partners`,()=>{
 for(let seed=1;seed<=5;seed++) {
  const {partners,result}=schedule(a,b,c,r,'grouped',seed);
  assert.equal(partners.size,total);assert.equal(Math.max(...partners.values()),1);
  for(const round of result)assert.deepEqual(round.courts.map(c=>c.players[0].skillLevel),[...round.courts.map(c=>c.players[0].skillLevel)].sort());
 }
});
for(const [a,b,format,counts] of [[6,10,'balanced',[2,2,2,0]],[10,6,'balanced',[2,2,2,4]],[7,9,'balanced',[2,2,2,1]],[10,6,'grouped',[4,4,0,2]]])test(`${format} ${a}+${b} enforces maximum composition`,()=>{
 const {result}=schedule(a,b,4,12,format);
 for(const round of result)assert.deepEqual(round.courts.map(c=>c.players.filter(p=>p.skillLevel==='A').length),counts);
});
for(const format of ['balanced','grouped'])test(`${format} all 8–24 players and 1–4 courts preserve attendance and fair rest`,()=>{
 for(let n=8;n<=24;n++)for(let courts=1;courts<=4;courts++)for(const a of [1,Math.floor(n/2),n-1]) {
  const {result,roster}=schedule(a,n-a,courts,12,format,n+courts);
  for(const round of result){assert.equal(new Set([...round.courts.flatMap(c=>c.players),...round.sitOut].map(p=>p.id)).size,n);assert.equal(round.courts.length,Math.min(courts,Math.floor(n/4)));}
  const rests=roster.map(p=>p.sitOuts);assert.ok(Math.max(...rests)-Math.min(...rests)<=1);
 }
});
test('Unassigned is never treated as B',()=>{
 const p=people(4,4);p[0].skillLevel=null;
 assert.throws(()=>buildSkillRound(p,1,2,new Map(),new Map(),new Map(),'balanced'));
});
test('regeneration protects completed objects and records actual swapped positions',()=>{
 const {result,roster}=schedule(4,4,2,4,'balanced');
 result[0].closed=true;
 [result[0].courts[0].players[0],result[0].courts[1].players[0]]=[result[0].courts[1].players[0],result[0].courts[0].players[0]];
 const snapshot=JSON.stringify(result[0]);
 const regenerated=regenerateSkillSchedule(result,roster,2,'balanced',rng(8));
 assert.equal(regenerated[0],result[0]);assert.equal(JSON.stringify(regenerated[0]),snapshot);
 const used=new Set(result[0].courts.flatMap(c=>[keyPair(c.players[0].id,c.players[1].id),keyPair(c.players[2].id,c.players[3].id)]));
 for(const c of regenerated[1].courts)for(const [x,y] of [[0,1],[2,3]])assert.ok(!used.has(keyPair(c.players[x].id,c.players[y].id)));
});
test('legacy migration preserves identity, roster and working text without a hydration write',()=>{
 const legacy={schemaVersion:1,players:[{id:'p',displayName:'Alex'}],rosters:[{id:'r',name:'Club',playerIds:['p']}],workingRoster:{namesText:'Alex',courtCount:2,roundCount:7}};
 const raw=JSON.stringify(legacy);let writes=0;
 const store=createRosterPersistence(()=>({getItem:()=>raw,setItem:()=>writes++}));
 assert.equal(writes,0);const migrated=store.snapshot().data;
 assert.deepEqual(migrated.players,[{id:'p',displayName:'Alex',skillLevel:null}]);
 assert.deepEqual(migrated.rosters,legacy.rosters);assert.deepEqual(migrated.workingRoster,legacy.workingRoster);
 assert.throws(()=>migrateRosterData({...legacy,schemaVersion:99}));
});
test('today defaults, explicit overrides, reorder, guests, removal and reload are separate from saved defaults',()=>{
 const saved=[{id:'p',displayName:'Alex',skillLevel:'A'}];
 let today=reconcileToday('Alex\nGuest',[],saved);
 assert.equal(today.entries[0].skillLevel,'A');assert.equal(today.entries[1].skillLevel,null);
 today.entries[0].skillLevel='B';
 const reordered=reconcileToday('Guest\nAlex',today.entries,saved,today.nextId);
 assert.equal(reordered.entries[1].skillLevel,'B');assert.equal(saved[0].skillLevel,'A');
 const removed=reconcileToday('Alex\nNew',reordered.entries,saved,reordered.nextId);
 assert.equal(removed.entries[0].id,today.entries[0].id);assert.ok(removed.entries[1].id>today.entries[1].id);
 assert.equal(applySavedDefaults(removed.entries,saved,['p'])[0].skillLevel,'A');
});
test('staged name, membership and level changes save atomically and retry without altering today',()=>{
 let data=addSavedPlayer(emptyRosterData(),'Alex',()=> 'p');data=saveNamedRoster(data,{name:'Club',playerIds:['p']},()=> 'r');
 let raw=JSON.stringify(data),fail=true;
 const storage={getItem:()=>raw,setItem:(_,value)=>{if(fail)throw Error('quota');raw=value;}};
 const store=createRosterPersistence(()=>storage);
 const next=prepareRosterEditorSave(store.snapshot().data,{id:'r',name:'Club',playerIds:['p'],stagedPlayers:[],renamedPlayers:{p:'Alex R'},skillLevels:{p:'B'}});
 assert.equal(store.snapshot().data.players[0].skillLevel,null); // cancel simply discards next
 assert.equal(store.saveAtomic(next).status,'unavailable');assert.deepEqual(store.snapshot().data,data);
 fail=false;assert.equal(store.saveAtomic(next).status,'ready');
 const reopened=createRosterPersistence(()=>storage).snapshot().data;
 assert.equal(reopened.players[0].displayName,'Alex R');assert.equal(reopened.players[0].skillLevel,'B');assert.deepEqual(reopened.workingRoster,data.workingRoster);
 assert.throws(()=>setSavedSkillLevel(data,'p','C'));
});

test('fairness boundary prioritizes counts and then nonconsecutive rest over composition',()=>{
 for(const format of ['balanced','grouped']) {
  const {result}=schedule(3,10,2,12,format,63),counts=new Map(),last=new Set();
  for(const round of result) {
   const sitting=new Set(round.sitOut.map(p=>p.id));
   for(const s of round.sitOut)for(const p of round.courts.flatMap(c=>c.players)) {
    assert.ok((counts.get(s.id)||0)<=(counts.get(p.id)||0));
    if((counts.get(s.id)||0)===(counts.get(p.id)||0))assert.ok(!last.has(s.id)||last.has(p.id));
   }
   last.clear();for(const p of round.sitOut){counts.set(p.id,(counts.get(p.id)||0)+1);last.add(p.id);}
  }
 }
});
test('today skill values persist independently across reopen and unavailable storage remains safe',()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};
 const store=createRosterPersistence(()=>storage),today=reconcileToday('Alex\nBeth');today.entries[0].skillLevel='A';today.entries[1].skillLevel='B';
 const draft={namesText:'Alex\nBeth',courtCount:2,roundCount:7,playFormat:'balanced',skillEntries:today.entries,nextSkillId:today.nextId};
 assert.equal(store.saveWorkingRoster(draft).status,'ready');assert.deepEqual(createRosterPersistence(()=>storage).snapshot().data.workingRoster,draft);
 const offline=createRosterPersistence(()=>{throw Error('blocked');});assert.equal(offline.saveWorkingRoster(draft).status,'unavailable');assert.deepEqual(offline.snapshot().data.workingRoster,draft);
});
