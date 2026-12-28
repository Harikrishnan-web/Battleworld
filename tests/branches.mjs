import assert from "node:assert/strict";
import {World} from "../public/environment.js?v=10.8";
import {livingBrothers,duelResult,rivalPair,chooseSpouse} from "../public/plot.js?v=10.8";
import {traitsFor,draw} from "../public/dynamics.js?v=10.8";
import {publicReplayRecord} from "../public/public-replay.js?v=10.8";
const votes=new Set(),duels=new Set(),partners=new Set(),pairs=new Set(),casualties=new Set();
for(let seed=1;seed<=100;seed++){
 const w=new World({seed,durationMinutes:10});
 w.arrive();w.proposals=livingBrothers(w);
 partners.add(chooseSpouse(w));
 w.event("election");w.finishElection();votes.add(w.king);
 pairs.add(rivalPair(w).join("-"));
 duels.add(duelResult(w,["giri","hari"]).winner);
 for(let i=0;i<3;i++){w.event("accident","",true);if(!w.residents.witch.alive)casualties.add(seed);}
 const before=World.restore(w.snapshot());assert.equal(draw(before,"test"),draw(w,"test"));
}
assert.equal(votes.size,5);assert.equal(partners.size,5);assert.equal(duels.size,2);assert.ok(pairs.size>=10);assert.ok(casualties.size>0);
console.log("100 seeds: election winners", [...votes], "partners", [...partners], "Giri/Hari duel winners", [...duels], "distinct pairs",pairs.size,"Nyra fatal-accident seeds",casualties.size);
assert.notDeepEqual(traitsFor(8,"hari"),traitsFor(9,"hari"));
// Complete real 10-minute engine runs. A poor AI cannot make the path fixed.
const outcomes=[],kings=new Set();
for(const seed of [4,19,27,44,82,943]){
 let w=new World({seed,durationMinutes:10,brain:"ai"});w.brain=null;let events=[];
 for(let i=0;i<2400&&w.status==="living";i++){
  // Alternate between kingdoms with and without a god-introduced election.
  if(seed%2===0&&i===520)w.event("election");
  w.advance(250,{allowAI:false});events.push(...w.outbox);w.outbox=[];
 }
 assert.ok(["completed","fallen"].includes(w.status));assert.ok(w.activeMs<=600000);
 if(w.status==="completed"){assert.equal(w.activeMs,600000);assert.ok(livingBrothers(w).includes(w.king));if(w.plot.resolution==="war")assert.equal(livingBrothers(w).length,1);kings.add(w.king);}
 const p=w.publicSnapshot(),replay=p.replay;assert.ok(replay.complete);assert.ok(replay.records.length<=32);assert.ok(JSON.stringify(p).length<350000);assert.ok(JSON.stringify(w.snapshot()).length<550000);
 assert.ok(replay.records.some(e=>e.type==="ending"));assert.ok(replay.records.every(e=>e.seq<=replay.cutoff&&!Object.values(e.frame.residents).some(a=>a.memory||a.trust||a.plan)));
 outcomes.push({seed,status:w.status,king:w.king,branch:w.plot.resolution,nyra:w.residents.witch.alive,brothers:livingBrothers(w).length,chapters:w.plot.completed.length,natural:events.filter(e=>e.type==="crisis").length});
 console.log(outcomes.at(-1));
}
assert.ok(kings.size>=2);assert.ok(outcomes.some(o=>o.branch==="peace"&&o.status==="completed"&&o.brothers>1));assert.ok(outcomes.some(o=>o.branch==="war"&&o.status==="completed"&&o.brothers===1));assert.ok(outcomes.every(o=>o.natural>0));
console.log("PASS variable story branches, 10-minute deadline, natural events, and bounded sanitized public replay.");
