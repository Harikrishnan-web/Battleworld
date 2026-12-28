// Per-kingdom seeded randomness. Persist the draw counter so a refresh cannot reroll outcomes.
export function freshSeed(){try{return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];}catch{return (Math.random()*4294967296)>>>0;}}
export function value(seed,key){
 let h=(seed^0x9e3779b9)>>>0;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),0x85ebca6b)>>>0;
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;
}
export function draw(w,label="event"){const counter=w.plot.counter||0;w.plot.counter=counter+1;return value(w.plot.seed,label+":"+counter);}
export const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
export const traitKeys=["strength","strategy","charisma","empathy","ambition","resilience"];
const archetypes={
 hari:[62,82,61,61,83,62],jeeva:[86,57,57,76,53,87],akshay:[52,88,54,50,70,57],
 sugu:[57,60,88,68,61,65],giri:[56,73,69,89,51,70],witch:[53,74,71,82,57,64]
};
export function traitsFor(seed,id){
 const base=archetypes[id]||archetypes.hari;
 // Large but bounded variation leaves each recognizable and makes advantage relative.
 return Object.fromEntries(traitKeys.map((k,i)=>[k,Math.round(clamp(base[i]+(value(seed,id+":"+k)-.5)*56,22,98))]));
}
export function weighted(w,items,score,label){
 if(!items.length)return null;const weights=items.map(x=>Math.max(.01,Number(score(x))||0)),total=weights.reduce((a,b)=>a+b,0);
 let point=draw(w,label)*total;for(let i=0;i<items.length;i++){point-=weights[i];if(point<0)return items[i];}return items.at(-1);
}
const living=w=>Object.values(w.residents).filter(a=>a.present&&a.alive&&a.id!=="witch");
export function support(w,id){
 const others=living(w).filter(a=>a.id!==id);
 return others.length?others.reduce((sum,a)=>sum+(a.trust?.[id]??50),0)/others.length:55;
}
export function electionChoice(w,voter,candidates){
 const a=w.residents[voter],traits=a?.traits||{};
 return weighted(w,candidates,id=>{
  const b=w.residents[id],t=b.traits||{};
  return 8+(a?.trust?.[id]??55)*.5+support(w,id)*.3+(t.strategy||50)*.12+(t.charisma||50)*.16+(b.advantageXP||0)*.2+(id===voter?(traits.ambition||50)*.24:0);
 }, "ballot:"+voter);
}
export function tensionLevel(w){
 const people=living(w);if(people.length<2)return 0;
 const envy=people.reduce((s,a)=>s+a.jealousy,0)/people.length;
 const ambition=people.reduce((s,a)=>s+(a.traits?.ambition||50),0)/people.length;
 const trust=people.reduce((s,a)=>s+support(w,a.id),0)/people.length;
 const empathy=people.reduce((s,a)=>s+(a.traits?.empathy||50),0)/people.length;
 return clamp(35+envy*.7+(ambition-50)*.45+(55-trust)*.8+(50-empathy)*.4+(65-w.world.stability)*.25+(w.plot.violence||0)*6-(w.plot.peaceActs||0)*7);
}
export function decideResolution(w){
 const tension=tensionLevel(w),nyraLost=w.residents.witch.present&&!w.residents.witch.alive;
 const probability=clamp(.25+tension/120-(nyraLost?.38:0),.12,.9);
 return draw(w,"resolution")<probability?"war":"peace";
}
export function shouldChallenge(w){
 const tension=tensionLevel(w);
 return draw(w,"challenge-or-truce")<clamp(.15+tension/115,.08,.93);
}
export function naturalEvent(w){
 // A varied mixture of calm, aid, crises and accidents, weighted by physical state.
 const s=w.world,choices=["calm","festival","storm","outage","shortage","damage","accident"];
 return weighted(w,choices,k=>({calm:18,festival:18,storm:s.secure?15:7,outage:s.power?12:4,shortage:s.food>8?12:4,damage:13,accident:12+(s.damage||0)*2}[k]),"natural-event");
}
export function nextPulse(w){return w.fraction+.12+draw(w,"pulse-spacing")*.095;}
