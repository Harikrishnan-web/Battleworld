// Mandatory story beats and clearly identified procedural dialogue. No provider
// credentials, network calls, or direct mutations. World validates and executes.
export const BEATS=[
 {id:"opening",at:0,title:"The last five brothers"},
 {id:"welcome",at:.12,title:"Nyra enters the kingdom"},
 {id:"confessions",at:.27,title:"The brothers confess their love"},
 {id:"choice",at:.40,title:"Nyra chooses a husband"},
 {id:"feud",at:.50,title:"The disputed marriage"},
 {id:"duel-1",at:.56,title:"The first challenge"},
 {id:"duel-2",at:.66,title:"The divided throne"},
 {id:"duel-3",at:.76,title:"The dwindling dynasty"},
 {id:"duel-4",at:.86,title:"The last challenge"},
 {id:"final",at:.94,title:"The last surviving king"}
];
export const BROTHER_IDS=["hari","jeeva","akshay","sugu","giri"];
const NAMES={hari:"Hari",jeeva:"Jeeva",akshay:"Akshay",sugu:"Sugu",giri:"Giri",witch:"Nyra"};
const name=id=>NAMES[id]||"the kingdom";
const alive=(w,id)=>w.residents[id]?.present&&w.residents[id]?.alive;
export const livingBrothers=w=>BROTHER_IDS.filter(id=>alive(w,id));
export const newPlot=(seed=Math.floor(Math.random()*0x7fffffff))=>({seed:seed>>>0,next:0,completed:[],skipped:[],chosen:null,duels:0});
function variation(seed,key){
 let h=seed>>>0;for(const ch of key)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return (h%10000)/10000;
}
function rank(w,ids,score,key){return [...ids].sort((a,b)=>score(b)-score(a)||variation(w.plot.seed,key+b)-variation(w.plot.seed,key+a));}
export function chooseSpouse(w){
 const ids=livingBrothers(w).filter(id=>w.proposals.includes(id));if(!ids.length)return null;
 const n=w.residents.witch;
 // Affection, demonstrated care, health and individual preferences all matter.
 const score=id=>{const a=w.residents[id],work=Object.keys(a.workLog||{}).length;return .7*(n.trust[id]??50)+.3*(a.trust.witch??50)+.12*a.mood+.08*a.health+Math.min(work,4)*2+26*variation(w.plot.seed,"affection"+id);};
 return rank(w,ids,score,"spouse")[0];
}
export function rivalPair(w){
 const ids=livingBrothers(w);if(ids.length<2)return null;
 const challenger=rank(w,ids,id=>w.residents[id].jealousy+20*variation(w.plot.seed,"challenge"+w.plot.duels+id)+(id!==w.king?40:0),"rival")[0];
 const opponents=ids.filter(id=>id!==challenger);
 const opponent=rank(w,opponents,id=>id===w.king?65:Math.max(0,70-(w.residents[challenger].trust[id]??50))+20*variation(w.plot.seed,"opponent"+w.plot.duels+id),"opponent")[0];
 return [challenger,opponent];
}
export function duelResult(w,[a,b]){
 const strength=id=>{const r=w.residents[id];return .65*r.health+.20*r.energy+(id==="jeeva"?6:0)+(id==="hari"?3:0)+45*variation(w.plot.seed,"duel"+w.plot.duels+id);};
 const winner=strength(a)>=strength(b)?a:b;return {winner,loser:winner===a?b:a};
}
const opening={
 hari:"We inherited ruins. Let's build a kingdom worth defending.",
 jeeva:"I'll grow food and guard our home.",
 akshay:"I'll fix the machinery. Efficiently, preferably from a chair.",
 sugu:"Five brothers, one castle. Even a shark knows teamwork matters.",
 giri:"We need food, music, and patience. A crown alone feeds nobody."
};
const welcome={
 hari:"Welcome, Nyra. Our castle has room for another survivor.",
 jeeva:"You are safe here. I'll watch the gates.",
 akshay:"An herbalist? Excellent. Someone finally understands preventative maintenance.",
 sugu:"A witch in our castle? Suddenly the shark jokes seem less mysterious.",
 giri:"You owe us nothing. Share our hearth and your wisdom.",
 witch:"I am Nyra. I seek shelter, friendship, and the freedom to choose my future."
};
const confessions={
 hari:"Nyra, I love your courage. Would you build a future with me?",
 jeeva:"Nyra, I care about you. I would stand beside you.",
 akshay:"Nyra, you're the one person I'll willingly leave my chair for. I love you.",
 sugu:"Nyra, my heart isn't a shark joke. I truly love you.",
 giri:"Nyra, you bring harmony to my life. I love you; choose freely."
};
const grievances={
 hari:"I built this kingdom. The marriage law should not erase my claim.",
 jeeva:"I worked for everyone. How is this fair?",
 akshay:"So all my work counts less than one marriage? That's absurd.",
 sugu:"The throne turned us into sharks. I refuse to be overlooked.",
 giri:"I sought peace, yet I cannot ignore what this law has cost us."
};
const line=(speaker,say,target="",action="speak")=>({speaker,say,target,action,source:"story"});
export function storyScene(w,beat){
 const brothers=livingBrothers(w),nyra=alive(w,"witch"),all=nyra?[...brothers,"witch"]:brothers;
 const audience=all.filter(id=>alive(w,id));
 if(!audience.length)return null;
 let lines=[],after=null,ids=audience,room="throne";
 if(beat.id==="opening") {ids=brothers;lines=ids.map((id,i)=>line(id,opening[id],ids[(i+1)%ids.length]));}
 else if(beat.id==="welcome"){
  if(!nyra)return null;
  lines=[line("witch",welcome.witch,brothers[0]),...brothers.map(id=>line(id,welcome[id],"witch"))];
 }else if(beat.id==="confessions"){
  if(!nyra)return null;
  lines=[line("witch","Tell me honestly how you feel. My choice will be my own.",brothers[0]),...brothers.map(id=>line(id,confessions[id],"witch","court")),line("witch","I hear each of you. I need time to decide whom I love.",brothers.at(-1))];
 }else if(beat.id==="choice"){
  if(!nyra||w.plot.chosen)return null;
  // Catch up only if an earlier old save missed a confession.
  for(const id of brothers.filter(id=>!w.proposals.includes(id)))lines.push(line(id,confessions[id],"witch","court"));
  // The choice is evaluated at playback after those confessions, not when queued.
  lines.push({...line("witch","",brothers[0],"choose"),});
  after={kind:"coronation"};
 }else if(beat.id==="feud"){
  const ruler=w.king;lines=[...brothers.filter(id=>id!==ruler).map(id=>line(id,grievances[id],ruler)),...(ruler?[line(ruler,"Nyra chose freely. I will defend the crown and our home.",brothers.find(id=>id!==ruler))]:[]),...(nyra?[line("witch","My heart isn't a prize. Do not destroy your family over my choice.",ruler)]:[])];
  after={kind:"feud"};
 }else if(beat.id.startsWith("duel-")){
  const pair=rivalPair(w);if(!pair)return null;const [a,b]=pair;ids=nyra?[a,b,"witch"]:[a,b];room="throne";
  lines=[line(a,"I challenge your claim, "+name(b)+". This dispute cannot continue.",b),line(b,"I won't surrender my future to jealousy. Let the kingdom decide.",a),...(nyra?[line("witch","Stop! The throne is not worth another brother's life.",a)]:[])];
  after={kind:"duel",pair};
 }else if(beat.id==="final"){
  const ruler=w.king||brothers[0];if(!ruler)return null;
  ids=nyra?[ruler,"witch"]:[ruler];lines=[line(ruler,"The crown remains, but our brothers are gone. I must keep this kingdom alive.",nyra?"witch":""),...(nyra?[line("witch","We remember them. Let the price of this crown never be forgotten.",ruler)]:[])];
 }
 return {ids,lines,after,room,topic:beat.title};
}
// Dialogue is grounded in current conditions and individual roles. Use only when
// a real Gemini line isn't ready. This is NOT an AI-generated response.
const topics={
 food:{hari:"How can we stretch our food supplies?",jeeva:"I'll check the garden and help gather crops.",akshay:"Check the storehouse before wasting effort.",sugu:"Even sharks ration meals when fish are scarce.",giri:"I'll plan meals around what we have.",witch:"I can help find edible plants and care for the hungry."},
 repair:{hari:"We need the equipment working before another failure.",jeeva:"I'll lend a hand with the heavy work.",akshay:"I'll inspect the fault before replacing anything.",sugu:"A shark would fix the leak before counting the fish.",giri:"Let's prioritize the repairs that keep everyone safe.",witch:"I'll tend anyone injured while you repair the castle."},
 storm:{hari:"Secure the castle before the storm worsens.",jeeva:"I'll help secure the doors.",akshay:"Check the weak points first. That's quicker.",sugu:"No one wants our castle becoming an aquarium.",giri:"Keep the food dry and the halls safe.",witch:"I'll help care for anyone caught in the storm."},
 crown:{hari:"The crown means responsibility, not entitlement.",jeeva:"I judge actions, not titles.",akshay:"The rules only matter if they make sense to everyone.",sugu:"A throne isn't worth a feeding frenzy.",giri:"We must balance justice with the cost of anger.",witch:"My choice was mine. Your rivalry is your responsibility."},
 work:{hari:"What can we improve while the castle is holding?",jeeva:"I'll work where I'm needed.",akshay:"Let's find the simplest thing that makes a difference.",sugu:"Even a shark needs teamwork to hunt efficiently.",giri:"I will keep supplies and spirits balanced.",witch:"I'll listen, contribute, and protect my independence."}
};
const reply={
 hari:["{name}, that gives me a useful direction.","{name}, let's use that idea and protect the others."],
 jeeva:["Understood, {name}. I'll help.","{name}, good point. Let's act."],
 akshay:["{name}, that sounds easier than my first plan.","Fair, {name}. We can avoid unnecessary work."],
 sugu:["{name}, finally a plan with more brains than teeth.","{name}, that's a better idea than circling the problem like sharks."],
 giri:["{name}, we should consider the consequences as well.","{name}, cooperation will serve us better than pride."],
 witch:["{name}, I appreciate hearing your view.","{name}, I want our choices to reflect kindness, not obligation."]
};
export function localDialogue(w,m){
 const ids=m.joined.filter(id=>alive(w,id)&&!m.done.includes(id));if(ids.length<2)return [];
 const sorted=ids.sort((a,b)=>(w.residents[a].lastSpokeTick??-1)-(w.residents[b].lastSpokeTick??-1));
 const last=m.turns.at(-1)?.actor;if(sorted[0]===last)sorted.push(sorted.shift());
 const topic=w.world.food<6?"food":!w.world.power||w.world.damage>=3?"repair":!w.world.secure?"storm":w.arcStage>=3&&w.living.some(a=>a.jealousy>=30)?"crown":"work";
 const turns=[];
 for(let i=0;i<sorted.length;i++){
  const id=sorted[i],target=i>0?sorted[i-1]:sorted[1],base=topics[topic][id],variationIndex=Math.floor(variation(w.plot.seed,id+w.tick+i)*2);
  const say=i===0?base:(variationIndex?name(target)+", "+base:base);
  turns.push({...line(id,say,target),source:"rules",stance:"neutral"});
 }
 for(let i=0;i<sorted.length;i++){
  const id=sorted[i],target=sorted[(i+sorted.length-1)%sorted.length],phrase=reply[id][Math.floor(variation(w.plot.seed,"reply"+id+w.tick)*2)];
  turns.push({...line(id,phrase.replace("{name}",name(target)),target),source:"rules",stance:"neutral"});
 }
 return turns;
}
