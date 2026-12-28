import {dutyLimit,dutyRows} from "./duties.js?v=10.8";
// Pure story, survival and highlight-selection helpers shared by the world and replay.
const clamp=n=>Math.max(0,Math.min(100,Number(n)||0));
const present=w=>Object.values(w?.residents||{}).filter(a=>a.present);
export function lifeTarget(w){
 const a=present(w),living=a.filter(x=>x.alive),s=w.world||{};
 if(!living.length||w.status==="fallen")return 0;
 const health=living.reduce((sum,x)=>sum+clamp(x.health),0)/living.length;
 const supplies=Math.min(100,Math.max(0,(Number(s.food)||0)*4+(Number(s.produce)||0)*1.5));
 const infrastructure=Math.max(0,100-(s.power?0:35)-(s.secure?0:25)-Math.max(0,Number(s.damage)||0)*8);
 return Math.min(dutyLimit(w),clamp(.34*clamp(s.stability)+.20*health+.14*supplies+.10*clamp(s.morale)+.12*100*living.length/Math.max(1,a.length)+.10*infrastructure));
}
export function lifeValue(w){
 if(!w||w.status==="fallen")return 0;
 return Number.isFinite(w.world?.life)?clamp(w.world.life):lifeTarget(w);
}
export const lifeBand=n=>n<=0?"fallen":n<25?"dying":n<50?"critical":n<75?"strained":"healthy";
export const LIFE_LABELS={healthy:"Healthy",strained:"Under strain",critical:"Critical",dying:"Dying",fallen:"Fallen"};
export function lifeReasons(w){
 const s=w.world||{},a=present(w),living=a.filter(x=>x.alive),reasons=[];
 for(const d of dutyRows(w))if(d.overdue)reasons.push(d.title+" overdue");
 if(s.food<5)reasons.push("Food shortage");if(s.damage>=3||!s.power)reasons.push("Infrastructure failure");if(s.weather==="storm"&&!s.secure)reasons.push("Unsecured storm");if(s.stability<35)reasons.push("Weak stability");if(s.morale<35)reasons.push("Low morale");
 if(living.some(x=>x.health<40))reasons.push("Residents in danger");if(a.length>living.length)reasons.push((a.length-living.length)+" resident"+(a.length-living.length===1?"":"s")+" lost");
 if(living.some(x=>x.jealousy>=30))reasons.push("Growing rivalry");
 return reasons;
}
// Critical, sustained material failure depletes life; otherwise it converges smoothly
// toward actual world conditions. Scale changes by simulated-day speed.
export function advanceLife(w,pace){
 const s=w.world,previous=lifeValue(w),target=lifeTarget(w);
 const severe=s.stability<=12&&(s.food<=2||s.damage>=5||!s.power&&!s.secure||s.morale<=10);
 const next=severe?previous-(1.5+(s.food<=2?1:0)+(s.damage>=5?.4:0))*pace:previous+(target-previous)*Math.min(.2,.17*pace);
 s.life=clamp(next);s.lifeDelta=s.life-previous;return s.life;
}
export function chapter(w){
 const s=w.world||{},a=present(w),alive=a.filter(x=>x.alive);
 if(w.status==="fallen")return {id:"fall",title:"The fall of the kingdom",text:"The last kingdom has fallen. Its chronicle remains."};
 if(w.status==="completed")return {id:"end",title:"The final king",text:alive.length+" of "+a.length+" residents survived the allotted era. "+(w.plot?.resolution==="peace"?"The brothers resolved the succession peacefully.":"The crown was settled by the events of this era.")};
 if(w.meeting?.plotId)return {id:"plot-"+w.meeting.plotId,title:w.meeting.topic,text:"The royal court is gathering or speaking. Their choices and conditions shape the outcome."};
 if(lifeValue(w)<25)return {id:"brink",title:"On the brink",text:"The kingdom is losing its ability to sustain its residents."};
 if(alive.some(x=>x.jealousy>=30))return {id:"rivalry",title:"A divided family",text:"Jealousy threatens the brothers' unity. Their choices will shape the outcome."};
 if(w.arcStage>=4)return {id:"reckoning",title:"The final reckoning",text:"The marriage law, survival and the struggle for the crown must be resolved before the deadline."};
 if(w.election)return {id:"succession",title:"The contested crown",text:"The residents must decide who should rule."};
 if(s.food<5||!s.power||s.damage>=3||(s.weather==="storm"&&!s.secure))return {id:"survival",title:"A kingdom under pressure",text:"Survival depends on food, repairs and cooperation."};
 if(s.partner)return {id:"partnership",title:"The royal marriage",text:"Nyra’s chosen spouse wears the crown. Rivalry or reconciliation remains possible."};
 if(w.arcStage>=3)return {id:"struggle",title:"The struggle for power",text:"The brothers face competing ambitions and must keep the kingdom alive."};
 if(w.proposals?.length)return {id:"courtship",title:"The hearts of the kingdom",text:"Affection and competing ambitions are developing."};
 if(w.residents?.witch?.present)return {id:"stranger",title:"The stranger in the castle",text:"Nyra's decisions may reshape the brothers' future."};
 if(w.day>1)return {id:"rebuilding",title:"Rebuilding the kingdom",text:"The brothers' choices determine whether their home can endure."};
 return {id:"founding",title:"The last brothers",text:"Five brothers inherit a ruined kingdom, each with a duty and a future to choose."};
}
// Key-event index: bounded metadata only, no duplicate event frames. Preserve
// major outcomes and a time-spread sample of recurring events and dialogue.
const GROUP={
 founding:[ "opening",1,100],ending:["ending",1,110],death:["death",6,100],arrival:["arrival",1,96],collapse:["collapse",3,99],
 coronation:["crown",5,92],election:["crown",5,72],vote:["crown",5,52],
 relationship:["relationship",6,94],courtship:["relationship",6,82],
 conflict:["conflict",6,89],peace:["conflict",6,91],
 crisis:["crisis",6,86],tension:["crisis",6,81],god:["crisis",6,78],
 risk:["life",6,90],recovery:["life",6,87],
 chapter:["chapter",5,79],succession:["duties",4,82],coverage:["duties",4,75],
 meeting:["social",4,57],invitation:["social",4,51],speech:["dialogue",9,59],work:["work",4,53]
};
export const MAX_HIGHLIGHTS=32;
export function highlightMeta(e){
 const g=GROUP[e.type];if(!g||!Number.isSafeInteger(e.seq)||e.seq<1)return null;
 let priority=g[2];const t=String(e.text||"");
 if(e.type==="speech"&&/\b(crown|vote|king|repair|storm|food|hunger|love|marry|peace|brother|nyra|witch|survive|protect)\b/i.test(t))priority+=13;
 if(e.type==="work"&&/repair|secured|invented|malfunction/i.test(t))priority+=15;
 return {seq:e.seq,at:Number(e.at)||0,day:Number(e.day)||1,type:e.type,group:g[0],priority};
}
const uniq=a=>[...new Map(a.filter(Boolean).map(x=>[x.seq,x])).values()].sort((a,b)=>a.seq-b.seq);
function spread(items,limit){
 const sorted=uniq(items);if(sorted.length<=limit)return sorted;if(limit===1)return [sorted.slice().sort((a,b)=>b.priority-a.priority||a.seq-b.seq)[0]];
 const chosen=[sorted[0],sorted.at(-1)],span=Math.max(1,sorted.at(-1).seq-sorted[0].seq);
 while(chosen.length<limit){
  const left=sorted.filter(x=>!chosen.some(c=>c.seq===x.seq));
  left.sort((a,b)=>{
   const score=x=>x.priority+80*Math.min(...chosen.map(c=>Math.abs(c.seq-x.seq)))/span;
   return score(b)-score(a)||a.seq-b.seq;
  });chosen.push(left[0]);
 }
 return uniq(chosen);
}
export function rememberHighlight(index,entry){
 const item=highlightMeta(entry);if(!item)return index;
 const limit=GROUP[entry.type][1],other=index.filter(x=>x.group!==item.group),same=index.filter(x=>x.group===item.group);
 return uniq([...other,...spread([...same,item],limit)]);
}
export function selectHighlights(index,limit=MAX_HIGHLIGHTS){
 const all=uniq(index),mandatory=all.filter(x=>["opening","ending","death","arrival","collapse"].includes(x.group));
 if(all.length<=limit)return all;
 const chosen=mandatory.slice(0,limit);
 const add=x=>{if(x&&chosen.length<limit&&!chosen.some(y=>y.seq===x.seq))chosen.push(x)};
 const groups=[...new Set(all.map(x=>x.group))].filter(g=>!["opening","ending","death","arrival","collapse"].includes(g));
 // At least one example of each available arc, then balance priority and time coverage.
 for(const g of groups.sort((a,b)=>Math.max(...all.filter(x=>x.group===b).map(x=>x.priority))-Math.max(...all.filter(x=>x.group===a).map(x=>x.priority))))add(all.filter(x=>x.group===g).sort((a,b)=>b.priority-a.priority||a.seq-b.seq)[0]);
 const span=Math.max(1,all.at(-1).seq-all[0].seq);
 while(chosen.length<limit){
  const left=all.filter(x=>!chosen.some(c=>c.seq===x.seq));if(!left.length)break;
  const score=x=>x.priority+70*Math.min(...chosen.map(c=>Math.abs(c.seq-x.seq)))/span-3*chosen.filter(c=>c.group===x.group).length;
  left.sort((a,b)=>score(b)-score(a)||a.seq-b.seq);add(left[0]);
 }
 return uniq(chosen);
}
export function indexHistory(events){return events.reduce((index,e)=>rememberHighlight(index,e),[])}
