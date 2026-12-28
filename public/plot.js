import {freshSeed,value,draw,weighted,decideResolution,tensionLevel,shouldChallenge,support} from "./dynamics.js?v=10.8";
import {freshLine} from "./dialogue.js?v=10.8";
// Mandatory story beats and clearly identified procedural dialogue. No provider
// credentials, network calls, or direct mutations. World validates and executes.
export const BEATS=[
 {id:"opening",at:0,title:"The last five brothers"},
 {id:"welcome",at:.12,title:"Nyra enters the kingdom"},
 {id:"confessions",at:.27,title:"The brothers confess their love"},
 {id:"choice",at:.40,title:"Nyra chooses a husband"},
 {id:"feud",at:.50,title:"A decision about the crown"},
 {id:"duel-1",at:.56,title:"The first reckoning"},
 {id:"duel-2",at:.66,title:"A turning point"},
 {id:"duel-3",at:.76,title:"The uneasy kingdom"},
 {id:"duel-4",at:.86,title:"The final decision"},
 {id:"final",at:.94,title:"The end of the era"}
];
export const BROTHER_IDS=["hari","jeeva","akshay","sugu","giri"];
const NAMES={hari:"Hari",jeeva:"Jeeva",akshay:"Akshay",sugu:"Sugu",giri:"Giri",witch:"Nyra"};
const name=id=>NAMES[id]||"the kingdom";
const alive=(w,id)=>w.residents[id]?.present&&w.residents[id]?.alive;
export const livingBrothers=w=>BROTHER_IDS.filter(id=>alive(w,id));
export const scheduleFor=seed=>BEATS.map((b,i)=>i===0||i===BEATS.length-1?b.at:Math.max(0,b.at+(value(seed,"milestone:"+b.id)-.5)*.028));
export const newPlot=(seed=freshSeed())=>({version:2,seed:seed>>>0,schedule:scheduleFor(seed),counter:0,next:0,completed:[],skipped:[],chosen:null,duels:0,peaceActs:0,violence:0,resolution:null,outcomes:[],nextPulse:.19+value(seed,"first-pulse")*.08});
const variation=value;
export function advantageScore(w,id){
 const a=w.residents[id],skill=Math.min(100,Number(a.advantageXP)||0),social=support(w,id),t=a.traits||{};
 const unique={hari:(t.strategy||50)*.15+skill*.09,jeeva:(t.strength||50)*.16+(t.resilience||50)*.07,akshay:(t.strategy||50)*.17+skill*.08,sugu:(t.charisma||50)*.16+social*.08,giri:(t.empathy||50)*.15+social*.08}[id]||0;
 return {skill,support:social,bonus:unique+skill*.11+social*.09};
}
export function chooseSpouse(w){
 const ids=livingBrothers(w).filter(id=>w.proposals.includes(id));if(!ids.length||!alive(w,"witch"))return null;
 const n=w.residents.witch;
 // Choice depends on actual affection, reliability and Nyra's individual preferences.
 return weighted(w,ids,id=>{
  const a=w.residents[id],t=a.traits||{},work=Object.keys(a.workLog||{}).length;
  return 8+Math.pow((n.trust[id]??50)/20,2)+(a.trust.witch??50)*.25+(t.empathy||50)*.2+(t.charisma||50)*.16+work*2+(a.advantageXP||0)*.2;
 },"nyra-choice");
}
export function rivalPair(w){
 const ids=livingBrothers(w);if(ids.length<2)return null;
 const challenger=weighted(w,ids,id=>{const a=w.residents[id];return 10+a.jealousy+(a.traits?.ambition||50)*.6+(id!==w.king?20:0);},"challenger");
 const opponent=weighted(w,ids.filter(id=>id!==challenger),id=>{const a=w.residents[challenger],b=w.residents[id];return 8+(100-(a.trust[id]??50))*.8+b.jealousy*.4+(id===w.king?32:0);},"opponent");
 return [challenger,opponent];
}
export function duelResult(w,[a,b]){
 const strength=id=>{const r=w.residents[id],t=r.traits||{};return Math.max(5,.35*r.health+.16*r.energy+.32*(t.strength||50)+.20*(t.strategy||50)+.10*(t.resilience||50)+advantageScore(w,id).bonus);};
 const A=strength(a),B=strength(b),probability=Math.max(.16,Math.min(.84,A*A/(A*A+B*B)));
 const winner=draw(w,"duel:"+a+":"+b)<probability?a:b;
 return {winner,loser:winner===a?b:a};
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
const alternate={
 opening:{hari:["Our first job is to make this ruin a home.","The crown means nothing unless the five of us rebuild."],jeeva:["I'll keep the garden productive and stay ready to help.","Food and discipline. We can start with those."],akshay:["I'll maintain the machinery, but we should stop wasting effort.","Give me a fault report. I'll find the quickest fix."],sugu:["Five brothers in one castle. Let's keep the shark tank friendly.","I'll keep us laughing while we work. No feeding frenzy."],giri:["Meals, patience and music will make this place livable.","We must protect our supplies before praising the crown."]},
 welcome:{hari:["You can stay here, Nyra. We are rebuilding from almost nothing.","Nyra, what would make this castle feel like a home?"],jeeva:["If you need help, ask me.","Welcome. I'll make sure you have a safe place."],akshay:["A herbalist could save us plenty of trouble.","Tell me what equipment you need."],sugu:["The castle has a guest! I'll keep the shark jokes tasteful.","Nyra, welcome. Don't let these brothers scare you off."],giri:["Sit with us. You can stay without owing anyone a thing.","We have music and food to share."],witch:["I came for refuge, not a throne. I will choose my own future.","Let me help your kingdom, but my decisions remain mine."]},
 confessions:{hari:["Nyra, I want to share my future with you. I love you.","I love you, Nyra. Build something lasting with me, if you wish."],jeeva:["Nyra, I love you. I mean those words.","I rarely say this, Nyra, but I love you."],akshay:["I love you, Nyra. You're worth the effort.","No clever shortcut here, Nyra. I love you."],sugu:["No shark jokes for this, Nyra. I love you.","Nyra, you've made me laugh at myself. I love you."],giri:["Nyra, I love you. Whatever you choose, I respect it.","My heart has found harmony with you, Nyra. I love you."]},
 feud:{hari:["I feel my years of work have been ignored.","I cannot accept that my claim has no value."],jeeva:["I kept us fed. I want my effort to count.","I won't pretend the decision feels fair."],akshay:["This law rewards marriage over competence. Why?","Look at what each of us has actually contributed."],sugu:["I thought we were brothers, not rivals circling a prize.","The throne has brought out our worst instincts."],giri:["The law is tearing our family apart.","This decision has raised questions about justice."]}};
const variant=(w,key,id,base)=>{const options=[base,...(alternate[key]?.[id]||[])];return options[Math.floor(variation(w.plot.seed,key+id)*options.length)];};

export function storyScene(w,beat){
 const brothers=livingBrothers(w).sort((a,b)=>value(w.plot.seed,beat.id+a)-value(w.plot.seed,beat.id+b)),nyra=alive(w,"witch"),all=nyra?[...brothers,"witch"]:brothers;
 const audience=all.filter(id=>alive(w,id));
 if(!audience.length)return null;
 let lines=[],after=null,ids=audience,room="throne";
 if(beat.id==="opening") {ids=brothers;lines=ids.map((id,i)=>line(id,variant(w,"opening",id,opening[id]),ids[(i+1)%ids.length]));}
 else if(beat.id==="welcome"){
  if(!nyra)return null;
  lines=[line("witch",variant(w,"welcome","witch",welcome.witch),brothers[0]),...brothers.map(id=>line(id,variant(w,"welcome",id,welcome[id]),"witch"))];
 }else if(beat.id==="confessions"){
  if(!nyra)return null;
  lines=[line("witch","Tell me honestly how you feel. My choice will be my own.",brothers[0]),...brothers.map(id=>line(id,variant(w,"confessions",id,confessions[id]),"witch","court")),line("witch","I hear each of you. I need time to decide whom I love.",brothers.at(-1))];
 }else if(beat.id==="choice"){
  if(!nyra||w.plot.chosen)return null;
  // Catch up only if an earlier old save missed a confession.
  for(const id of brothers.filter(id=>!w.proposals.includes(id)))lines.push(line(id,variant(w,"confessions",id,confessions[id]),"witch","court"));
  // The choice is evaluated at playback after those confessions, not when queued.
  lines.push({...line("witch","",brothers[0],"choose"),});
  after={kind:"coronation"};
 }else if(beat.id==="feud"){
  const ruler=w.king||brothers[0];
  const direction=w.plot.resolution||decideResolution(w);
  const listeners=brothers.filter(id=>id!==ruler);
  if(direction==="war"){
   lines=[...listeners.map(id=>line(id,nyra?variant(w,"feud",id,grievances[id]):"We have lost Nyra, and I still believe our claims must be resolved.",ruler)),...(ruler?[line(ruler,"The crown will not settle every dispute. Tell me what you want.",listeners[0])]:[]),...(nyra?[line("witch","My choice was mine alone. Your rivalry is not my responsibility.",ruler)]:[])];
  }else{
   lines=[...listeners.map(id=>line(id,({hari:"I would rather rebuild than lose my family.",jeeva:"We can choose restraint.",akshay:"Destroying our workforce is a terrible plan.",sugu:"No throne is worth losing every brother.",giri:"Let us choose reconciliation, not vengeance."})[id],ruler)),...(ruler?[line(ruler,"Then let us settle our claims without bloodshed.",listeners[0])]:[]),...(nyra?[line("witch","I will support a peace that respects our choices.",ruler)]:[])];
  }
  after={kind:"outlook",direction};
 }else if(beat.id.startsWith("duel-")){
  const pair=rivalPair(w);if(!pair)return null;const [a,b]=pair;
  const direction=w.plot.resolution||decideResolution(w);
  const challenge=direction==="war"&&(shouldChallenge(w)||beat.id==="duel-4"||livingBrothers(w).length===2);
  ids=nyra?[a,b,"witch"]:[a,b];room=challenge?"throne":draw(w,"peace-room")<.5?"hall":"courtyard";
  if(challenge){
   const ta=["I cannot accept your claim, "+name(b)+".","I believe I can lead better than you, "+name(b)+".","Our dispute has gone too far, "+name(b)+".","I challenge your right to rule, "+name(b)+"."];
   const tb=["I won't let a title decide my worth.","I won't surrender without testing my claim.","You have a choice: step back, or face me.","I won't abandon the kingdom to a rival."];
   lines=[line(a,ta[Math.floor(draw(w,"challenge-line")*ta.length)],b),line(b,tb[Math.floor(draw(w,"response-line")*tb.length)],a),...(nyra?[line("witch","Do not pretend violence is the only answer.",a)]:[])];
   after={kind:"duel",pair};
  }else{
   const proposals=["Let us divide responsibilities instead of the family.","I propose we put the kingdom ahead of our own claims.","We can settle disagreements without another loss.","Can we agree on the next ruler's duties?"];
   lines=[line(a,proposals[Math.floor(draw(w,"peace-proposal")*proposals.length)],b),line(b,nyra?"I will listen, but our commitments must be real.":"Her loss reminds me that another death will not help.",a),...(nyra?[line("witch","Choose a solution you can actually live with.",b)]:[])];
   const conflictContext=!nyra&&w.residents.witch.present?"The brothers remember Nyra":w.world.food<9?"The council addresses hunger":!w.world.power||w.world.damage>=3?"An urgent repair council":w.world.morale<40?"The family seeks reconciliation":"A council seeks agreement";after={kind:"parley",pair,topic:conflictContext,callVote:direction==="peace"&&draw(w,"council-vote")<.4};
  }
 }else if(beat.id==="final"){
  const ruler=w.king||brothers[0];if(!ruler)return null;
  ids=nyra?[ruler,"witch"]:[ruler];const peaceful=brothers.length>1;
  lines=[line(ruler,peaceful?"We have a crown, and we have each other. Let the kingdom live.":"I hold the crown now. I will remember what it cost.",nyra?"witch":""),...(nyra?[line("witch",peaceful?"Let our choices make this home worth preserving.":"I hope the next era brings more peace.",ruler)]:[])];
 }

 return {ids,lines,after,room,topic:after?.kind==="duel"?"A contested challenge":after?.kind==="parley"?after.topic:beat.title};
}
// One local reply at a time, selected from live context and recent speech.
export function localDialogue(w,m){
 const ids=m.joined.filter(id=>alive(w,id)&&!m.done.includes(id));
 const last=m.turns.at(-1),sorted=ids.filter(id=>id!==last?.actor).sort((a,b)=>(w.residents[a].lastSpokeTick??-1)-(w.residents[b].lastSpokeTick??-1));
 for(const id of sorted){
  const target=last?.actor&&last.actor!==id?last.actor:ids.find(x=>x!==id);
  const say=freshLine(w,id,target,m.topic,last?.text);
  if(say)return [{speaker:id,target,say,action:"speak",source:"rules",stance:"neutral"}];
 }
 return [];
}
