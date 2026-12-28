import assert from "node:assert/strict";
import {World} from "../public/environment.js?v=10.8";
import {livingBrothers} from "../public/plot.js?v=10.8";
// Find a naturally occurring loss and peaceful succession without God input.
// This uses deterministic seeds only for regression reproduction.
let result=null,losses=0;
for(let seed=1;seed<=100;seed++){
 const w=new World({seed,durationMinutes:10,brain:"ai"});let natural=0,death=false;
 for(let i=0;i<2400&&w.status==="living";i++){
  w.advance(250,{allowAI:false});
  for(const e of w.outbox){if(e.type==="crisis")natural++;if(e.type==="death"&&e.actor==="witch")death=true;}
  w.outbox=[];
 }
 if(death)losses++;
 if(death&&w.status==="completed"&&w.plot.resolution==="peace"&&livingBrothers(w).length>1){
  result={seed,king:w.king,brothers:livingBrothers(w),natural,activeMs:w.activeMs};break;
 }
}
assert.ok(result,"Expected at least one natural Nyra-loss and peace branch across seeded eras");
assert.equal(result.activeMs,600000);
console.log("PASS natural Nyra death followed by peace:",result,"loss runs encountered:",losses);
