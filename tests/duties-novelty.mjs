import assert from 'node:assert/strict';
import {World,BY_ID} from '../public/environment.js?v=10.7';
import {DUTIES,dutyWindow,dutyRows,renewDuty} from '../public/duties.js?v=10.7';
import {isRepeat,rememberLine,topicsFor,rememberTopic,freshLine} from '../public/dialogue.js?v=10.7';
import {advantageScore} from '../public/plot.js?v=10.7';
// No model calls or Firebase. Isolate ONE unperformed task while all others are serviced.
for(const neglected of DUTIES){
 const w=new World({durationMinutes:10,brain:'ai'});w.routine=()=>{};w.startPlot=()=>{};w.scheduleSocial=()=>{};w.advanceNarrative=()=>{};
 let seenDecline=false;
 for(let i=0;i<2400&&w.status==='living';i++){
  if(i%80===0)for(const d of DUTIES)if(d.id!==neglected.id)renewDuty(w,d.action,w.roles[d.id]);
  w.advance(250,{allowAI:false});
  if(w.duties[neglected.id].integrity<90&&w.duties[neglected.id].integrity>0){seenDecline=true;assert.ok(w.world.life<=w.duties[neglected.id].integrity+.001);}
 }
 assert.ok(seenDecline);assert.equal(w.status,'fallen');assert.equal(w.world.life,0);assert.ok(w.lastEvent.includes(neglected.title));assert.ok(w.activeMs>2*dutyWindow(w));
 console.log('PASS isolated duty collapse:',neglected.title,'at',Math.round(w.activeMs/1000),'seconds');
}
const w=new World({durationMinutes:10});
w.routine=()=>{};w.startPlot=()=>{};w.scheduleSocial=()=>{};w.advanceNarrative=()=>{};
for(let i=0;i<600;i++){if(i%80===0)for(const d of DUTIES)if(d.id!=='engineer')renewDuty(w,d.action,w.roles[d.id]);w.advance(250,{allowAI:false});}
assert.ok(w.duties.engineer.integrity<100);
const previous=w.duties.engineer.integrity;
w.complete(w.residents.giri,{action:'repair'});
assert.ok(w.duties.engineer.integrity>previous);assert.equal(w.duties.engineer.lastBy,'giri');assert.equal(w.duties.engineer.overdue,false);
const restored=World.restore(w.snapshot());assert.deepEqual(restored.duties,w.duties);
assert.ok(dutyRows(restored).find(d=>d.id==='engineer').remaining>0);
console.log('PASS actual substitute work repairs neglected system; restore persists duty ledger');
const a=w.residents.hari,b=advantageScore(w,a.id).bonus;
w.complete(a,{action:'secure'});assert.ok(advantageScore(w,a.id).bonus>b);
assert.equal(new Set(Object.values(BY_ID).filter(p=>p.id!=='witch').map(p=>p.advantage.title)).size,5);
rememberLine(w,'hari','We need to fix the castle before the storm arrives.');
assert.ok(isRepeat(w,'hari','We need to fix the castle before the storm arrives!'));
assert.ok(isRepeat(w,'hari','We need to fix the castle before the storm arrives tonight.'));
assert.ok(!isRepeat(w,'hari','Nyra, tell me about your dreams.'));
const revived=World.restore(w.snapshot());assert.ok(isRepeat(revived,'hari','We need to fix the castle before the storm arrives.'));
const sceneTopics=[];for(let i=0;i<5;i++){const topic=topicsFor(w,['hari','giri']);sceneTopics.push(topic);rememberTopic(w,topic);}
assert.equal(new Set(sceneTopics).size,5);
for(let i=0;i<9;i++){const line=freshLine(w,'hari','giri',sceneTopics[i%5]);assert.ok(line);assert.ok(!isRepeat(w,'hari',line));rememberLine(w,'hari',line);}
console.log('PASS advantages, novelty filter, persistent dialogue memory, and fresh topics');
// Verify ordinary dialogue calls select one agent at a time and accept delayed fresh replies.
const modelWorld=new World({durationMinutes:10,brain:'ai'});const ids=['hari','jeeva'];const requests=[];
modelWorld.meeting={id:'individual',host:'hari',room:'hall',topic:'Personal plans',phase:'talking',joined:ids,done:[],turns:[],buffer:[],batchCount:0,sceneVersion:0};
modelWorld.brain={decide:async(p,o)=>{requests.push({p:p.id,o:o.purpose});return {action:'speak',say:p.id==='hari'?'I want to make the workshop safer tomorrow.':'I can bring supplies before sunrise.',target:p.id==='hari'?'jeeva':'hari'};}};
await modelWorld.thinkScene();assert.equal(modelWorld.meeting.buffer[0].source,'ai');assert.equal(requests[0].o,'conversation');
const first=modelWorld.meeting.buffer.shift();modelWorld.meeting.turns.push({actor:first.speaker,text:first.say});rememberLine(modelWorld,first.speaker,first.say);
await modelWorld.thinkScene();assert.equal(modelWorld.meeting.buffer[0].speaker,'jeeva');assert.equal(requests[1].p,'jeeva');
console.log('PASS individual AI dialogue requests select distinct speakers');
