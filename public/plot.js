import {freshLine} from "./dialogue.js?v=10.7";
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
// Earned readiness, reputation and support diversify the crown contest.
export function advantageScore(w,id){
 const a=w.residents[id],skill=Math.min(100,Number(a.advantageXP)||0);
 const supporters=Object.values(w.residents).filter(b=>b.id!==id&&b.present&&b.alive);
 const support=supporters.length?supporters.reduce((v,b)=>v+(b.trust?.[id]??50),0)/supporters.length:50;
 const trait={hari:12,jeeva:15,akshay:13,sugu:11,giri:11}[id]||0;
 const unique={hari:skill*.15,jeeva:a.health*.11+a.energy*.05,akshay:skill*.19,sugu:support*.18,giri:support*.13+skill*.08}[id]||0;
 return {skill,support,bonus:trait+skill*.16+support*.08+unique};
}
export function chooseSpouse(w){
 const ids=livingBrothers(w).filter(id=>w.proposals.includes(id));if(!ids.length)return null;
 const n=w.residents.witch;
 // Affection, demonstrated care, health and individual preferences all matter.
 const score=id=>{const a=w.residents[id],work=Object.keys(a.workLog||{}).length;return .7*(n.trust[id]??50)+.3*(a.trust.witch??50)+.12*a.mood+.08*a.health+Math.min(work,4)*2+advantageScore(w,id).skill*.12+18*variation(w.plot.seed,"affection"+id);};
 return rank(w,ids,score,"spouse")[0];
}
export function rivalPair(w){
 const ids=livingBrothers(w);if(ids.length<2)return null;
 const challenger=rank(w,ids,id=>w.residents[id].jealousy+advantageScore(w,id).bonus*.45+20*variation(w.plot.seed,"challenge"+w.plot.duels+id)+(id!==w.king?40:0),"rival")[0];
 const opponents=ids.filter(id=>id!==challenger);
 const opponent=rank(w,opponents,id=>id===w.king?65:Math.max(0,70-(w.residents[challenger].trust[id]??50))+20*variation(w.plot.seed,"opponent"+w.plot.duels+id),"opponent")[0];
 return [challenger,opponent];
}
export function duelResult(w,[a,b]){
 const strength=id=>{const r=w.residents[id];return .55*r.health+.20*r.energy+advantageScore(w,id).bonus+35*variation(w.plot.seed,"duel"+w.plot.duels+id);};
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
const alternate={
 opening:{hari:["Our first job is to make this ruin a home.","The crown means nothing unless the five of us rebuild."],jeeva:["I'll keep the garden productive and stay ready to help.","Food and discipline. We can start with those."],akshay:["I'll maintain the machinery, but we should stop wasting effort.","Give me a fault report. I'll find the quickest fix."],sugu:["Five brothers in one castle. Let's keep the shark tank friendly.","I'll keep us laughing while we work. No feeding frenzy."],giri:["Meals, patience and music will make this place livable.","We must protect our supplies before praising the crown."]},
 welcome:{hari:["You can stay here, Nyra. We are rebuilding from almost nothing.","Nyra, what would make this castle feel like a home?"],jeeva:["If you need help, ask me.","Welcome. I'll make sure you have a safe place."],akshay:["A herbalist could save us plenty of trouble.","Tell me what equipment you need."],sugu:["The castle has a guest! I'll keep the shark jokes tasteful.","Nyra, welcome. Don't let these brothers scare you off."],giri:["Sit with us. You can stay without owing anyone a thing.","We have music and food to share."],witch:["I came for refuge, not a throne. I will choose my own future.","Let me help your kingdom, but my decisions remain mine."]},
 confessions:{hari:["Nyra, I want to share my future with you. I love you.","I love you, Nyra. Build something lasting with me, if you wish."],jeeva:["Nyra, I love you. I mean those words.","I rarely say this, Nyra, but I love you."],akshay:["I love you, Nyra. You're worth the effort.","No clever shortcut here, Nyra. I love you."],sugu:["No shark jokes for this, Nyra. I love you.","Nyra, you've made me laugh at myself. I love you."],giri:["Nyra, I love you. Whatever you choose, I respect it.","My heart has found harmony with you, Nyra. I love you."]},
 feud:{hari:["I feel my years of work have been ignored.","I cannot accept that my claim has no value."],jeeva:["I kept us fed. I want my effort to count.","I won't pretend the decision feels fair."],akshay:["This law rewards marriage over competence. Why?","Look at what each of us has actually contributed."],sugu:["I thought we were brothers, not rivals circling a prize.","The throne has brought out our worst instincts."],giri:["The law is tearing our family apart.","This decision has raised questions about justice."]}};
const variant=(w,key,id,base)=>{const options=[base,...(alternate[key]?.[id]||[])];return options[Math.floor(variation(w.plot.seed,key+id)*options.length)];};

export function storyScene(w,beat){
 const brothers=livingBrothers(w),nyra=alive(w,"witch"),all=nyra?[...brothers,"witch"]:brothers;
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
  const ruler=w.king;lines=[...brothers.filter(id=>id!==ruler).map(id=>line(id,variant(w,"feud",id,grievances[id]),ruler)),...(ruler?[line(ruler,"Nyra chose freely. I will defend the crown and our home.",brothers.find(id=>id!==ruler))]:[]),...(nyra?[line("witch","My heart isn't a prize. Do not destroy your family over my choice.",ruler)]:[])];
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
