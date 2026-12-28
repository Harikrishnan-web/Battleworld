// Local regression tests. No live Firebase, no API keys, no network.
import assert from 'node:assert/strict';
import {World,parseDuration,MODES} from '../public/environment.js?v=10.8';
import {BEATS,livingBrothers} from '../public/plot.js?v=10.8';
import {DialoguePlayback} from '../public/playback.js?v=10.8';
import {Store,checkpointDue,formatBudget,parseBudget} from '../public/client.js?v=10.8';
import {CONFIG} from '../public/firebase.js';
import {selectHighlights} from '../public/story.js?v=10.8';
import {verifyArchive,verifyHighlights} from '../public/chronicle.js?v=10.8';
const realNow=Date.now;let now=1700000000000;Date.now=()=>now;
const brainMock={decide:async(p,o)=>o.purpose==="scene"?{turns:Array.from({length:6},(_,i)=>({speaker:o.participants[i%o.participants.length].id,action:"speak",say:"We must protect the kingdom together.",stance:"kind"}))}:o.purpose==="conversation"?{action:"speak",say:"I agree, we need to keep working."}:{action:"wait"}};
async function era(denied){
 let w=new World({durationMinutes:10,brain:"ai",seed:denied?943:67890});let calls=0;
 const brain=denied?{decide:async()=>{calls++;throw Object.assign(Error('403 permission denied'),{code:'permission-denied'});}}:brainMock;
 w.brain=brain;let events=[],previous=null,restored=false,duelRestore=false;
 for(let i=0;i<2400;i++){
  now+=250;await w.advance();events.push(...w.outbox);w.outbox=[];
  if(!restored&&w.meeting?.plotId==="confessions"&&w.meeting.turns.length>=2){w=World.restore(w.snapshot());w.brain=brain;restored=true;previous=null;}
  if(!duelRestore&&w.meeting?.clash){w=World.restore(w.snapshot());w.brain=brain;duelRestore=true;previous=null;}
  if(w.activeSpeech&&w.activeSpeech!==previous){if(previous)assert.ok(w.activeSpeech.startedAt>=previous.gapUntil);previous=w.activeSpeech;}
  if(w.status!=="living")break;
 }
 assert.ok(["completed","fallen"].includes(w.status));assert.ok(w.activeMs<=600000);
 if(w.status==="completed"){
  assert.equal(w.activeMs,600000);assert.ok(w.plot.completed.includes("opening"));assert.ok(w.plot.completed.includes("welcome"));
  assert.ok(livingBrothers(w).includes(w.king));
  if(w.plot.resolution==="war")assert.equal(livingBrothers(w).length,1);
  if(w.residents.witch.alive&&w.plot.completed.includes("choice"))assert.ok(w.plot.chosen);
 }
 assert.ok(events.filter(e=>e.type==="relationship"&&e.text.includes("freely marries")).length<=1);
 assert.ok(Object.values(w.residents).filter(a=>a.present).some(a=>a.spokenCount>0));
 assert.ok(events.some(e=>e.source==="story"&&e.dialogue?.text));
 assert.ok(events.some(e=>e.source===(denied?"rules":"ai")));
 if(w.plot.duels&&events.some(e=>e.frame?.meeting?.clash))assert.ok(duelRestore);
 const replay=w.publicSnapshot().replay;assert.ok(replay.records.length<=32&&replay.complete);
 assert.ok(replay.records.every(e=>e.seq<=w.seq&&!Object.values(e.frame.residents).some(a=>a.memory||a.trust)));
 verifyArchive(events,w.seq);
 const ids=selectHighlights(w.highlights).map(e=>e.seq),records=ids.map(seq=>events[seq-1]);verifyHighlights(records,ids,w.seq);
 assert.ok(records.some(e=>e.type==="ending"));assert.equal(records.filter(e=>e.type==="death").length,events.filter(e=>e.type==="death").length);
 const speech=events.filter(e=>e.type==="speech"),full=JSON.stringify({...w.publicSnapshot(),recent:[]}).length,frame=JSON.stringify(w.archiveFrame()).length;
 assert.ok(frame<full);if(denied)assert.ok(calls>0&&calls<30);
 console.log(denied?"AI denied":"AI available",": chosen",w.plot.chosen,"final king",w.king,"speech",speech.length,"compact frame",frame,"vs legacy-style frame",full);
 return {w,events};
}
const {w,events}=await era(true);await era(false);
assert.equal(parseDuration(30),30);assert.equal(parseDuration(1,'hours'),60);assert.deepEqual(Object.keys(MODES),['lost']);assert.equal(parseBudget("Unlimited"),0);assert.equal(formatBudget(0),"Unlimited");
const wLong=new World({durationMinutes:1440});wLong.outbox=[{type:'speech'}];assert.equal(checkpointDue(wLong,16000,false),false);assert.ok(checkpointDue(wLong,41000,false));wLong.outbox=[{type:'coronation'}];assert.ok(checkpointDue(wLong,8000,false));
// Spectator replays actual chronological committed events, without duplicates.
const p=new DialoguePlayback(),recent=events.filter(e=>e.type==='speech').slice(0,8);
p.ingest('one',{seq:recent[3].seq,recent:recent.slice(0,4)});let f=p.frame(0);assert.equal(f.speech.seq,recent[0].seq);assert.ok(f.active);
p.ingest('one',{seq:recent[3].seq,recent:recent.slice(0,4)});assert.equal(p.queue.length,3);
f=p.frame(f.speech.gapUntil+1);assert.equal(f.speech.seq,recent[1].seq);
p.ingest('one',{seq:recent[7].seq,recent});assert.equal(p.queue.length,6);
p.ingest('two',{seq:recent[1].seq,recent:recent.slice(0,2)});assert.equal(p.frame(100000).speech.seq,recent[0].seq);
const many=events.filter(e=>e.type==='speech').slice(0,50);p.ingest('two',{seq:many.at(-1).seq,recent:many});assert.ok(p.queue.length<=12);if(many.length>12)assert.ok(p.dropped>0);
console.log('PASS spectator replay, dedupe, bound, switching, flexible duration and checkpoint policy');
// Fenced archive backlog. Earlier transactions cannot advance the public cutoff.
const data=new Map(),commits=[];
const db={doc:(_firestore,...parts)=>parts.join('/'),serverTimestamp:()=>null,
 runTransaction:async(_fs,fn)=>{const writes=[];const tx={get:async ref=>({data:()=>data.get(ref)}),set:(ref,value,opt)=>writes.push([ref,value,opt])};await fn(tx);for(const [ref,value,opt] of writes)data.set(ref,opt?.merge?{...data.get(ref),...value}:value);commits.push({writes:writes.length,publicSeq:JSON.parse(data.get('simulations/k')?.snapshot||'{"seq":0}').seq});}};
const store=new Store(db,{}, {currentUser:{uid:CONFIG.adminUid}}, {},null,null,{},null);
const b=new World({durationMinutes:10});
for(let i=0;i<420;i++)b.record('work','A saved event '+i);
data.set(store.controlRef(),{activeId:'k',owner:store.token,epoch:1});
data.set(store.privateRef('k'),{lease:store.token,snapshot:'{}'});
data.set(store.ref('k'),{snapshot:JSON.stringify({seq:0})});
await store.save('k',b,1);
assert.ok(commits.length>=3);assert.ok(commits.slice(0,-1).every(c=>c.publicSeq===0&&c.writes<=183));assert.equal(commits.at(-1).publicSeq,b.seq);assert.equal(b.outbox.length,0);assert.equal([...data.keys()].filter(k=>k.startsWith('simulations/k/events/')).length,b.seq);
console.log('PASS chunked archive, final cutoff, no missing events');
const collapse=new World({durationMinutes:10});for(const a of collapse.living)collapse.death(a);collapse.advance(250,{allowAI:false});assert.equal(collapse.status,'fallen');assert.equal(collapse.world.life,0);
Date.now=realNow;console.log('PASS ALL V10.8 regression tests');
