import {retainReplay,publicReplay} from "./public-replay.js?v=10.8";
import {traitsFor,value,draw,weighted,electionChoice,decideResolution,tensionLevel,naturalEvent,nextPulse} from "./dynamics.js?v=10.8";
import {initializeDuties,renewDuty,advanceDuties,dutyRows,dutyLimit,urgentDuty} from "./duties.js?v=10.8";
import {isRepeat,rememberLine,rememberTopic,topicsFor,freshLine} from "./dialogue.js?v=10.8";
import {BEATS,newPlot,storyScene,chooseSpouse,livingBrothers,rivalPair,duelResult,localDialogue,advantageScore} from "./plot.js?v=10.8";
import {lifeTarget,lifeValue,lifeBand,LIFE_LABELS,lifeReasons,advanceLife,chapter,rememberHighlight} from "./story.js?v=10.8";
import {classify,recoveryFor,PLAN_ACTIONS,validate} from "./decision.js?v=10.8";
import hari from "./agents/harikrishnan.js";
import jeeva from "./agents/jeeva.js";
import akshay from "./agents/akshay.js";
import sugu from "./agents/avaninth.js";
import giri from "./agents/girijan.js";

// ── 1 · Castle data and navigation ─────────────────────────────────────────────
import witch from "./agents/witch.js";
export const PEOPLE=[hari,jeeva,akshay,sugu,giri,witch];
export const BY_ID=Object.fromEntries(PEOPLE.map(p=>[p.id,p]));
export const TILE=16, COLS=68, ROWS=44, W=COLS*TILE, H=ROWS*TILE;
const room=(id,name,x,y,w,h,floor,doors,items,owner)=>({id,name,x,y,w,h,floor,doors,items,owner});
const item=(kind,x,y,w=2,h=2)=>({kind,x,y,w,h});
export const ROOMS=[
 room("hari","Harikrishnan's chamber",2,2,10,10,"royal",[[5,11]],[item("bed",4,4,3,4),item("chest",9,4,2,2),item("desk",8,8,3,2)],"hari"),
 room("jeeva","Jeeva's chamber",12,2,10,10,"wood",[[16,11]],[item("bed",14,4,3,4),item("chest",19,4),item("weights",18,8,3,2)],"jeeva"),
 room("throne","THRONE ROOM",22,2,24,14,"royal",[[22,13],[45,13],[33,15],[34,15]],[item("throne",31,4,6,4),item("pillar",25,5),item("pillar",41,5),item("pillar",25,10),item("pillar",41,10),item("banner",29,3,2,1),item("banner",37,3,2,1)]),
 room("akshay","Akshay's chamber",46,2,10,10,"wood",[[50,11]],[item("bed",48,4,3,4),item("sofa",52,4,3,2),item("chest",52,8)],"akshay"),
 room("sugu","Sugu's chamber",56,2,10,10,"wood",[[60,11]],[item("bed",58,4,3,4),item("chest",63,4),item("desk",62,8,3,2)],"sugu"),
 room("giri","Girijan's chamber",2,15,10,11,"wood",[[6,15]],[item("bed",4,18,3,4),item("lute",9,17),item("desk",8,23,3,2)],"giri"),
 room("library","Library",12,15,10,11,"wood",[[16,15],[16,25],[21,20]],[item("books",13,17,2,6),item("books",19,17,2,3),item("desk",16,18,2,3),item("books",19,22,2,2)]),
 room("hall","Great hall",22,16,24,10,"stone",[[33,16],[34,16],[22,20],[45,20],[33,25],[34,25]],[item("sofa",24,18,4,2),item("sofa",40,18,4,2),item("table",28,21,4,2),item("table",36,21,4,2),item("window",43,17,1,2),item("fireplace",32,17,3,1)]),
 room("music","Music room",46,15,12,11,"wood",[[51,15],[51,25],[46,20]],[item("piano",49,17,5,3),item("lute",55,17,2,2),item("sofa",48,23,4,2),item("desk",55,22,2,2)]),
 room("witch","Guest chamber",58,15,8,11,"wood",[[61,15],[61,25]],[item("bed",59,17,3,4),item("desk",63,17,2,2),item("chest",63,22,2,2)],"witch"),
 room("gym","Training yard",2,29,12,13,"green",[[7,29]],[item("weights",4,32,3,2),item("dummy",10,32,2,3),item("dummy",5,37,2,3),item("weights",10,38,2,2)]),
 room("kitchen","Kitchen",14,29,10,13,"service",[[18,29]],[item("stove",16,31,3,2),item("counter",20,31,3,4),item("table",16,36,4,2),item("crate",21,39)]),
 room("courtyard","Courtyard",24,29,18,13,"green",[[32,29],[33,29]],[item("fountain",30,34,6,5),item("bench",26,32,3,1),item("bench",37,32,3,1),item("tree",26,39,3,2),item("tree",38,39,3,2)]),
 room("garden","Garden",42,29,8,13,"green",[[45,29]],[item("plot",43,32,3,3),item("plot",46,36,3,3),item("tree",43,39,2,2)]),
 room("dining","Dining room",50,29,8,13,"wood",[[53,29]],[item("table",52,33,4,6),item("chest",55,39,2,2)]),
 room("workshop","Workshop",58,29,8,13,"service",[[61,29]],[item("benchwork",60,31,5,3),item("crate",59,37,2,2),item("tools",63,37,2,3)])
];
export const ROOM=Object.fromEntries(ROOMS.map(r=>[r.id,r]));
const zone=Array.from({length:ROWS},()=>Array(COLS).fill(null));
const tiles=Array.from({length:ROWS},()=>Array(COLS).fill("void"));
const blocked=new Set();
const key=(x,y)=>y*COLS+x;
const inside=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS;
for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++)tiles[y][x]=(x===1||x===COLS-2||y===1||y===ROWS-2)?"wall":"corridor";
for(const r of ROOMS){
 for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){
  zone[y][x]=r.id;
  tiles[y][x]=(x===r.x||x===r.x+r.w-1||y===r.y||y===r.y+r.h-1)?"wall":r.floor;
 }
 for(const f of r.items)for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++)blocked.add(key(x,y));
 for(const [x,y] of r.doors){tiles[y][x]="door"}
}
// Doors between neighboring public rooms have two aligned wall openings.
export const tileAt=(x,y)=>inside(x,y)?tiles[y][x]:"void";
export const roomAt=(x,y)=>inside(x,y)?zone[y][x]:null;
export function walkable(x,y,id){
 if(!inside(x,y)||["void","wall"].includes(tiles[y][x])||blocked.has(key(x,y)))return false;
 const owner=ROOM[zone[y][x]]?.owner;return !owner||(Array.isArray(id)?id.includes(owner):owner===id);
}
const DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function pathfind(from,to,id){
 if(!walkable(to.x,to.y,id))return null;
 if(from.x===to.x&&from.y===to.y)return [];
 const start=key(from.x,from.y),end=key(to.x,to.y),q=[start],parent=new Int32Array(COLS*ROWS).fill(-1);
 parent[start]=start;
 for(let i=0;i<q.length;i++){
  const k=q[i];if(k===end){const p=[];let n=k;while(n!==start){p.push({x:n%COLS,y:Math.floor(n/COLS)});n=parent[n]}return p.reverse()}
  const x=k%COLS,y=Math.floor(k/COLS);
  for(const [dx,dy] of DIRECTIONS){const nx=x+dx,ny=y+dy,n=key(nx,ny);if(walkable(nx,ny,id)&&parent[n]===-1){parent[n]=k;q.push(n)}}
 }
 return null;
}
const clamp=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
const nearest=(r,id,point,avoid=[])=>{
 const list=[];
 for(let y=r.y+1;y<r.y+r.h-1;y++)for(let x=r.x+1;x<r.x+r.w-1;x++)if(walkable(x,y,id)&&!avoid.some(a=>a.x===x&&a.y===y))list.push({x,y});
 list.sort((a,b)=>dist(a,point)-dist(b,point));return list[0]||null;
};

// The engine is authoritative: a model proposes intentions, never mutates state.
export const ROLES={crown:"Ruler",farmer:"Farmer",engineer:"Engineer",entertainer:"Entertainer",steward:"Steward",healer:"Healer"};
export const MODES={lost:"Lost kingdom"};
export const EVENTS={storm:"Thunderstorm",outage:"Power outage",shortage:"Food shortage",damage:"Equipment failure",calm:"Clear skies",festival:"Festival",election:"Royal election",accident:"Unexpected accident"};
export const ACTIONS=["wait","move","eat","sleep","harvest","cook","repair","secure","music","exercise","read","experiment","heal","invite","claim","challenge","vote","court","partner","separate","fight","reconcile"];
const JOBS={eat:["kitchen",7,"eat"],sleep:[null,25,"sleep"],harvest:["garden",13,"work"],cook:["kitchen",12,"work"],repair:["workshop",15,"work"],secure:["hall",10,"work"],music:["music",15,"music"],exercise:["gym",12,"exercise"],read:["library",12,"read"],experiment:["workshop",15,"work"],heal:["hall",10,"work"],wait:[null,8,"idle"]};
const PUBLIC=ROOMS.filter(r=>!r.owner).map(r=>r.id);
const BROTHERS=PEOPLE.filter(p=>p.id!=="witch").map(p=>p.id);
const copy=v=>JSON.parse(JSON.stringify(v));
const clean=(v,n=180)=>String(v??"").replace(/\s+/g," ").trim().slice(0,n);
const pct=v=>clamp(v);
const bounded=(v,min,max,fallback)=>Number.isFinite(+v)?Math.round(clamp(+v,min,max)):fallback;
// New kingdoms accept a continuous real-time duration. Preserve legacy saved eras.
export function parseDuration(value,unit="minutes"){
 const factors={minutes:1,hours:60,days:1440},n=Number(value)*factors[unit];
 if(!Number.isFinite(n)||n<10||n>525600)throw Error("Choose an active duration between 10 minutes and 365 days.");
 return Math.round(n*60)/60;
}
export function settings(raw={}){
 const oldDays=bounded(raw.days,1,365,7),oldPace=[10,60,1440].includes(+raw.dayMinutes)?+raw.dayMinutes:10;
 const custom=raw.legacyClock!==true&&Number.isFinite(raw.durationMinutes)&&raw.durationMinutes>=10&&raw.durationMinutes<=525600;
 const durationMinutes=custom?parseDuration(raw.durationMinutes):oldDays*oldPace;
 // At most around seven internal days for a custom era; older saves retain their clock.
 const dayMinutes=custom?Math.max(10,Math.ceil(durationMinutes/7)):oldPace,days=custom?Math.ceil(durationMinutes/dayMinutes):oldDays;
 return {name:clean(raw.name,60)||"The last kingdom",mode:"lost",days,dayMinutes,durationMinutes,legacyClock:!custom, budget:Number.isSafeInteger(Number(raw.budget))&&Number(raw.budget)>=0?Number(raw.budget):0,brain:raw.brain==="ai"?"ai":"demo"};
}
export class World {
 constructor(options={}){
  this.settings=settings(options);this.tick=0;this.activeMs=0;this.speechClock=0;this.day=1;this.status="living";this.king="hari";this.seq=0;this.recent=[];this.outbox=[];this.calls={day:1,count:0};this.clockOffset=0;
  this.world={food:24,produce:12,stability:86,morale:75,damage:0,power:true,secure:true,weather:"clear",partner:null};
  this.arcStage=0;this.plot=newPlot(options.seed);this.coverage={};this.highlights=[];this.replayBuffer=[];this.highlightCoverageFrom=1;this.roles={crown:"hari",farmer:"jeeva",engineer:"akshay",entertainer:"sugu",steward:"giri",healer:null};
  this.residents={};this.meeting=null;this.election=null;this.activeSpeech=null;this.lastSpeech=null;this.proposals=[];this.lastEvent="Five brothers inherit the ruins of their kingdom.";this.nextBrain=0;this.nextRegular=0;this.nextSocial=0;this.socialCursor=0;this.queuedReply=null;this.scenePending=false;this.sceneRetryAt=0;this.cursor=0;this.urgent=[];this.pending=false;this.pendingActor=null;this.error="";this.brain=null;
  for(const p of PEOPLE){const r=ROOM[p.start],pos=nearest(r,p.id,{x:r.x+r.w/2,y:r.y+r.h/2});this.residents[p.id]={id:p.id,...pos,prevX:pos.x,prevY:pos.y,direction:"down",home:p.home,present:p.id!=="witch",alive:true,traits:traitsFor(this.plot.seed,p.id),health:92+Math.round(value(this.plot.seed,p.id+"health")*8),energy:78+Math.round(value(this.plot.seed,p.id+"energy")*15),hunger:19,mood:64+Math.round(value(this.plot.seed,p.id+"mood")*20),jealousy:Math.round(value(this.plot.seed,p.id+"envy")*12),trust:Object.fromEntries(PEOPLE.filter(q=>q.id!==p.id).map(q=>[q.id,42+Math.round(value(this.plot.seed,p.id+q.id+"trust")*35)])),memory:[],task:null,path:[],pose:"idle",bubble:null,reactionUntil:0,next:0,plan:[],goal:"",planExpires:0,spokenCount:0,lastSpokeTick:-1};}
  initializeDuties(this);this.dialogueRecent=[];this.dialogueHashes=[];this.topicHistory=[];this.world.life=lifeTarget(this);this.world.lifeDelta=0;this.lifeBand=lifeBand(this.world.life);this.story=chapter(this);
  this.record("founding","The five brothers are the last heirs of a ruined kingdom. Hari wears the crown.");
 }
 get living(){return Object.values(this.residents).filter(a=>a.alive&&a.present)}
 get duration(){return Math.round(this.settings.durationMinutes*60000)}
 get fraction(){return Math.min(1,this.activeMs/this.duration)}
 publicSnapshot(){
  const residents=Object.fromEntries(Object.entries(this.residents).map(([id,a])=>{const {memory,trust,path,next,plan,...visible}=a;return [id,{...visible,queuedSteps:plan?.length||0}]}));
  return copy({settings:this.settings,tick:this.tick,activeMs:this.activeMs,day:this.day,status:this.status,king:this.king,world:this.world,duties:this.duties,dialogueStats:this.dialogueStats||{ai:0,rules:0,story:0},lastAIResponseAt:this.lastAIResponseAt??null,roles:this.roles,coverage:this.coverage,arcStage:this.arcStage,plot:{chosen:this.plot.chosen,duels:this.plot.duels,schedule:this.plot.schedule,resolution:this.plot.resolution,outcomes:this.plot.outcomes||[],completed:this.plot.completed.slice(),skipped:(this.plot.skipped||[]).slice(),next:this.plot.next},story:chapter(this),highlightCount:this.highlights?.length||0,replay:publicReplay(this),residents,meeting:this.meeting?{topic:this.meeting.topic,host:this.meeting.host,room:this.meeting.room,phase:this.meeting.phase,bufferedLines:this.meeting.buffer?.length||0,participants:this.meeting.joined.slice(),storyScene:!!this.meeting.plotId,plotId:this.meeting.plotId||null,clash:this.meeting.clash||null}:null,election:this.election,activeSpeech:this.activeSpeech,lastSpeech:this.lastSpeech,speechClock:this.speechClock,recent:this.recent.slice(-24).map(({frame,...e})=>e),lastEvent:this.lastEvent,seq:this.seq,calls:this.calls,clockOffset:0});
 }
 snapshot(){const {brain,pending,pendingActor,scenePending,sceneRetryAt,error,outbox,...state}=this;return copy(state)}
 static restore(state){const w=new World(state.settings);Object.assign(w,copy(state));w.settings=settings(state.settings);w.arcStage=Number.isInteger(state.arcStage)?state.arcStage:0;if(!state.plot){w.plot=newPlot();if(w.world?.partner)w.plot.chosen=w.world.partner;if(w.activeMs>0&&w.status==="living"){w.plot.next=w.world?.partner?BEATS.findIndex(b=>b.id==="feud"):0;}}if(!Array.isArray(state.highlights)||state.highlightCoverageFrom!==1){w.highlights=Array.isArray(state.highlights)?state.highlights:[];w.highlightCoverageFrom=state.highlightCoverageFrom||((Number(state.seq)||0)+1);}w.replayBuffer=Array.isArray(state.replayBuffer)?state.replayBuffer.slice(-80):[];w.plot.version=2;w.plot.schedule=Array.isArray(w.plot.schedule)&&w.plot.schedule.length===BEATS.length?w.plot.schedule:BEATS.map(b=>b.at);w.plot.counter=Number.isSafeInteger(w.plot.counter)?w.plot.counter:0;w.plot.peaceActs=Number(w.plot.peaceActs)||0;w.plot.violence=Number(w.plot.violence)||w.plot.duels||0;w.plot.outcomes=Array.isArray(w.plot.outcomes)?w.plot.outcomes.slice(-20):[];if(!Number.isFinite(w.plot.nextPulse))w.plot.nextPulse=w.fraction+.12;w.coverage=state.coverage||{};if(!state.duties)initializeDuties(w);w.dialogueRecent=Array.isArray(state.dialogueRecent)?state.dialogueRecent.slice(-36):[];w.dialogueHashes=Array.isArray(state.dialogueHashes)?state.dialogueHashes.slice(-256):[];w.topicHistory=Array.isArray(state.topicHistory)?state.topicHistory.slice(-10):[];if(!state.dialogueHashes)for(const e of state.recent||[])if(e.dialogue?.text&&e.actor)rememberLine(w,e.actor,e.dialogue.text);w.world.life=lifeValue(w);w.world.lifeDelta=Number(w.world.lifeDelta)||0;w.lifeBand=lifeBand(w.world.life);w.story=chapter(w);w.outbox=[];w.pending=false;w.pendingActor=null;w.scenePending=false;w.sceneRetryAt=0;w.brain=null;w.error="";for(const key of ["recovery","sceneRecovery","decisionRecovery"]){if(w[key]&&w[key].kind!=="lease"&&!w[key].until)w[key].until=Date.now();}for(const a of Object.values(w.residents)){a.traits=a.traits||traitsFor(w.plot.seed,a.id);a.advantageXP=Number(a.advantageXP)||0;a.plan=Array.isArray(a.plan)?a.plan.filter(s=>s&&PLAN_ACTIONS.includes(s.action)).slice(0,4):[];a.goal=clean(a.goal,100);a.planExpires=Number(a.planExpires)||0;const spoken=(w.recent||[]).filter(e=>e.type==="speech"&&e.actor===a.id);a.spokenCount=Number.isFinite(a.spokenCount)?a.spokenCount:spoken.length;a.lastSpokeTick=Number.isFinite(a.lastSpokeTick)?a.lastSpokeTick:spoken.at(-1)?.tick??-1;}if(w.meeting){w.meeting.buffer=Array.isArray(w.meeting.buffer)?w.meeting.buffer.slice(0,20):[];w.meeting.sceneVersion=Number(w.meeting.sceneVersion)||0;w.meeting.batchCount=Number(w.meeting.batchCount)||0;w.meeting.rewriteRequested=false;}if(w.settings.budget===0)w.nextRegular=Math.min(w.nextRegular||0,w.tick+1);if(w.meeting&&!w.meeting.id)w.meeting.id="legacy-"+w.seq;if(w.queuedReply?.meetingId!==w.meeting?.id)w.queuedReply=null;return w}
 archiveFrame(){
  const residents={};
  for(const [id,a] of Object.entries(this.residents)){
   residents[id]={id,x:a.x,y:a.y,prevX:a.prevX,prevY:a.prevY,direction:a.direction,home:a.home,pose:a.pose,present:a.present,alive:a.alive,health:a.health,energy:a.energy,hunger:a.hunger,mood:a.mood,jealousy:a.jealousy,bubble:a.bubble,reactionUntil:a.reactionUntil};
  }
  return copy({frameVersion:2,settings:{dayMinutes:this.settings.dayMinutes},tick:this.tick,day:this.day,activeMs:this.activeMs,speechClock:this.speechClock,status:this.status,king:this.king,world:this.world,residents,activeSpeech:this.activeSpeech,meeting:this.meeting?.clash?{clash:this.meeting.clash}:null});
 }
 record(type,text,actor=null,source=null){
  const e={seq:++this.seq,day:this.day,tick:this.tick,at:this.activeMs,type,actor,text:clean(text,400),...(source?{source}:{}),...(type==="speech"&&this.activeSpeech?{dialogue:{text:this.activeSpeech.text,to:this.activeSpeech.to||null,source:this.activeSpeech.source,duration:this.activeSpeech.duration}}:{})};
  this.highlights=rememberHighlight(this.highlights||[],e);e.frame=this.archiveFrame();this.replayBuffer=retainReplay(this.replayBuffer,e,this.highlights);
  this.outbox.push(e);this.recent.push({...e,frame:undefined});if(this.recent.length>40)this.recent.shift();
  for(const a of this.living)if(type!=="speech"||this.meeting?.joined.includes(a.id)||actor===a.id){a.memory.push({day:this.day,text:e.text});if(a.memory.length>12)a.memory.shift()}
 }
 access(a){return [a.id,ROOM[roomAt(a.x,a.y)]?.owner,...(a.id==="witch"&&this.world.partner?[this.world.partner]:[])]}
 route(a,room,seat=null){
  const r=ROOM[room];if(!r)return false;
  const target=seat||nearest(r,this.access(a),{x:r.x+r.w/2,y:r.y+r.h/2},this.living.filter(b=>b.id!==a.id));
  if(!target)return false;
  const path=pathfind(a,target,this.access(a));if(!path)return false;a.path=path;return true;
 }
 busy(a){return Boolean(a.task||a.path.length||this.meeting?.joined.includes(a.id))}
 aiAvailable(a){return a.alive&&a.present&&!this.meeting?.joined.includes(a.id)&&!this.meeting?.invited.some(id=>id===a.id&&!this.meeting.replies[id])&&(!this.busy(a)||a.task?.source==="routine"&&!a.task.essential);}
 socialAvailable(a){return a.alive&&a.present&&!a.task?.essential&&!this.meeting?.joined.includes(a.id)&&(!this.busy(a)||["routine","ai-plan"].includes(a.task?.source)&&!["eat","sleep","heal"].includes(a.task.action));}
 nearby(a,b){return a.id!==b.id&&this.socialAvailable(b)&&PUBLIC.includes(roomAt(a.x,a.y))&&roomAt(a.x,a.y)===roomAt(b.x,b.y)&&dist(a,b)<=10;}
 interruptWork(a){
  if(a.task?.source==="ai-plan"&&PLAN_ACTIONS.includes(a.task.action)){a.plan=[{action:a.task.action,target:a.task.target||"",room:""},...(a.plan||[])].slice(0,4);a.planExpires=Math.max(a.planExpires||0,this.tick+120);}
  a.task=null;a.path=[];a.pose="idle";
 }
 scheduleInvite(a,d){
  const oldTask=a.task,oldPath=a.path.slice();
  if(!this.invite(a,d)){a.task=oldTask;a.path=oldPath;return false;}
  if(oldTask?.source==="ai-plan"){a.plan=[{action:oldTask.action,target:oldTask.target||"",room:""},...(a.plan||[])].slice(0,4);a.planExpires=Math.max(a.planExpires||0,this.tick+120);}
  return true;
 }
 startQuickChat(a,d){
  const b=this.residents[d.target];if(this.meeting||this.activeSpeech||!b?.alive||!b.present||b.id===a.id||!clean(d.say,260))return false;
  // The recipient may have moved while the network request was in flight.
  // Preserve the AI's intent by making a rendezvous, not teleporting or fabricating dialogue.
  if(!this.nearby(a,b))return this.scheduleInvite(a,{...d,targets:b.id,room:d.room||roomAt(a.x,a.y)||"hall"});
  this.interruptWork(a);this.interruptWork(b);
  let topic=clean(d.topic,100);if(!topic||(this.topicHistory||[]).includes(topic))topic=topicsFor(this,[a.id,b.id]);rememberTopic(this,topic);
  this.meeting={id:"chat-"+(this.seq+1),host:a.id,room:roomAt(a.x,a.y),topic,invited:[],replies:{},joined:[a.id,b.id],seats:{},phase:"talking",deadline:this.tick+260,turn:b.id,turns:[],done:[],talkIdleSince:this.tick};
  this.record("meeting",BY_ID[a.id].short+" starts a conversation with "+BY_ID[b.id].short+".",a.id);
  this.speak(a,d.say,b.id);this.meeting.turns.push({actor:a.id,text:clean(d.say,260)});return true;
 }
 executePlans(){
  for(const a of this.living){
   if(!a.plan?.length||this.busy(a)||a.next>this.tick||a.id===this.pendingActor||urgentDuty(this,a.id)?.overdue)continue;
   if(a.planExpires&&this.tick>=a.planExpires){a.plan=[];a.goal="";continue;}
   const step=a.plan.shift();if(!PLAN_ACTIONS.includes(step.action))continue;
   const path=a.path.slice(),task=a.task;
   if(this.job(a,step.action,step.target||step.room)){a.task.source="ai-plan";}
   else{a.path=path;a.task=task;}
  }
 }
 job(a,action,target){
  if(action==="move"){if(!PUBLIC.includes(target)&&target!==a.home)return false;if(!this.route(a,target))return false;a.task={action,left:1,pose:"idle",target};return true}
  const spec=JOBS[action];if(!spec)return false;
  const [room,left,pose]=spec;
  if((room||action==="sleep")&&!this.route(a,room||a.home))return false;
  if(action==="eat"&&this.world.food<1)return false;
  if(action==="cook"&&this.world.produce<1)return false;
  const efficient=a.id==="akshay"&&["repair","read"].includes(action)?Math.max(4,left-4):left;a.task={action,left:efficient,pose,target:clean(target,30)};return true;
 }
 complete(a,t){
  const w=this.world;const before=w.stability;let note="";
  switch(t.action){
   case "eat":if(w.food>=1){w.food--;a.hunger=pct(a.hunger-67);a.health=pct(a.health+4)}break;
   case "sleep":a.energy=pct(a.energy+58);a.health=pct(a.health+5);break;
   case "harvest":w.produce=Math.min(100,w.produce+(this.effectiveRole("farmer")===a.id?8:5));note="harvested crops";break;
   case "cook":{const n=Math.min(w.produce,6);w.produce-=n;const meals=n*2+(a.id==="giri"&&n>=3?2:0);w.food=Math.min(120,w.food+meals);if(n)note="prepared "+meals+" meals";break}
   case "repair":if(w.damage||!w.power){w.damage=Math.max(0,w.damage-(a.id==="akshay"?3:2));if(!w.damage)w.power=true;w.stability=pct(w.stability+5);note="repaired castle equipment"}else{w.stability=pct(w.stability+1);note="inspected the power and equipment"}break;
   case "secure":if(!w.secure){w.secure=true;w.stability=pct(w.stability+5);}note="completed a castle security inspection";break;
   case "music":w.morale=pct(w.morale+(a.id==="sugu"?13:9));for(const b of this.living){b.mood=pct(b.mood+6);if(a.id==="sugu"&&b.id!==a.id)b.trust[a.id]=pct((b.trust[a.id]||50)+2);}note="raised morale with a performance";break;
   case "exercise":a.health=pct(a.health+(a.id==="jeeva"?6:4));a.energy=pct(a.energy-(a.id==="jeeva"?4:7));break;
   case "read":a.mood=pct(a.mood+4);break;
   case "experiment":if(draw(this,"experiment:"+a.id)<(a.id==="hari"?.18:.3)){w.damage=Math.min(8,w.damage+1);note="an experiment malfunctioned"}else{w.stability=pct(w.stability+4);note="invented an improvement"}break;
   case "heal":{const b=this.residents[t.target]||a;if(b.alive&&b.present&&roomAt(b.x,b.y)===roomAt(a.x,a.y)){b.health=pct(b.health+14);note="helped "+BY_ID[b.id].short+" recover"}else{a.health=pct(a.health+6)}break}
  }
  const duty=renewDuty(this,t.action,a.id,t.action!=="cook"||Boolean(note));if(BY_ID[a.id].advantage?.jobs.includes(t.action)&&(t.action!=="experiment"||note==="invented an improvement")&&(t.action!=="cook"||note))a.advantageXP=pct((a.advantageXP||0)+3);if(note){const key=t.action;const previous=a.workLog?.[key]??-Infinity;if(!a.workLog)a.workLog={};if(this.tick-previous>=160||["repair","secure","experiment"].includes(key)){a.workLog[key]=this.tick;this.record("work",BY_ID[a.id].short+" "+note+".",a.id)}}
  a.task=null;a.pose="idle";a.next=this.tick+8;if(t.source==="routine")a.routineAt=this.tick+32;
 }
 event(kind,description="",natural=false){
  if(this.status!=="living")return false;
  const w=this.world;
  if(kind==="custom"){const t=description.toLowerCase();if(/clear skies|storm.*(end|over|stop)/.test(t))kind="calm";else if(/storm|thunder|heavy rain/.test(t))kind="storm";else if(/blackout|power outage|power failure/.test(t))kind="outage";else if(/food shortage|famine|no food/.test(t))kind="shortage";else if(/equipment.*(fail|break)|broken machinery/.test(t))kind="damage";else if(/el+l?ec?tion|el[e]?ction|vote.*king/.test(t))kind="election";else if(/accident|injury|illness/.test(t))kind="accident";}
  const severity=1+Math.floor(draw(this,"severity:"+kind)*3);let detail="";
  switch(kind){
   case "storm":w.weather="storm";w.secure=false;w.damage=Math.min(8,w.damage+(severity===3?2:0));detail=severity===3?"A severe storm damages part of the castle.":"The residents must secure their shelter.";break;
   case "outage":w.power=false;w.damage=Math.max(severity,w.damage);detail="Repairs require "+w.damage+" units of equipment restoration.";break;
   case "shortage":w.food=Math.max(0,w.food-(4+severity*5));w.produce=Math.max(0,w.produce-severity*2);detail=w.food+" meals remain.";break;
   case "damage":w.damage=Math.min(8,w.damage+severity);detail="Equipment damage is now "+w.damage+".";break;
   case "calm":w.weather="clear";detail="Conditions ease.";break;
   case "festival":w.morale=pct(w.morale+5+severity*3);for(const a of this.living){a.jealousy=pct(a.jealousy-3*severity);a.mood=pct(a.mood+severity*2);}detail="The shared celebration eases tension.";break;
   case "election":this.startElection("The residents call a royal election.");detail="Each living brother may vote; the result is not predetermined.";break;
   case "accident":detail="An unexpected accident places a resident in danger.";break;
  }
  this.lastEvent=(clean(description,130)||EVENTS[kind]||(kind==="accident"?"Accident":"An unexpected circumstance arises."))+(detail?" "+detail:"");this.nextSocial=this.tick;this.invalidateScene();
  this.record(natural?"crisis":"god",this.lastEvent);
  // Severe physical events can hurt a vulnerable resident. The victim and outcome depend on
  // current health, resilience, castle conditions and a fresh draw, not a predetermined name.
  if(kind==="accident"||(["storm","damage","outage"].includes(kind)&&severity===3&&draw(this,"hazard-trigger")<.22)){
   const victim=weighted(this,this.living,a=>8+(100-a.health)*.5+(100-(a.traits?.resilience||50))*.28+(a.id==="witch"&&kind==="accident"?8:0),"hazard-victim");
   if(victim){const fatalRisk=Math.min(.55,.12+severity*.07+(w.secure?0:.06)+w.damage*.015),major=draw(this,"hazard-injury")<fatalRisk;
    const damage=major?Math.round(72+draw(this,"critical-injury")*44):Math.round(12+severity*9+(100-(victim.traits?.resilience||50))*.12);
    victim.health=pct(victim.health-damage);this.record("risk",BY_ID[victim.id].short+" is injured in the "+(kind==="accident"?"accident":EVENTS[kind].toLowerCase())+". Health "+Math.round(victim.health)+"%.",victim.id);
    if(victim.health<=0)this.death(victim);
   }
  }
  return true;
 }
 startElection(reason){
  if(this.election)return;const eligible=this.living.filter(a=>BROTHERS.includes(a.id)).map(a=>a.id);
  if(!eligible.length)return;this.election={votes:{},eligible,deadline:this.tick+Math.min(100,Math.max(12,Math.floor((this.duration-this.activeMs)/250*.20)))};this.record("election",reason);
 }
 finishElection(){
  if(!this.election)return;const candidates=livingBrothers(this),votes=this.election.votes;
  if(!candidates.length){this.election=null;return;}
  for(const voter of candidates)if(!candidates.includes(votes[voter])){votes[voter]=electionChoice(this,voter,candidates);this.record("vote",BY_ID[voter].short+" votes for "+BY_ID[votes[voter]].short+".",voter);}
  const count=id=>candidates.filter(x=>votes[x]===id).length,max=Math.max(...candidates.map(count));
  const tied=candidates.filter(id=>count(id)===max),winner=tied.length===1?tied[0]:electionChoice(this,tied[Math.floor(draw(this,"tie-elector")*tied.length)],tied);
  const old=this.king;this.king=winner;this.roles.crown=winner;this.election=null;
  if(old!==winner){this.record("coronation",BY_ID[winner].short+" wins the royal election with "+max+" vote"+(max===1?"":"s")+".",winner);for(const id of candidates)if(id!==winner)this.residents[id].jealousy=pct(this.residents[id].jealousy+(this.residents[id].traits?.ambition||50)*.08);}
  else this.record("election",BY_ID[winner].short+" retains the crown after the vote.",winner);
 }

 arrive(){
  const a=this.residents.witch;if(a.present)return;a.present=true;this.roles.healer="witch";this.nextSocial=this.tick;if(this.meeting&&!this.meeting.plotId)this.meeting.yieldForNyra=true;this.record("arrival","Nyra, an adult wandering witch, arrives. The ancient law declares that her freely chosen spouse becomes the king.","witch");
 }
 death(a){
  if(!a.alive)return;a.alive=false;a.plan=[];a.goal="";a.task=null;a.path=[];a.pose="idle";a.bubble=null;
  for(const role of Object.keys(this.roles))if(this.roles[role]===a.id){this.roles[role]=null;this.record("vacancy",ROLES[role]+" is now vacant.",a.id)}
  if(this.world.partner===a.id||a.id==="witch"){this.world.partner=null;this.residents.witch.home="witch"}
  if(a.id==="witch"&&this.status==="living"){for(const b of this.living)b.jealousy=pct(b.jealousy-18);this.plot.resolution=decideResolution(this);this.record("chapter","Nyra is gone. The brothers must choose whether to reconcile or continue competing.");}
  if(this.king===a.id){this.king=null;if(this.status==="living")this.startElection("The crown is vacant. The survivors must choose a successor.")}
  this.world.stability=pct(this.world.stability-9);this.world.life=pct(lifeValue(this)-8);this.world.lifeDelta=-8;this.invalidateScene();this.record("death",BY_ID[a.id].short+" has perished. The kingdom must carry on without them.",a.id);if(this.status==="living")this.updateCoverage();
 }
 invite(a,d){
  if(this.meeting||a.task?.essential)return false;
  const targets=[...new Set(String(d.targets||d.target||"").split(/[,\s]+/))].filter(id=>id!==a.id&&this.living.some(b=>b.id===id)).slice(0,5);
  const room=PUBLIC.includes(d.room)&&["hall","throne","courtyard","music","library"].includes(d.room)?d.room:"hall";
  if(!targets.length)return false;
  const r=ROOM[room], seats=[];
  for(let y=r.y+2;y<r.y+r.h-2;y++)for(let x=r.x+2;x<r.x+r.w-2;x++)if(walkable(x,y,a.id))seats.push({x,y});
  seats.sort((x,y)=>dist(x,{x:r.x+r.w/2,y:r.y+r.h/2})-dist(y,{x:r.x+r.w/2,y:r.y+r.h/2}));
  const chosen=[];for(const s of seats)if(chosen.every(z=>dist(z,s)>=4)){chosen.push(s);if(chosen.length>=targets.length+1)break}
  if(chosen.length<2||!this.route(a,room,chosen[0]))return false;
  const invitees=targets.slice(0,chosen.length-1);let topic=clean(d.topic||d.say,100);if(!topic||(this.topicHistory||[]).some(t=>t.toLowerCase()===topic.toLowerCase()))topic=topicsFor(this,[a.id,...invitees]);rememberTopic(this,topic);this.meeting={id:"meeting-"+(this.seq+1),host:a.id,room,topic,invited:invitees,replies:{},joined:[a.id],seats:Object.fromEntries([a.id,...invitees].map((id,i)=>[id,chosen[i]])),phase:"inviting",deadline:this.tick+260,turn:a.id,turns:[],done:[],openingLine:clean(d.say,260)};
  a.task=null;this.record("invitation",BY_ID[a.id].short+" invites "+invitees.map(id=>BY_ID[id].short).join(", ")+" to discuss "+this.meeting.topic+".",a.id);return true;
 }
 endMeeting(reason){
  if(!this.meeting)return;
  this.record("meeting",reason);for(const id of this.meeting.joined){const a=this.residents[id];if(a.alive){a.path=[];a.pose="idle";a.next=this.tick+8}}
  this.meeting=null;this.queuedReply=null;this.nextSocial=this.tick+Math.min(240,8+Math.floor(Math.max(0,this.settings.durationMinutes-60)/10));
 }
 speak(a,text,target,source=this.settings.brain==="demo"?"rules":"ai"){
  if(this.activeSpeech)return false;const line=clean(text,260);if(!line||isRepeat(this,a.id,line))return false;rememberLine(this,a.id,line);
  const ms=Math.max(2000,line.split(/\s+/).length*180+650);
  this.activeSpeech={actor:a.id,to:target,text:line,source,startedAt:this.speechClock,duration:ms,until:this.speechClock+ms,gapUntil:this.speechClock+ms+400};this.lastSpeech={...this.activeSpeech};a.bubble={text:line,until:this.speechClock+ms};a.pose="talk";
  a.spokenCount=(a.spokenCount||0)+1;this.dialogueStats??={ai:0,rules:0,story:0};this.dialogueStats[source]=(this.dialogueStats[source]||0)+1;a.lastSpokeTick=this.tick;this.record("speech",BY_ID[a.id].short+(target?" → "+BY_ID[target].short:"")+": "+line,a.id,source);return true;
 }
 relationship(a,d){
  const b=this.residents[d.target],w=this.world;
  if(d.action==="separate"&&(a.id==="witch"||a.id===w.partner)&&w.partner){w.partner=null;this.residents.witch.home="witch";this.record("relationship",BY_ID[a.id].short+" ends the marriage. The crown is contested again.",a.id);this.startElection("The royal marriage has ended.");return true}
  if(!b?.alive||!b.present||a.id===b.id||roomAt(a.x,a.y)!==roomAt(b.x,b.y)||dist(a,b)>12)return false;
  if(d.action==="court"&&BROTHERS.includes(a.id)&&b.id==="witch"){if(!this.proposals.includes(a.id)){this.proposals.push(a.id);this.record("courtship",BY_ID[a.id].short+" expresses interest in Nyra. Her decision is her own.",a.id)}return true}
  if(d.action==="partner"&&d.story===true&&!this.plot.chosen&&a.id==="witch"&&BROTHERS.includes(b.id)&&this.proposals.includes(b.id)&&!w.partner){
   const previousKing=this.king;this.plot.chosen=b.id;w.partner=b.id;a.home=b.home;this.king=b.id;this.roles.crown=b.id;this.election=null;
   for(const c of this.living)if(c.id!==b.id&&BROTHERS.includes(c.id))c.jealousy=pct(c.jealousy+12+(c.traits?.ambition||50)*.35-(c.traits?.empathy||50)*.12);
   this.record("relationship","Nyra accepts "+BY_ID[b.id].short+"’s confession and freely marries him. Her chosen husband becomes king.","witch");
   this.record("coronation",BY_ID[b.id].short+(previousKing===b.id?" confirms":" inherits")+" the crown through the royal marriage.",b.id);return true;
  }
  if(d.action==="reconcile"){a.jealousy=pct(a.jealousy-35);b.jealousy=pct(b.jealousy-35);a.trust[b.id]=pct(a.trust[b.id]+20);b.trust[a.id]=pct(b.trust[a.id]+20);w.morale=pct(w.morale+(a.id==="giri"?9:5));this.plot.peaceActs=(this.plot.peaceActs||0)+1;if(a.id==="giri")a.advantageXP=pct((a.advantageXP||0)+5);this.record("peace",BY_ID[a.id].short+" and "+BY_ID[b.id].short+" make peace.",a.id);return true}
  if(d.action==="fight"&&this.arcStage>=3&&BROTHERS.includes(a.id)&&BROTHERS.includes(b.id)&&(a.jealousy>25||a.trust[b.id]<35||this.election)){
   const outcome=duelResult(this,[a.id,b.id]);for(const r of [a,b]){r.health=pct(r.health-(r.id===outcome.winner?6:14)-Math.floor(draw(this,"injury")*12));r.energy=pct(r.energy-8);}this.plot.violence=(this.plot.violence||0)+1;if(tensionLevel(this)>70)this.plot.resolution="war";a.trust[b.id]=pct(a.trust[b.id]-20);b.trust[a.id]=pct(b.trust[a.id]-25);w.morale=pct(w.morale-12);w.stability=pct(w.stability-5);this.record("conflict",BY_ID[a.id].short+" and "+BY_ID[b.id].short+" clash. Both suffer injuries.",a.id);return true;
  }
  return false;
 }
 apply(a,d,purpose){
  if(!d||typeof d!=="object"||!a.alive)return false;
  if(purpose==="invitation"){
   const m=this.meeting;if(!m||!m.invited.includes(a.id))return false;
   const previousPath=a.path.slice();const accept=d.action==="accept"&&this.route(a,m.room,m.seats[a.id]);m.replies[a.id]=accept?"accepted":"declined";
   if(accept){const newPath=a.path;this.interruptWork(a);a.path=newPath;m.joined.push(a.id)}else{a.path=previousPath;a.next=this.tick+15;}
   this.record("response",BY_ID[a.id].short+(accept?" accepts":" declines")+" the invitation."+(d.say?" "+clean(d.say,100):""),a.id);return true;
  }
  if(purpose==="conversation"){
   const m=this.meeting;if(!m||m.turn!==a.id||this.activeSpeech)return false;
   if(d.action==="close"){m.done.push(a.id)}
   else{
    const b=m.joined.find(id=>id===d.target&&id!==a.id&&this.residents[id].alive)||m.joined.find(id=>id!==a.id&&this.residents[id].alive);
    if(this.settings.brain==="ai"&&!["speak","close"].includes(d.action)&&!this.apply(a,d,"decision"))return false;
    if(d.say&&this.speak(a,d.say,b)){m.turns.push({actor:a.id,text:clean(d.say,260)});m.talkIdleSince=this.tick;if(d.stance==="hostile"&&b){a.trust[b]=pct(a.trust[b]-10);this.residents[b].jealousy=pct(this.residents[b].jealousy+8)}if(d.stance==="kind"&&b)a.trust[b]=pct(a.trust[b]+8)}
    else m.done.push(a.id);
    if(this.settings.brain!=="ai"&&["court","partner","separate","fight","reconcile","challenge","vote","claim"].includes(d.action))this.apply(a,d,"decision");
    if(b&&!m.done.includes(b))m.turn=b;else m.turn=m.joined.find(id=>id!==a.id&&!m.done.includes(id)&&this.residents[id].alive)||null;
   }
   if(d.action==="close")m.turn=m.joined.find(id=>!m.done.includes(id)&&this.residents[id].alive)||null;
   return true;
  }
  if(purpose==="social"&&d.action==="wait")return true;
  if(purpose==="social"&&d.action==="greet")return this.startQuickChat(a,d);
  if(d.action==="invite")return this.scheduleInvite(a,d);
  if(d.action==="claim"&&d.target!=="crown"&&Object.hasOwn(this.roles,d.target)&&!this.roles[d.target]){this.roles[d.target]=a.id;delete this.coverage[d.target];this.record("succession",BY_ID[a.id].short+" takes responsibility as "+ROLES[d.target]+".",a.id);return true}
  if(d.action==="challenge"&&BROTHERS.includes(a.id)){this.startElection(BY_ID[a.id].short+" calls for a new ruler.");return true}
  if(d.action==="vote"&&this.election&&this.election.eligible.includes(a.id)&&this.living.some(b=>b.id===d.target&&BROTHERS.includes(b.id))){if(!this.election.votes[a.id]){this.election.votes[a.id]=d.target;this.record("vote",BY_ID[a.id].short+" votes for "+BY_ID[d.target].short+".",a.id)}return true}
  if(["court","partner","separate","fight","reconcile"].includes(d.action))return this.relationship(a,d);
  return this.job(a,d.action,d.target||d.room);
 }
 observation(a,purpose){
  return {purpose,day:this.day,mode:this.settings.mode,self:{id:a.id,health:Math.round(a.health),energy:Math.round(a.energy),hunger:Math.round(a.hunger),mood:Math.round(a.mood),jealousy:Math.round(a.jealousy),trust:a.trust,room:roomAt(a.x,a.y),responsibilities:Object.keys(this.roles).filter(r=>this.roles[r]===a.id),temporaryDuties:Object.keys(this.coverage||{}).filter(r=>this.coverage[r]===a.id),home:a.home,goal:a.goal||"",queuedSteps:a.plan||[],task:a.task?.action||"idle",memory:a.memory,advantage:BY_ID[a.id].advantage,traits:a.traits,advantageXP:a.advantageXP||0,recentSpeech:(this.dialogueRecent||[]).filter(x=>x.id===a.id).slice(-10).map(x=>x.text)},world:{...this.world,duties:dutyRows(this),roles:this.roles,coverage:this.coverage,arcStage:this.arcStage,plot:{chosen:this.plot.chosen,duels:this.plot.duels,schedule:this.plot.schedule,resolution:this.plot.resolution,outcomes:this.plot.outcomes||[],completed:this.plot.completed.slice(),skipped:(this.plot.skipped||[]).slice(),next:this.plot.next},story:chapter(this),arc:this.arcContext(),risk:lifeReasons(this),king:this.king,lastEvent:this.lastEvent,proposals:this.proposals},people:this.living.filter(b=>a.id!==b.id).map(b=>({id:b.id,name:BY_ID[b.id].name,room:roomAt(b.x,b.y),health:Math.round(b.health),hunger:Math.round(b.hunger),jealousy:Math.round(b.jealousy),traits:b.traits,nearby:this.nearby(a,b),available:this.socialAvailable(b)})),meeting:this.meeting?{topic:this.meeting.topic,room:this.meeting.room,host:this.meeting.host,joined:this.meeting.joined,turns:this.meeting.turns.slice(-8)}:null,election:this.election};
 }
 selectDecision(){
  const m=this.meeting;
  if(m){
   if(m.phase==="inviting"){const id=m.invited.find(id=>!m.replies[id]&&this.residents[id].alive);if(id)return [this.residents[id],"invitation"]}
   // Prefetch the next actual model reply during the previous line and listening gap.
   if(m.phase==="talking"&&!m.plotId&&!this.queuedReply&&!m.yieldForNyra){
    
   }
  }
  const people=this.living;if(!people.length)return null;
  if(this.tick<(this.nextRegular||0))return null;
  for(let i=0;i<people.length;i++){const a=people[(this.cursor+i)%people.length];if(this.aiAvailable(a)&&(!a.plan?.length||a.planExpires<=this.tick)&&a.next<=this.tick){this.cursor=(this.cursor+i+1)%people.length;return [a,"decision"]}}
  return null;
 }
 flushReply(){
  const q=this.queuedReply;if(!q||this.activeSpeech)return;
  this.queuedReply=null;const m=this.meeting,a=this.residents[q.actor];
  if(this.status!=="living"||!a?.alive||!m||m.id!==q.meetingId||m.phase!=="talking"||m.plotId||this.plotDue()||m.turn!==a.id||m.yieldForNyra||m.singleTurn&&m.turns.length>=12)return;
  const ok=this.apply(a,q.decision,"conversation");a.next=this.tick+(ok?4:12);
  if(!ok){m.done.push(a.id);m.turn=m.joined.find(id=>!m.done.includes(id)&&this.residents[id].alive)||null;}
 }
 async think(){
  if(this.pending||this.queuedReply||!this.brain||this.error||this.tick<this.nextBrain||this.status!=="living")return;
  if(this.settings.brain==="ai"&&!this.canRequestAI("decision"))return;
  if(this.settings.brain==="ai"&&this.settings.budget>0&&this.calls.count>=this.settings.budget)return;
  const next=this.selectDecision();if(!next)return;
  const [a,purpose]=next;this.pending=true;this.pendingActor=a.id;const meeting=this.meeting;
  this.nextBrain=this.tick+1;
  if(purpose==="social")this.nextSocial=this.tick+8;
  if(purpose==="decision"){const natural=Math.max(8,Math.min(240,Math.round(8*Math.sqrt(this.settings.durationMinutes/10))));const budgetPace=this.settings.budget>0?Math.floor(this.settings.dayMinutes*60000/250/this.settings.budget):0;this.nextRegular=this.tick+Math.max(natural,budgetPace);}
  try{
   const d=validate(await this.brain.decide(BY_ID[a.id],this.observation(a,purpose)),purpose);
   this.invalidDecisions=0;this.aiSucceeded("decision");
   if(this.status!=="living"||!a.alive||(purpose!=="decision"&&meeting!==this.meeting))return;
   if(purpose==="decision"&&!this.aiAvailable(a)||purpose==="social"&&!this.socialAvailable(a))return;
   if(purpose==="invitation"&&(meeting.phase!=="inviting"||meeting.replies[a.id]))return;
   if(purpose==="conversation"){
    if(meeting.phase!=="talking"||meeting.turn!==a.id)return;
    this.queuedReply={actor:a.id,decision:d,meetingId:meeting.id};this.flushReply();return;
   }
   const oldTask=a.task,oldPath=a.path.slice();
   if(purpose==="decision"&&oldTask?.source==="routine"){a.task=null;a.path=[];}
   const ok=this.apply(a,d,purpose);a.next=this.tick+(purpose==="decision"&&this.settings.brain==="ai"?(ok?(d.action==="wait"?64:24):16):(ok?4:12));
   if(!ok&&purpose==="decision"){a.task=oldTask;a.path=oldPath;}
   if(purpose==="decision"&&this.settings.brain==="ai"){
    if(ok&&a.task&&a.task!==oldTask)a.task.source="ai-plan";
    if(d.steps?.length){a.plan=d.steps;a.planExpires=this.tick+640;a.goal=d.goal||d.action;}
    else if(ok){a.plan=[];a.goal=d.goal||d.action;}
   }
  }catch(err){
   if(this.status!=="living"||err?.reason==="sim-day")return;
   if(err?.code==="invalid-model-action"){
    this.invalidDecisions=(this.invalidDecisions||0)+1;a.next=this.tick+8;
    if(purpose==="invitation"&&this.meeting===meeting&&meeting.phase==="inviting")meeting.replies[a.id]="unanswered";
    if(purpose==="conversation"&&this.meeting===meeting&&meeting.phase==="talking"&&meeting.turn===a.id){meeting.done.push(a.id);meeting.turn=meeting.joined.find(id=>!meeting.done.includes(id)&&this.residents[id].alive)||null;}
    this.record("decision-skipped",BY_ID[a.id].short+" received no valid AI decision after a correction attempt.",a.id);
    if(this.invalidDecisions>=5){this.decisionRecovery={kind:"recovering",message:"Repeated invalid decisions; retrying automatically.",until:Date.now()+15000};this.invalidDecisions=0;}
   }else{this.aiFailed("decision",err);}
  }
  finally{this.pending=false;this.pendingActor=null}
 }
 advanceNarrative(){
  const f=this.fraction;
  if(f>=this.plot.nextPulse&&f<.89){this.plot.nextPulse=nextPulse(this);this.event(naturalEvent(this),"",true);}
  if(f>=(this.plot.schedule?.[1]??.12)&&this.arcStage<1){this.arcStage=1;if(!this.residents.witch.present)this.arrive();else this.nextSocial=this.tick;this.record("chapter","The ancient marriage law takes effect: Nyra may freely choose a spouse, and that brother becomes king.");}
  if(f>=(this.plot.schedule?.[2]??.27)&&this.arcStage<2){this.arcStage=2;this.invalidateScene();this.nextSocial=this.tick;this.record("chapter","Courtship and ambition: the brothers face the choice of pursuing the crown or protecting the family.");}
  if(f>=(this.plot.schedule?.[4]??.50)&&this.arcStage<3){this.arcStage=3;this.invalidateScene();this.nextSocial=this.tick;this.record("tension","The struggle for power intensifies as the era moves toward its conclusion.");if(!this.world.partner&&!this.election)this.startElection("The brothers may vote on the crown while the marriage remains unresolved.");}
  if(f>=(this.plot.schedule?.[7]??.76)&&this.arcStage<4){this.arcStage=4;this.invalidateScene();this.nextSocial=this.tick;this.record("chapter","The final council approaches. Peace, a final challenge or collapse are possible.");}
 }
 arcContext(){return {stage:this.arcStage,fraction:Math.round(this.fraction*100),durationMinutes:this.settings.durationMinutes,minutesRemaining:Math.max(0,Math.ceil((this.duration-this.activeMs)/60000)),law:"Nyra chooses one confessing brother at the royal decision scene, based on relationships and preferences. The story director schedules opportunities, not a winner. A subsequent election can change the ruler; the brothers may negotiate peace, fight, or lose the kingdom. Nyra may die. Individual AI choices influence trust, work, and health. Chosen husband: "+(this.plot.chosen||"not chosen yet")+". Do not invent completed events. The current outcome is not fixed."};}
 settleSuccession(){
  if(this.status!=="living")return;
  if(!this.plot.resolution)this.plot.resolution=decideResolution(this);
  // Only the unresolved war branch eliminates claimants. A peace branch elects
  // one ruler without forcing the other brothers to die.
  if(this.plot.resolution==="war")while(livingBrothers(this).length>1){if(!this.resolveDuel(rivalPair(this)))break;}
  if(this.election)this.finishElection();
  if(!livingBrothers(this).includes(this.king)&&livingBrothers(this).length){this.startElection("The last council must settle the crown.");this.finishElection();}
 }
 finalizeEra(){
  if(this.status!=="living")return;
  this.settleSuccession();
  if(lifeValue(this)<=0){this.finishWorld("fallen","The final struggle destroys the kingdom. No dynasty remains.");return;}
  const brothers=livingBrothers(this);if(!brothers.length){this.finishWorld("fallen","No brother remains to inherit the crown. The lost kingdom has fallen.");return;}
  const ending=brothers.length===1?"last heir":"recognized ruler after a negotiated peace";
  this.finishWorld("completed",BY_ID[this.king].short+" is the "+ending+". "+this.living.length+" residents survive; kingdom life "+Math.round(lifeValue(this))+"%.");
 }

 // Fair social scheduling creates opportunities, not scripted dialogue. The
 // planner still owns individual work, invitations, votes and relationships.
 recoveryActive(r,now=Date.now()){return !!r&&(r.kind==="lease"||Number(r.until)>now);}
 canRequestAI(lane="scene"){return this.settings.brain==="ai"&&this.brain&&this.status==="living"&&!this.recoveryActive(this.recovery)&&!this.recoveryActive(this[lane+"Recovery"])&&!(this.settings.budget>0&&this.calls.count>=this.settings.budget);}
 aiSucceeded(lane){
  this[lane+"Recovery"]=null;this[lane+"Failures"]=0;
  if(!this.recoveryActive(this.recovery)){this.recovery=null;this.failureStreak=0;}
 }
 aiFailed(lane,err){
  const e=classify(err),shared=e.kind==="quota"||e.kind==="lease"||["authorization","model","network"].includes(e.reason);
  const key=shared?"recovery":lane+"Recovery",counter=shared?"failureStreak":lane+"Failures";
  this[counter]=(this[counter]||0)+1;const next=recoveryFor(e,this[counter]);
  if(!this.recoveryActive(this[key])||next.until>=this[key].until||next.kind==="lease")this[key]=next;
 }
 invalidateScene(){
  if(!this.meeting||this.meeting.plotId)return;
  this.meeting.buffer=[];this.meeting.sceneVersion=(this.meeting.sceneVersion||0)+1;this.meeting.batchCount=0;this.meeting.openingLine="";this.meeting.talkIdleSince=this.tick;this.queuedReply=null;
 }
 scheduleSocial(){
  if(this.meeting||this.activeSpeech||this.plotDue()||this.tick<(this.nextSocial||0))return;
  const compare=(a,b)=>{
   const debut=x=>x.id==="witch"&&!(x.spokenCount||0)?-1:0;
   return debut(a)-debut(b)||(a.lastSpokeTick??-1)-(b.lastSpokeTick??-1)||(a.spokenCount||0)-(b.spokenCount||0)||a.id.localeCompare(b.id);
  };
  const available=this.living.filter(a=>a.id!==this.pendingActor&&this.socialAvailable(a)).sort(compare);
  if(available.length<2){this.nextSocial=this.tick+8;return;}
  // During the marriage arc, give Nyra repeat opportunities with rotating brothers,
  // but allow other groups between her scenes so nobody monopolizes the dialogue.
  const nyra=available.find(a=>a.id==="witch");
  if(nyra&&this.arcStage>=1&&(!(nyra.spokenCount||0)||this.tick-(nyra.lastSpokeTick??-1)>100)){available.splice(available.indexOf(nyra),1);available.unshift(nyra);}
  const group=available.filter(a=>!dutyRows(this).some(d=>d.owner===a.id&&d.remaining<30000)).slice(0,3);if(group.length<2){this.nextSocial=this.tick+24;return;}const ids=group.map(a=>a.id),host=group[0],sameRoom=roomAt(host.x,host.y);
  let room=null,paths=null,seats={};
  if(PUBLIC.includes(sameRoom)&&group.every(a=>roomAt(a.x,a.y)===sameRoom&&dist(a,host)<=10)){room=sameRoom;paths=group.map(()=>[]);}
  else{
   const rooms=["hall","courtyard","library","music","throne"].map(id=>ROOM[id]).sort((a,b)=>group.reduce((v,p)=>v+dist(p,{x:a.x+a.w/2,y:a.y+a.h/2}),0)-group.reduce((v,p)=>v+dist(p,{x:b.x+b.w/2,y:b.y+b.h/2}),0));
   for(const r of rooms){
    const spots=[];for(let y=r.y+1;y<r.y+r.h-1;y++)for(let x=r.x+1;x<r.x+r.w-1;x++)if(walkable(x,y,host.id))spots.push({x,y});
    spots.sort((a,b)=>dist(a,{x:r.x+r.w/2,y:r.y+r.h/2})-dist(b,{x:r.x+r.w/2,y:r.y+r.h/2}));
    const selected=[];for(const spot of spots){if(selected.every(q=>dist(q,spot)>=3))selected.push(spot);if(selected.length===group.length)break;}
    if(selected.length!==group.length)continue;
    const candidatePaths=group.map((a,i)=>pathfind(a,selected[i],this.access(a)));
    if(candidatePaths.some(path=>path===null))continue;room=r.id;paths=candidatePaths;seats=Object.fromEntries(ids.map((id,i)=>[id,selected[i]]));break;
   }
  }
  if(!room||!paths){this.nextSocial=this.tick+12;return;}
  for(let i=0;i<group.length;i++){this.interruptWork(group[i]);group[i].path=paths[i];}
  const topic=topicsFor(this,ids);rememberTopic(this,topic);
  const travel=Math.max(...paths.map(p=>p.length));
  this.meeting={id:"scene-"+(this.seq+1)+"-"+this.tick,host:host.id,room,topic,invited:[],replies:{},joined:ids,seats,phase:travel?"gathering":"talking",deadline:this.tick+travel+24,turn:host.id,turns:[],done:[],talkIdleSince:this.tick,buffer:[],batchCount:0,sceneVersion:0,informal:true,singleTurn:false,localBatches:0};
  this.record("meeting",group.map(a=>BY_ID[a.id].short).join(", ")+" gather for a conversation in "+ROOM[room].name+".");
 }
 sceneObservation(m){
  const participants=m.joined.map(id=>this.residents[id]).filter(a=>a?.alive&&a.present&&!m.done.includes(a.id)).map(a=>({id:a.id,name:BY_ID[a.id].name,personality:BY_ID[a.id].personality,advantage:BY_ID[a.id].advantage,traits:a.traits,advantageXP:a.advantageXP||0,history:BY_ID[a.id].history,health:Math.round(a.health),hunger:Math.round(a.hunger),energy:Math.round(a.energy),jealousy:Math.round(a.jealousy),trust:a.trust,goal:a.goal||"",duties:Object.keys(this.roles).filter(r=>this.effectiveRole(r)===a.id),memory:a.memory.slice(-5),spokenCount:a.spokenCount||0}));
  return {purpose:"scene",day:this.day,topic:m.topic,room:m.room,participants,world:{...this.world,duties:dutyRows(this),roles:this.roles,coverage:this.coverage,king:this.king,proposals:this.proposals,story:chapter(this),arc:this.arcContext(),risk:lifeReasons(this),lastEvent:this.lastEvent},election:this.election,recentTurns:m.turns.slice(-6),recentSpeech:(this.dialogueRecent||[]).slice(-18),requiredLines:m.plotId?(m.buffer||[]).map(t=>({speaker:t.speaker,say:t.say,action:t.action,target:t.target})):undefined,queuedBeforeNext:(m.buffer||[]).map(t=>({speaker:t.speaker,say:t.say,action:t.action,actionTarget:t.actionTarget}))};
 }
 async thinkScene(){
  const m=this.meeting;if(!m||!["gathering","talking"].includes(m.phase)||m.yieldForNyra||this.scenePending||!this.canRequestAI("scene")||Date.now()<this.sceneRetryAt)return;
  const version=m.sceneVersion;
  if(m.plotId){
   if(m.rewriteRequested||!m.buffer.length||m.plotId==="choice")return;
   m.rewriteRequested=true;this.scenePending=true;
   const obs=this.sceneObservation(m);
   try{
    const result=validate(await this.brain.decide(BY_ID[m.host]||PEOPLE[0],obs),"scene",obs);
    if(this.meeting!==m||m.sceneVersion!==version||this.status!=="living")return;
    // Replace only still-pending speech, never change the authoritatively scheduled action.
    for(const l of m.buffer){const candidate=result.turns.find(t=>t.speaker===l.speaker&&t.action==="speak"&&!isRepeat(this,l.speaker,t.say));if(candidate&&(l.action==="speak"||l.action==="court"&&/\blove\b/i.test(candidate.say))){l.say=candidate.say;l.source="ai";result.turns.splice(result.turns.indexOf(candidate),1);}}
    this.aiSucceeded("scene");
   }catch(e){if(this.meeting===m&&e?.reason!=="sim-day"&&e?.code!=="invalid-model-action")this.aiFailed("scene",e);}
   finally{this.scenePending=false;}
   return;
  }
  if(m.buffer?.length||m.turns.length>=12)return;
  const last=m.turns.at(-1)?.actor,available=m.joined.map(id=>this.residents[id]).filter(a=>a?.alive&&a.present&&!m.done.includes(a.id)&&a.id!==last);
  available.sort((a,b)=>(m.turns.filter(t=>t.actor===a.id).length-m.turns.filter(t=>t.actor===b.id).length)||(a.lastSpokeTick??-1)-(b.lastSpokeTick??-1));
  const a=available[0];if(!a)return;
  const obs=this.observation(a,"conversation");obs.meeting.turns=m.turns.slice(-8);obs.recentDialogue=(this.dialogueRecent||[]).slice(-16);obs.independentReply=true;
  this.scenePending=true;
  try{
   const d=validate(await this.brain.decide(BY_ID[a.id],obs),"conversation",obs);this.lastAIResponseAt=this.tick;
   if(this.meeting!==m||m.sceneVersion!==version||this.status!=="living"||m.done.includes(a.id)||!a.alive)return;
   if(d.action==="close"&&!d.say){m.done.push(a.id);return;}
   if(!d.say||isRepeat(this,a.id,d.say)){this.dialogueStats??={ai:0,rules:0,story:0};this.dialogueStats.rejected=(this.dialogueStats.rejected||0)+1;this.sceneRetryAt=Date.now()+500;return;}
   if(m.turns.at(-1)?.actor===a.id)return;
   (m.buffer??=[]).push({speaker:a.id,say:d.say,action:d.action,target:m.joined.includes(d.target)?d.target:null,actionTarget:d.target,stance:d.stance,source:"ai"});
   m.batchCount=(m.batchCount||0)+1;this.aiSucceeded("scene");this.sceneRetryAt=0;
  }catch(e){if(this.meeting===m&&e?.reason!=="sim-day"){if(e?.code==="invalid-model-action")this.sceneRetryAt=Date.now()+1500;else this.aiFailed("scene",e);}}
  finally{this.scenePending=false;}
 }
 playScene(){
  const m=this.meeting;if(!m||m.plotId||m.phase!=="talking"||this.activeSpeech||!m.buffer?.length)return;
  while(m.buffer.length){
   const line=m.buffer.shift(),a=this.residents[line.speaker];
   if(!a?.alive||!a.present||!m.joined.includes(a.id)||m.done.includes(a.id)||roomAt(a.x,a.y)!==m.room||m.turns.at(-1)?.actor===a.id)continue;
   const b=m.joined.find(id=>id===line.target&&id!==a.id&&this.residents[id]?.alive&&!m.done.includes(id))||m.joined.find(id=>id!==a.id&&this.residents[id]?.alive&&!m.done.includes(id));
   if(!b){this.endMeeting("The conversation concludes.");return;}
   if(isRepeat(this,a.id,line.say)){const replacement=freshLine(this,a.id,b,m.topic,m.turns.at(-1)?.text);if(!replacement)continue;line.say=replacement;line.source="rules";line.action="speak";line.stance="neutral";}
   if(!["speak","close"].includes(line.action)){
    const ok=this.apply(a,{action:line.action,target:line.actionTarget||b},"decision");
    if(!ok){this.invalidateScene();m.singleTurn=true;return;} // a stale or impossible consequential action never executes.
   }
   if(!this.speak(a,line.say,b,line.source||"ai"))continue;
   m.turns.push({actor:a.id,text:line.say});m.talkIdleSince=this.tick;
   if(line.stance==="hostile"){a.trust[b]=pct(a.trust[b]-10);this.residents[b].jealousy=pct(this.residents[b].jealousy+8);}
   else if(line.stance==="kind"){a.trust[b]=pct(a.trust[b]+5);this.residents[b].trust[a.id]=pct((this.residents[b].trust[a.id]??50)+(a.id==="sugu"||a.id==="giri"?5:3));}
   if(line.action==="close")m.done.push(a.id);
   return;
  }
 }
 // The director runs independently of Gemini and serializes all key story beats.
 plotDue(){return this.plot&&this.plot.next<BEATS.length&&this.fraction>=(this.plot.schedule?.[this.plot.next]??BEATS[this.plot.next].at);}
 startPlot(){
  if(!this.plotDue()||this.activeSpeech||this.meeting?.plotId||this.status!=="living"||this.tick<(this.plot.routeRetryAt||0))return;
  const beat=BEATS[this.plot.next];if(beat.id==="final")this.settleSuccession();if(this.status!=="living")return;const sequence=storyScene(this,beat);
  if(!sequence){(this.plot.skipped??=[]).push(beat.id);this.plot.next++;return;}
  if(this.meeting)this.endMeeting("The court attends to "+beat.title.toLowerCase()+".");
  const group=sequence.ids.map(id=>this.residents[id]).filter(a=>a?.alive&&a.present);
  if(!group.length){(this.plot.skipped??=[]).push(beat.id);this.plot.next++;return;}
  // Try several accessible public rooms before retrying a blocked gathering.
  // Maintain physical routes and distinct seats; never teleport a valid resident.
  let r=null,seats=null,paths=null;
  for(const roomId of [...new Set([sequence.room,"hall","courtyard"])]){
   const candidate=ROOM[roomId],center={x:candidate.x+candidate.w/2,y:candidate.y+candidate.h/2},spots=[];
   for(let y=candidate.y+1;y<candidate.y+candidate.h-1;y++)for(let x=candidate.x+1;x<candidate.x+candidate.w-1;x++)if(walkable(x,y,group[0].id))spots.push({x,y});
   spots.sort((a,b)=>dist(a,center)-dist(b,center));
   const assigned=[];for(const spot of spots){if(assigned.every(z=>dist(z,spot)>=2&&dist(z,spot)<=12))assigned.push(spot);if(assigned.length===group.length)break;}
   if(assigned.length!==group.length)continue;
   const routes=group.map((a,i)=>pathfind(a,assigned[i],this.access(a)));
   if(routes.some(path=>path===null))continue;
   r=candidate;seats=assigned;paths=routes;break;
  }
  if(!r){this.plot.routeRetryAt=this.tick+16;return;}
  for(let i=0;i<group.length;i++){this.interruptWork(group[i]);group[i].path=paths[i];}
  const ids=group.map(a=>a.id),travel=Math.max(...paths.map(p=>p.length));
  this.meeting={id:"plot-"+beat.id+"-"+this.tick,plotId:beat.id,host:ids[0],room:r.id,topic:sequence.topic,joined:ids,invited:[],replies:{},done:[],turns:[],seats:Object.fromEntries(ids.map((id,i)=>[id,seats[i]])),phase:travel?"gathering":"talking",deadline:this.tick+travel+32,buffer:sequence.lines,after:sequence.after,batchCount:0,sceneVersion:0,talkIdleSince:this.tick};
  this.record("chapter",sequence.topic+". The residents gather in "+r.name+".");
 }
 finishPlot(m){
  if(this.meeting!==m)return;
  const effect=m.after;m.after=null;
  if(effect?.kind==="duel")this.resolveDuel(effect.pair);
  if(effect?.kind==="outlook"){
   this.plot.resolution=!this.residents.witch.alive&&this.plot.resolution?this.plot.resolution:effect.direction;
   if(this.plot.resolution==="war"){this.record("tension","The council fails to settle the rival claims. Conflict is possible.");}
   else{for(const a of this.living)a.jealousy=pct(a.jealousy-12);this.plot.peaceActs++;this.record("peace","The council chooses restraint. A peaceful succession is possible.");}
  }
  if(effect?.kind==="parley"){
   const [a,b]=effect.pair;if(this.residents[a]?.alive&&this.residents[b]?.alive){this.relationship(this.residents[a],{action:"reconcile",target:b});}
   if(effect.callVote){this.startElection("The council calls a vote instead of fighting.");}
   if(this.plot.resolution==="war"&&tensionLevel(this)<28&&draw(this,"truce")<.65){this.plot.resolution="peace";this.record("peace","The remaining claimants agree to end their feud.");}
  }
  if(effect?.kind==="coronation"&&this.plot.chosen)this.record("chapter","The marriage changes the crown. The brothers decide how to respond.");
  if(effect){(this.plot.outcomes??=[]).push({beat:m.plotId,type:effect.kind,result:effect.direction||this.plot.resolution||null});this.plot.outcomes=this.plot.outcomes.slice(-20);}
  this.plot.completed.push(m.plotId);this.plot.next=Math.min(BEATS.length,this.plot.next+1);
  this.endMeeting("The "+m.topic.toLowerCase()+" scene concludes.");
 }
 resolveDuel(pair){
  if(!pair||pair.length!==2||pair.some(id=>!this.residents[id]?.alive||!this.residents[id].present))return false;
  const {winner,loser}=duelResult(this,pair);this.plot.duels++;this.plot.violence=(this.plot.violence||0)+1;const wasKing=this.king===loser;
  this.record("conflict",BY_ID[pair[0]].short+" and "+BY_ID[pair[1]].short+" clash over the crown. "+BY_ID[winner].short+" wins the confrontation.",winner);
  const victor=this.residents[winner],defeated=this.residents[loser];victor.health=pct(victor.health-8-Math.floor(draw(this,"duel-injury")*13));victor.energy=pct(victor.energy-8-Math.floor(draw(this,"duel fatigue")*8));
  this.world.morale=pct(this.world.morale-12);this.world.stability=pct(this.world.stability-5);
  this.death(defeated);if(victor.health<=0)this.death(victor);
  if(this.status==="living"&&wasKing&&victor.alive){this.king=winner;this.roles.crown=winner;this.election=null;this.record("coronation",BY_ID[winner].short+" claims the vacant crown after the confrontation.",winner);}else if(this.status==="living"&&this.election)this.finishElection();
  return true;
 }
 playPlot(){
  const m=this.meeting;if(!m?.plotId||this.activeSpeech)return;
  m.joined=m.joined.filter(id=>this.residents[id]?.alive&&this.residents[id].present);
  if(m.phase==="gathering"){
   if(m.joined.some(id=>this.residents[id].path.length))return;
   m.phase="talking";this.record("meeting","The court assembles: "+m.topic+".");
  }
  while(m.buffer.length){
   const l=m.buffer.shift(),a=this.residents[l.speaker];if(!a?.alive||!a.present||!m.joined.includes(a.id))continue;
   let target=l.target&&this.residents[l.target]?.alive?l.target:undefined,say=l.say;
   if(l.action==="choose"){
    const chosen=chooseSpouse(this);if(!chosen)continue;
    if(!this.relationship(a,{action:"partner",target:chosen,story:true}))continue;
    target=chosen;say=BY_ID[chosen].short+", I accept your love and choose you as my husband. You are my king.";
    // The accepted brother answers before the remaining brothers react.
    m.buffer.unshift({speaker:chosen,target:"witch",say:"Nyra, I accept your choice. I will honor you and defend our kingdom.",action:"speak",source:"story"});
   }else if(l.action==="court"){
    if(!this.relationship(a,{action:"court",target:"witch",story:true}))continue;
   }
   if(this.speak(a,say,target,l.source||"story")){m.turns.push({actor:a.id,text:say});return;}
  }
  if(m.after?.kind==="duel"&&m.after.pair.every(id=>this.residents[id]?.alive)){
   if(!m.clash){m.clash={pair:m.after.pair.slice(),startTick:this.tick,endTick:this.tick+8};this.record("tension","The challengers confront each other in "+ROOM[m.room].name+".");return;}
   if(this.tick<m.clash.endTick)return;
  }
  this.finishPlot(m);
 }
 fillLocalScene(){
  const m=this.meeting;if(!m||m.plotId||m.phase!=="talking"||this.activeSpeech||m.buffer?.length||this.queuedReply)return;
  if(m.turns.length>=12)return;
  const couldUseAI=this.canRequestAI("scene");
  if(couldUseAI&&this.tick-(m.talkIdleSince??this.tick)<32)return;
  const lines=localDialogue(this,m);if(!lines.length)return;
  (m.buffer??=[]).push(...lines);m.localBatches=(m.localBatches||0)+1;
 }
 updateCoverage(){
  const available=this.living,previous=this.coverage||{},next={},changes=[],load=Object.fromEntries(available.map(a=>[a.id,Object.values(this.roles).filter(id=>id===a.id).length]));
  const preferences={crown:["hari","giri","jeeva","akshay","sugu","witch"],farmer:["jeeva","giri","hari","akshay","sugu","witch"],engineer:["akshay","hari","giri","jeeva","sugu","witch"],steward:["giri","hari","jeeva","akshay","sugu","witch"],entertainer:["sugu","giri","hari","jeeva","akshay","witch"],healer:["witch","giri","jeeva","hari","sugu","akshay"]};
  for(const [role,order] of Object.entries(preferences)){
   if(this.roles[role]||role==="healer"&&!this.residents.witch.present||!available.length)continue;
   const old=previous[role],candidate=available.find(a=>a.id===old)||available.slice().sort((a,b)=>load[a.id]-load[b.id]||order.indexOf(a.id)-order.indexOf(b.id))[0];
   if(candidate){next[role]=candidate.id;load[candidate.id]++;if(old!==candidate.id)changes.push([role,candidate.id]);}
  }this.coverage=next;for(const [role,id] of changes)this.record("coverage",BY_ID[id].short+" temporarily covers the vacant "+ROLES[role].toLowerCase()+" duty.",id);
 }
 effectiveRole(role){return this.roles[role]||this.coverage?.[role]||null}
 updateStory(){
  const next=chapter(this);if(this.story?.id!==next.id){this.story=next;this.record("chapter",next.title+": "+next.text);}else this.story=next;
 }
 finishWorld(status,reason){
  if(this.status!=="living")return;
  this.status=status;this.queuedReply=null;this.activeSpeech=null;this.meeting=null;
  if(status==="fallen"){
   this.world.life=0;this.world.lifeDelta=0;
   for(const a of [...this.living])this.death(a);
   this.world.life=0;this.world.lifeDelta=0;this.coverage={};
  }
  for(const a of Object.values(this.residents)){a.bubble=null;a.path=[];a.task=null;a.pose="idle";a.plan=[];}
  this.story=chapter(this);this.lastEvent=reason;this.record("ending",reason);
 }
 // Routine upkeep is not an AI decision: no generated speech, votes, relationship
 // changes, invitations, experiments, or role succession. Model choices retain priority.
 routine(criticalOnly=false){
  const w=this.world;
  for(const a of this.living){
   const duty=urgentDuty(this,a.id),critical=duty&&(duty.overdue||duty.remaining<40000);
   if(criticalOnly&&!critical)continue;
   if(this.meeting?.joined.includes(a.id)||this.meeting?.invited.includes(a.id)&&!this.meeting.replies[a.id]||a.id===this.pendingActor)continue;
   // A failing system outranks resting or idling, but never teleports or interrupts
   // actual maintenance. Unfinished essential work still has to complete physically.
   if(critical&&a.task&&!a.task.essential&&["wait","read"].includes(a.task.action))this.interruptWork(a);
   if(this.busy(a)||!critical&&(a.plan?.length&&!duty||a.next>this.tick||(a.routineAt||0)>this.tick))continue;
   let action="";const farmer=this.effectiveRole("farmer")===a.id,steward=this.effectiveRole("steward")===a.id,engineer=this.effectiveRole("engineer")===a.id,entertainer=this.effectiveRole("entertainer")===a.id,king=this.roles.crown===a.id,healer=this.effectiveRole("healer")===a.id;
   if(duty?.overdue){a.plan=[];a.goal="Restore "+duty.title;}
   if(a.hunger>=75&&w.food>0)action="eat";
   else if(a.energy<22)action="sleep";
   else if(duty)action=duty.action==="cook"&&w.produce<1?"harvest":duty.action;
   else if(a.hunger>=55&&w.food>0)action="eat";
   else if(a.energy<38)action="sleep";
   else if(farmer&&w.produce<28)action="harvest";
   else if(steward&&w.food<20&&w.produce>0)action="cook";
   else if(engineer&&(w.damage||!w.power))action="repair";
   else if(king&&!w.secure)action="secure";
   else if(entertainer&&w.morale<65)action="music";
   else if(healer&&a.health<70)action="heal";
   else action={hari:"read",jeeva:"exercise",akshay:"read",sugu:"read",giri:"music",witch:"read"}[a.id]||"wait";
   a.routineAt=this.tick+80;
   if(this.job(a,action)){a.task.source="routine";a.task.essential=!!duty&&(action===duty.action||duty.action==="cook"&&action==="harvest");}
  }
 }
 advance(ms=250,{allowAI=true}={}){
  if(this.status!=="living"||this.error)return;
  this.tick++;this.activeMs=Math.min(this.duration,this.activeMs+ms);this.speechClock+=ms;
  const day=Math.min(this.settings.days,Math.floor(this.activeMs/(this.settings.dayMinutes*60000))+1);
  if(day!==this.day){this.day=day;this.calls={day,count:0};this.record("day","Day "+day+" begins. The kingdom continues.");}
  this.advanceNarrative();
  if(this.activeSpeech){const s=this.activeSpeech;if(this.speechClock>=s.until){const a=this.residents[s.actor];a.bubble=null;a.pose="idle"}if(this.speechClock>=s.gapUntil)this.activeSpeech=null}
  this.startPlot();this.flushReply();
  const w=this.world,pace=10/this.settings.dayMinutes;
  for(const a of this.living){
   a.prevX=a.x;a.prevY=a.y;
   if(a.path.length){const pos=a.path.shift();a.direction=pos.x>a.x?"right":pos.x<a.x?"left":pos.y>a.y?"down":"up";a.x=pos.x;a.y=pos.y;a.pose="walk"}
   else if(a.task){a.pose=a.task.pose;if(--a.task.left<=0)this.complete(a,a.task)}
   else if(this.activeSpeech?.actor!==a.id)a.pose="idle";
   a.hunger=pct(a.hunger+.033*pace);a.energy=pct(a.energy-.019*pace);a.mood=pct(a.mood+(w.morale-50)*.0006*pace);
   if(a.hunger>91)a.health=pct(a.health-.1*pace);if(a.energy<8)a.health=pct(a.health-.065*pace);
   if(w.stability<12)a.health=pct(a.health-(w.stability===0?.12:.045)*pace);
   if(a.health<=0)this.death(a);
  }
  if(this.tick%40===0){
   this.updateCoverage();const failed=advanceDuties(this,40*ms);if(failed){this.finishWorld("fallen",failed.title+" failed completely after prolonged neglect. The castle can no longer survive.");return;}const missing=["crown","farmer","engineer","entertainer","steward"].filter(r=>!this.effectiveRole(r)).length;
   if(this.arcStage>=3&&!w.partner&&this.proposals.length>1){for(const a of this.living){if(this.proposals.includes(a.id)&&a.id!==this.king&&a.trust[this.king]<65)a.jealousy=pct(a.jealousy+.55*pace);}}
   if(w.partner){for(const a of this.living){if(a.id==="witch"||a.id===w.partner)continue;if(this.proposals.includes(a.id)&&a.jealousy>=25&&a.trust[w.partner]<60)a.jealousy=pct(a.jealousy+.3*pace);else if(a.trust[w.partner]>=75)a.jealousy=pct(a.jealousy-.3*pace);}}
   const pressure=(w.food<2?1.3:w.food<6?.4:0)+(w.weather==="storm"&&!w.secure?.85:0)+(w.damage*.13)+(!w.power?.3:0)+(w.morale<25?.4:0)+missing*.18;
   w.stability=pct(w.stability+(pressure>0?-pressure:.12)*pace);w.morale=pct(w.morale-(.18+(w.food<5?.45:0))*pace);
   if(w.stability===0&&!this.collapseLogged){this.collapseLogged=true;this.record("collapse","The kingdom has lost its stability. Without recovery the survivors will perish.");}else if(w.stability>15)this.collapseLogged=false;
   const previousBand=this.lifeBand||lifeBand(lifeValue(this));advanceLife(this,pace);this.world.life=Math.min(this.world.life,dutyLimit(this));const band=lifeBand(lifeValue(this));this.lifeBand=band;
   if(band!==previousBand&&band!=="fallen"){const improving=["fallen","dying","critical","strained","healthy"].indexOf(band)>["fallen","dying","critical","strained","healthy"].indexOf(previousBand);this.record(improving?"recovery":"risk","Kingdom life "+Math.round(lifeValue(this))+"% — "+LIFE_LABELS[band]+". "+(lifeReasons(this).join(", ")||"Conditions are improving")+".");}
   this.updateStory();
  }
  if(this.election&&(this.tick>=this.election.deadline||this.election.eligible.filter(id=>this.residents[id].alive).every(id=>this.election.votes[id])))this.finishElection();
  const m=this.meeting;
  if(m&&!m.plotId){
   m.joined=m.joined.filter(id=>this.residents[id].alive);
   if(this.settings.brain==="ai"&&m.yieldForNyra&&!this.activeSpeech)this.endMeeting("The gathering pauses to make room for Nyra.");
   else if(m.joined.length===0)this.endMeeting("The meeting dissolves.");
   else if(m.phase==="inviting"&&(m.invited.every(id=>m.replies[id]||!this.residents[id].alive)||this.tick>=m.deadline))m.phase="gathering";
   else if(m.phase==="gathering"&&(m.joined.every(id=>!this.residents[id].path.length)||this.tick>=m.deadline+150)){
    const arrived=m.joined.filter(id=>!this.residents[id].path.length&&roomAt(this.residents[id].x,this.residents[id].y)===m.room);if(arrived.length!==m.joined.length)this.invalidateScene();m.joined=arrived;
    if(m.joined.length<2)this.endMeeting("Not enough residents arrive for the meeting.");
    else{
     m.phase="talking";m.talkIdleSince=this.tick;m.turn=m.joined.includes(m.host)?m.host:m.joined[0];this.record("meeting","The residents assemble to discuss "+m.topic+".");
     const target=m.joined.find(id=>id!==m.host);
     if(m.openingLine&&m.turn===m.host&&target&&!this.activeSpeech&&this.speak(this.residents[m.host],m.openingLine,target)){m.turns.push({actor:m.host,text:m.openingLine});m.turn=target;}
     m.openingLine="";
    }
   }else if(m.phase==="talking"){
    if(this.activeSpeech)m.talkIdleSince=this.tick;
    else{
     // Release a participant who explicitly ended their part of the scene.
     const finished=m.joined.filter(id=>m.done.includes(id));if(finished.length){m.joined=m.joined.filter(id=>!m.done.includes(id));for(const id of finished)this.residents[id].next=this.tick+4;}
     if(m.joined.length<2||m.turns.length>=12||(!m.buffer?.length&&m.turns.length>=12))this.endMeeting("The conversation concludes.");
     else{m.talkIdleSince??=this.tick;if(!m.buffer?.length&&this.tick-m.talkIdleSince>=(this.scenePending||this.pending&&m.singleTurn?240:80))this.endMeeting("The discussion adjourns while new dialogue is unavailable.");}
    }
   }
  }
  if(!this.living.length)this.finishWorld("fallen","The last survivor is gone. The kingdom has fallen.");
  else if(lifeValue(this)<=0)this.finishWorld("fallen","The last systems fail. The kingdom can no longer sustain its residents.");
  else if(!this.living.some(a=>BROTHERS.includes(a.id)))this.finishWorld("fallen","The last brother is gone. The kingdom has no surviving heir.");
  else if(this.activeMs>=this.duration)this.finalizeEra();
  else{
   this.playPlot();this.fillLocalScene();this.playScene();this.routine(true);if(!this.meeting)this.scheduleSocial();this.executePlans();
   const scene=allowAI?this.thinkScene():undefined,decision=allowAI?this.think():undefined;
   this.routine();return allowAI?Promise.all([scene,decision]):undefined;
  }
 }
}
// A distinctly labeled offline demonstration; never substituted for live AI.
export const demoBrain={async decide(p,o){
 const s=o.self,w=o.world,people=o.people;
 if(o.purpose==="invitation")return {action:s.hunger>90?"decline":"accept",say:s.hunger>90?"I need food first.":"I'll listen."};
 if(o.purpose==="conversation"){
  const target=people.find(b=>o.meeting.joined.includes(b.id))?.id;
  if(o.meeting.turns.length>=Math.max(4,o.meeting.joined.length*2))return {action:"close"};
  const lines={hari:"We need a plan that protects the whole kingdom. What do you suggest?",jeeva:"I'll act. Tell me what needs doing first.",akshay:"There is probably a simpler way to do this.",sugu:"Let's not turn the council into a feeding frenzy. Even sharks take turns.",giri:"Let us consider what the kingdom needs before ourselves.",witch:"I will choose my own path, and I would like us to stay at peace."};
  if(p.id==="witch"&&!w.partner&&w.proposals.length&&o.meeting.joined.includes(w.proposals[0]))return {action:"partner",target:w.proposals[0],say:"I have made my choice, freely.",stance:"kind"};
  if(p.id!=="witch"&&!w.partner&&people.some(b=>b.id==="witch")&&o.meeting.joined.includes("witch")&&!w.proposals.includes(p.id)&&Math.random()<.4)return {action:"court",target:"witch",say:"Nyra, may I have a chance to know you better?",stance:"kind"};
  return {action:"speak",target,say:lines[p.id],stance:"kind"};
 }
 if(s.hunger>48&&w.food>0)return {action:"eat"};if(s.energy<38)return {action:"sleep"};
 const vacancy=Object.keys(w.roles).find(r=>r!=="crown"&&r!=="healer"&&!w.roles[r]);if(vacancy)return {action:"claim",target:vacancy};
 if(o.election&&!o.election.votes[p.id]&&p.id!=="witch")return {action:"vote",target:o.election.eligible.filter(id=>!o.election.votes[p.id]).sort((a,b)=>(s.trust?.[b]||50)-(s.trust?.[a]||50))[0]||p.id};
 if(w.food<15&&w.produce>0)return {action:"cook"};
 if(w.produce<12)return {action:"harvest"};
 if(w.damage||!w.power)return {action:"repair"};if(!w.secure)return {action:"secure"};
 if(!o.meeting&&Math.random()<.3&&people.length)return {action:"invite",targets:people.filter(x=>x.health>20).slice(0,2).map(x=>x.id).join(","),room:"hall",topic:w.partner?"Peace among the brothers":"Resources and the future"};
 return {action:{hari:"experiment",jeeva:"harvest",akshay:"read",sugu:"music",giri:"music",witch:"heal"}[p.id]};
}};

// ── 3 · Original pixel-art castle renderer ────────────────────────────────────
const px=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const palette={wall:["#454844","#68685c","#8a8776"],corridor:["#898678","#999587","#777568"],stone:["#b1a58a","#a69b81","#a2977d"],royal:["#ae9d82","#bfae91","#a69179"],wood:["#a17a54","#af875e","#916c4c"],green:["#647957","#6d805e","#5b704e"],service:["#9e9b87","#aba58e","#8c8a78"]};
const hash=(x,y)=>((x*73856093^y*19349663)>>>0)%997;
const line=(c,color,x1,y1,x2,y2,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
const frame=(c,x,y,w,h,fill,edge="#2e2c28",light="#c1a27b")=>{px(c,edge,x+2,y+3,w,h);px(c,edge,x,y,w,h);px(c,fill,x+2,y+2,w-4,h-4);px(c,light,x+2,y+2,w-4,2)};
function rug(c,x,y,w,h,col="#8e424b"){
 px(c,"#3b2e27",x+2,y+2,w,h);px(c,"#b38956",x,y,w,h);px(c,col,x+3,y+3,w-6,h-6);px(c,"#d7b16b",x+5,y+5,w-10,1);px(c,"#d7b16b",x+5,y+h-6,w-10,1);
 for(let i=9;i<w-9;i+=12){px(c,"#be9258",x+i,y+6,2,3);px(c,"#be9258",x+i,y+h-9,2,3)}
 for(let i=9;i<h-9;i+=12){px(c,"#be9258",x+6,y+i,3,2);px(c,"#be9258",x+w-9,y+i,3,2)}
}
function furniture(c,f){
 const x=f.x*TILE,y=f.y*TILE,w=f.w*TILE,h=f.h*TILE,X=x+2,Y=y+2,W=w-4,H=h-4;
 switch(f.kind){
 case "bed":
  frame(c,X,Y,W,H,"#674532","#332923","#c39b75");px(c,"#d3c6a8",X+4,Y+5,W-8,H-10);px(c,"#ece1bf",X+6,Y+7,W-12,9);px(c,"#ae755d",X+4,Y+17,W-8,H-21);px(c,"#c78e73",X+6,Y+20,W-12,3);px(c,"#7a493f",X+5,Y+H-7,W-10,3);break;
 case "chest":case "crate":
  frame(c,X,Y,W,H,"#755139","#3c3027","#c9a476");for(let i=4;i<W;i+=9)px(c,"#694831",X+i,Y+3,1,H-6);px(c,"#d6b267",X+W/2-3,Y+H/2-2,6,5);px(c,"#59412b",X+W/2-1,Y+H/2,2,2);break;
 case "desk":case "table":case "counter":case "benchwork":
  frame(c,X,Y,W,H,f.kind==="counter"?"#b3a592":"#966a46","#4d3b2a","#c59a6e");
  if(f.kind==="table"){for(let yy=Y+6;yy<Y+H-5;yy+=11){px(c,"#d6c6a5",X+5,yy,7,7);px(c,"#b7a787",X+6,yy+1,5,5)}}
  else if(f.kind==="benchwork"){px(c,"#6c7774",X+5,Y+5,11,12);px(c,"#c6ae72",X+8,Y+7,5,5);px(c,"#292f32",X+21,Y+6,12,4);px(c,"#b8c4bc",X+30,Y+5,8,6);px(c,"#574538",X+43,Y+8,6,13);px(c,"#aba9a0",X+42,Y+6,8,4)}
  else{px(c,"#e0d2ae",X+5,Y+5,11,9);line(c,"#9d8b71",X+9,Y+7,X+9,Y+13);px(c,"#668679",X+W-12,Y+6,7,8)}
  break;
 case "books":
  frame(c,X,Y,W,H,"#624732","#3a2a26","#b78c65");
  for(let yy=Y+5;yy<Y+H-8;yy+=15){for(let j=0;j<Math.floor((W-6)/5);j++)px(c,["#954950","#617b80","#bf9f56","#706285"][(j+Math.floor(yy/15))%4],X+4+j*5,yy,4,10);px(c,"#3b2b23",X+2,yy+11,W-4,2)}
  break;
 case "throne":
  frame(c,X,Y,W,H,"#8e6543","#4d382b","#e3bc67");px(c,"#70414c",X+W*.22,Y+5,W*.56,H-12);px(c,"#b66566",X+W*.29,Y+9,W*.42,H-20);px(c,"#e6bf6b",X+W*.2,Y+4,4,H-8);px(c,"#e6bf6b",X+W*.76,Y+4,4,H-8);px(c,"#ebcf8c",X+W*.44,Y+4,W*.12,7);break;
 case "banner":
  px(c,"#d4b16c",X,Y,W,2);px(c,"#923f4e",X+3,Y+2,W-6,H);px(c,"#e4bd68",X+W/2-2,Y+4,4,5);break;
 case "pillar":
  px(c,"#57554d",X+3,Y+3,W-1,H-1);frame(c,X,Y,W,H,"#b9b3a1","#8a8575","#ded3b6");px(c,"#a5a18e",X+4,Y+4,W-8,H-8);break;
 case "sofa":
  frame(c,X,Y,W,H,"#8b4e4d","#49382d","#c78971");px(c,"#ab6660",X+5,Y+5,W-10,H-10);px(c,"#693d3d",X+5,Y+5,W-10,4);px(c,"#be8b76",X+W/2-1,Y+9,2,H-14);break;
 case "piano":
  frame(c,X,Y,W,H,"#514139","#292624","#9e7f5f");px(c,"#261f24",X+6,Y+5,W-12,H-21);px(c,"#e8dfc8",X+6,Y+H-14,W-12,9);for(let j=8;j<W-8;j+=4)px(c,"#302b28",X+j,Y+H-14,1,8);for(let j=11;j<W-9;j+=8)px(c,"#262328",X+j,Y+H-14,3,5);break;
 case "lute":
  px(c,"#563d2a",X+W*.2,Y+H*.38,W*.6,H*.6);px(c,"#ad7746",X+W*.3,Y+H*.43,W*.4,H*.45);px(c,"#654a35",X+W*.45,Y+3,4,H*.6);px(c,"#e6c888",X+W*.5,Y+4,1,H*.7);break;
 case "weights":
  frame(c,X,Y,W,H,"#667268","#475049","#a6a991");for(let j=5;j<W-9;j+=15){px(c,"#3a4747",X+j,Y+6,5,12);px(c,"#acb3b0",X+j+5,Y+10,8,3);px(c,"#3a4747",X+j+13,Y+6,5,12)}break;
 case "dummy":
  px(c,"#413d32",X+W*.35,Y+2,4,H-4);px(c,"#b58c5e",X+4,Y+5,W-8,H*.4);px(c,"#d6b480",X+8,Y+7,W-16,6);px(c,"#745337",X+3,Y+H-8,W-6,5);break;
 case "stove":
  frame(c,X,Y,W,H,"#6e7773","#3c413e","#c3b8a0");for(let j=5;j<W-6;j+=13){px(c,"#323b38",X+j,Y+5,10,10);px(c,"#b39866",X+j+2,Y+7,6,6)}px(c,"#343b36",X+5,Y+H-7,W-10,4);break;
 case "fireplace":
  frame(c,X,Y,W,H,"#7c6e5d","#433a33","#c7b08c");px(c,"#322b2b",X+W*.25,Y+H*.3,W*.5,H*.5);px(c,"#d18f50",X+W*.38,Y+H*.4,W*.24,H*.35);break;
 case "window":
  px(c,"#3d4442",X,Y,W,H);px(c,"#94c3c6",X+2,Y+2,W-4,H-4);px(c,"#d0d7ba",X+W/2,Y+2,1,H-4);px(c,"#344243",X+2,Y+H/2,W-4,2);break;
 case "bench":
  frame(c,X,Y,W,H,"#a27d52","#423e2c","#d3b488");break;
 case "fountain":
  px(c,"#596b66",X+4,Y+4,W-8,H-4);frame(c,X,Y,W,H,"#a5b1a0","#637975","#d2cfb1");px(c,"#4f8997",X+8,Y+8,W-16,H-16);px(c,"#79b8c1",X+11,Y+11,W-22,H-22);px(c,"#87a69b",X+W/2-8,Y+H/2-8,16,16);px(c,"#d4e3c8",X+W/2-4,Y+H/2-4,8,8);break;
 case "tree":
  px(c,"#554135",X+W/2-3,Y+H*.45,6,H*.5);px(c,"#3c5643",X+2,Y+3,W-4,H*.65);px(c,"#547c4b",X+5,Y,W-10,H*.56);px(c,"#81a260",X+8,Y+3,W*.38,H*.25);break;
 case "plot":
  frame(c,X,Y,W,H,"#654c36","#443b30","#876b48");for(let yy=Y+5;yy<Y+H-5;yy+=10)for(let xx=X+4;xx<X+W-6;xx+=9){px(c,"#3e633b",xx,yy,6,6);px(c,"#94be62",xx+1,yy+1,4,3);px(c,"#deaa58",xx+2,yy+2,2,3)}break;
 case "tools":
  frame(c,X,Y,W,H,"#675a47","#41392e","#b5a07b");for(let i=4;i<W-5;i+=10){px(c,"#d1c6ad",X+i,Y+5,3,H/2);px(c,"#a17b50",X+i,Y+H/2,3,H/2-4)}break;
 }
}
export function drawCastle(c){
 px(c,"#304638",0,0,W,H);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const t=tiles[y][x],X=x*TILE,Y=y*TILE,n=hash(x,y);
  if(t==="void"){
   px(c,n%3===0?"#3c5540":"#334b3b",X,Y,TILE,TILE);
   if(n%4===0){px(c,"#576e4b",X+n%11,Y+n%9,2,3);px(c,"#668052",X+n%11+2,Y+n%9+1,1,2)}
   continue;
  }
  if(t==="wall"){
   px(c,"#363b36",X,Y,TILE,TILE);px(c,palette.wall[1],X+1,Y+1,14,11);
   px(c,palette.wall[2],X+1,Y+1,14,2);px(c,"#4c4e46",X+1,Y+11,14,3);
   px(c,"#4e5149",X+(y%2?5:11),Y+3,1,8);px(c,"#747268",X+1,Y+7,14,1);
   continue;
  }
  if(t==="door"){px(c,"#876a47",X,Y,16,16);px(c,"#ceb187",X+1,Y+2,14,2);px(c,"#69523a",X+1,Y+12,14,2);continue}
  const p=palette[t]||palette.corridor;
  px(c,p[n%3===0?1:0],X,Y,16,16);
  if(t==="wood"){px(c,p[2],X,Y+15,16,1);px(c,p[2],X+(y%2?5:12),Y,1,15);if(n%4===0)px(c,p[1],X+3,Y+4,8,1)}
  else if(t==="green"){if(n%3===0){px(c,"#99a96e",X+3,Y+6,2,3);px(c,"#526947",X+9,Y+9,2,3)}}
  else{px(c,p[2],X,Y+15,16,1);px(c,p[2],X+(y%2?6:0),Y,1,15);if(n%7===0)px(c,p[1],X+5,Y+4,3,2)}
 }
 // Architectural rugs, paths, and room-specific accents.
 rug(c,30*TILE,8*TILE,8*TILE,7*TILE,"#8c414b");
 rug(c,31*TILE,17*TILE,6*TILE,8*TILE,"#476d61");
 for(const r of ROOMS.filter(q=>q.owner))rug(c,(r.x+3)*TILE,(r.y+6)*TILE,4*TILE,3*TILE,r.id==="hari"?"#965b50":"#65756c");
 // Courtyard stone path and border.
 px(c,"#a0a28b",32*TILE,30*TILE,2*TILE,4*TILE);px(c,"#a0a28b",32*TILE,39*TILE,2*TILE,2*TILE);
 for(const r of ROOMS)for(const f of r.items)furniture(c,f);
 // Exterior towers, masonry merlons, and wall lanterns.
 for(const [x,y] of [[0,0],[COLS-2,0],[0,ROWS-2],[COLS-2,ROWS-2]]){
  frame(c,x*TILE,y*TILE,2*TILE,2*TILE,"#747569","#333c36","#b0ad8f");
  px(c,"#494f45",x*TILE+6,y*TILE+6,20,20);
  for(let i=0;i<2;i++){px(c,"#9f9d85",x*TILE+i*16,y*TILE,8,7);px(c,"#9f9d85",x*TILE+i*16,(y+2)*TILE-7,8,7)}
 }
 // Labels live on wall bands, not over characters or furniture.
 c.textAlign="center";c.textBaseline="middle";c.font="bold 10px system-ui, sans-serif";
 for(const r of ROOMS){
  const label=r.owner?BY_ID[r.owner].short.toUpperCase()+" · CHAMBER":r.name.toUpperCase();
  const cx=(r.x+r.w/2)*TILE,cy=r.y*TILE+7,bw=Math.min((r.w-.4)*TILE,c.measureText(label).width+16);
  px(c,"#41453f",cx-bw/2,cy-6,bw,12);c.fillStyle="#f0dfb9";c.fillText(label,cx,cy+0.5);
 }
 c.textAlign="left";
}

// 16×25 original base sprite, rendered with a distinct per-agent palette.
// Animation states are composed from pixel limbs, facial expressions, props,
// and direction. Each module controls its character's palette and timing.
export function drawSprite(c,p,x,y,{pose="idle",direction="down",time=0,king=false,scale=1.45,speaking=false}={}){
 const s=p.sprite,walk=pose==="walk",sleep=pose==="sleep",talk=pose==="talk"||speaking,laugh=pose==="laugh",work=["work","exercise","music","read","eat"].includes(pose);
 const rhythm=Math.sin(time*p.animation.walk*Math.PI*2),bob=walk?Math.round(Math.abs(rhythm)*2):Math.round(Math.sin(time*p.animation.idle*Math.PI)*.6);
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 px(c,"#19231d66",-7,3,14,4);
 if(sleep){c.translate(0,-4);c.rotate(Math.PI/2)}else c.translate(0,-bob);
 const left=direction==="left",right=direction==="right",back=direction==="up",side=left||right;
 if(left)c.scale(-1,1);
 // Head, torso, sleeves, hands and feet.
 px(c,"#29272b",-5,-23,10,10);px(c,s.hair,-4,-22,8,3);px(c,s.skin,-4,-19,8,7);
 if(back){px(c,s.hair,-4,-22,8,9)}
 else if(side){px(c,s.skin,3,-17,2,3);px(c,"#34282a",2,-17,1,1);px(c,"#9f654d",3,-14,1,1)}
 else{px(c,"#322834",-3,-17,1,1);px(c,"#322834",2,-17,1,1);px(c,"#9a5b49",-1,-14,talk&&Math.sin(time*p.animation.talk*5)>0?3:2,talk?2:1)}
 if(s.accessory==="headband"){px(c,s.trim,-5,-21,10,2);px(c,s.trim,4,-20,2,4)}
 if(s.accessory==="shark"){px(c,"#8fc8dc",-4,-25,7,4);px(c,"#4b7e97",-2,-28,3,5);px(c,"#d3edf4",-4,-21,8,1)}
 if(s.accessory==="hat"){px(c,"#322541",-9,-23,18,3);px(c,"#58436d",-5,-29,10,6);px(c,"#58436d",-3,-34,6,6);px(c,s.trim,-5,-25,10,2)}
 if(king){px(c,"#6b4c29",-5,-27,10,4);px(c,"#f1c765",-5,-28,10,3);px(c,"#f8df89",-5,-30,2,3);px(c,"#f8df89",-1,-31,2,4);px(c,"#f8df89",3,-30,2,3);px(c,"#ad5962",-1,-27,2,1)}
 px(c,"#302b2e",-6,-13,12,10);px(c,s.shirt,-5,-12,10,8);px(c,s.trim,-4,-5,8,1);
 if(s.accessory==="cloak"){px(c,s.shirt,-7,-12,2,11);px(c,"#bd716a",5,-12,2,11);px(c,s.trim,-5,-12,10,1)}
 if(s.accessory==="scarf"){px(c,s.trim,-5,-13,10,2);px(c,s.trim,2,-11,2,5)}
 const swing=walk?Math.round(rhythm*2):work?Math.round(Math.sin(time*p.animation.gesture*8)*2):laugh?Math.round(Math.sin(time*10)*2):0;
 px(c,s.shirt,-7,-11+swing,3,5);px(c,s.skin,-7,-6+swing,3,2);
 px(c,s.shirt,4,-11-swing,3,5);px(c,s.skin,4,-6-swing,3,2);
 const step=walk?Math.round(rhythm*2):0;
 px(c,s.pants,-4,-4+step,3,4);px(c,s.pants,1,-4-step,3,4);
 px(c,s.boots,-5,step,4,2);px(c,s.boots,1,-step,4,2);
 if(pose==="sit"){px(c,s.pants,-5,-3,10,4);px(c,s.boots,-5,0,4,2);px(c,s.boots,1,0,4,2)}
 if(pose==="read"){px(c,"#4b332a",-5,-9,10,7);px(c,"#e4d8b4",-4,-8,4,5);px(c,"#c3b398",1,-8,3,5)}
 if(pose==="music"){px(c,"#87552f",-6,-9,8,8);px(c,"#d4a166",-5,-8,6,6);px(c,"#66503d",1,-10,8,2);px(c,"#edd4a0",-3,-6,11,1)}
 if(pose==="exercise"){px(c,"#4d5654",-9,-10+swing,4,5);px(c,"#b2b9ad",-6,-8+swing,12,2);px(c,"#4d5654",5,-10+swing,4,5)}
 if(pose==="work"){px(c,"#876144",5,-10,2,8);px(c,"#b3b9ae",3,-12,6,3)}
 if(pose==="eat"){px(c,"#e7c06e",3,-9,4,3)}
 if(laugh){px(c,"#e8b7a2",-4,-15,2,1);px(c,"#e8b7a2",3,-15,2,1)}
 c.restore();
}
const drawBubble=(c,a,x,y,occupied=[])=>{
 const words=a.bubble.text.split(/\s+/),lines=[];let lineText="";
 c.font="12px system-ui,sans-serif";
 for(const w of words){const next=(lineText+" "+w).trim();if(c.measureText(next).width>222&&lineText){lines.push(lineText);lineText=w}else lineText=next}
 if(lineText)lines.push(lineText);
 const max=lines.slice(0,4);if(lines.length>4)max[3]=max[3].slice(0,-3)+"…";
 const bw=Math.max(65,...max.map(t=>c.measureText(t).width+16)),bh=max.length*15+12;
 let bx=clamp(x-bw/2,4,W-bw-4),by=Math.max(4,y-49-bh);
 const overlaps=(xx,yy)=>occupied.some(r=>xx<r.x+r.w+4&&xx+bw+4>r.x&&yy<r.y+r.h+4&&yy+bh+4>r.y);
 if(overlaps(bx,by)){const candidates=[];for(let j=1;j<=4;j++){candidates.push([bx,by-j*(bh+8)],[bx,by+j*(bh+8)],[bx-j*(bw+8),by],[bx+j*(bw+8),by])}const found=candidates.find(([xx,yy])=>xx>=4&&xx+bw<W-4&&yy>=4&&yy+bh<H-4&&!overlaps(xx,yy));if(found)[bx,by]=found;else return;}
 occupied.push({x:bx,y:by,w:bw,h:bh});
 line(c,"#d7d0b0",clamp(x,bx+4,bx+bw-4),by+bh,x,y-23,1);
 px(c,"#21352b",bx+2,by+3,bw,bh);px(c,"#eae1c9",bx,by,bw,bh);px(c,"#f8edcf",bx+2,by+2,bw-4,bh-4);px(c,"#eae1c9",clamp(x-3,bx+3,bx+bw-8),by+bh,7,5);
 c.textAlign="center";c.textBaseline="middle";c.fillStyle="#302c29";max.forEach((t,i)=>c.fillText(t,bx+bw/2,by+9+i*15));c.textAlign="left";
};
function weather(c,w,time){
 const hour=(8+24*((w.activeMs||0)%((w.settings?.dayMinutes||10)*60000))/((w.settings?.dayMinutes||10)*60000))%24,night=hour<6||hour>=19;
 if(night||!w.world.power){px(c,night?"#18294570":"#20293955",0,0,W,H);if(!w.world.power)px(c,"#10192338",0,0,W,H)}
 if(w.world.weather==="storm"){
  px(c,"#293b5860",0,0,W,H);
  c.save();c.beginPath();c.rect(0,0,W,16);c.rect(0,H-16,W,16);c.rect(0,0,16,H);c.rect(W-16,0,16,H);
  for(const r of ROOMS.filter(r=>r.floor==="green"))c.rect((r.x+1)*TILE,(r.y+1)*TILE,(r.w-2)*TILE,(r.h-2)*TILE);
  c.clip();c.strokeStyle="#c1dded88";c.lineWidth=1.3;
  for(let i=0;i<105;i++){const xx=(hash(i,17)*7+time*103)%W,yy=(hash(i,92)*13+time*260)%H;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-8,yy+15);c.stroke()}
  c.restore();
  if(Math.sin(time*.73)> .988&&Math.sin(time*24)>.5)px(c,"#eef7ff70",0,0,W,H);
 }
 if(w.world.weather==="heat")px(c,"#d1a5502b",0,0,W,H);
}
export function drawScene(c,w,{time=0,alpha=1,selected=null,base=null,labels=true}={}){
 if(base)c.drawImage(base,0,0);else drawCastle(c);
 weather(c,w,time);
 // A few environmental indicators directly affect the map.
 if(!w.world.secure){const f=ROOM.hall.items.find(q=>q.kind==="window");px(c,"#e5ac65",f.x*TILE+3,f.y*TILE+3,6,8)}
 if(w.world.damage){const x=61*TILE,y=33*TILE;px(c,"#d17958",x,y,5,4);px(c,"#eec368",x+1,y+1,3,2)}
 const people=PEOPLE.map(p=>({p,a:w.residents[p.id]})).filter(z=>z.a?.alive&&z.a?.present).sort((a,b)=>a.a.y-b.a.y);
 const positions=[];
 for(const {p,a} of people){
  let x=(a.prevX+(a.x-a.prevX)*alpha+.5)*TILE,y=(a.prevY+(a.y-a.prevY)*alpha+.7)*TILE;
  // Slight separation prevents residents sharing a tile from hiding each other.
  const overlap=positions.filter(z=>Math.abs(z.x-x)<9&&Math.abs(z.y-y)<9).length;x+=overlap*9;
  if(a.pose==="sleep"){const bed=ROOM[a.home||p.home].items.find(f=>f.kind==="bed");if(bed&&roomAt(a.x,a.y)===(a.home||p.home)){x=(bed.x+bed.w/2)*TILE;y=(bed.y+bed.h/2+(w.world.partner===p.id?-.65:p.id==="witch"&&w.world.partner?.65:0))*TILE+8}}
  positions.push({id:p.id,x,y});
  if(selected===p.id){c.strokeStyle="#f4d585";c.lineWidth=2;c.beginPath();c.ellipse(x,y+1,13,7,0,0,Math.PI*2);c.stroke()}
  const clash=w.meeting?.clash,clashing=clash?.pair?.includes(p.id)&&w.tick<clash.endTick;
  if(clashing){const blink=Math.sin(time*18)*3;x+=blink*(p.id===clash.pair[0]?1:-1);c.strokeStyle="#e8bb6e";c.lineWidth=2;c.beginPath();c.ellipse(x,y-7,14+Math.abs(blink),19,0,0,Math.PI*2);c.stroke();}
  const pose=clashing?"exercise":a.reactionUntil>w.tick?"laugh":a.bubble&&a.pose==="idle"?"talk":a.pose;
  drawSprite(c,p,x,y,{pose,direction:a.direction,time,king:w.king===p.id,speaking:Boolean(a.bubble&&a.bubble.until>w.speechClock)});
  if(labels){c.font="bold 10px system-ui,sans-serif";const bw=c.measureText(p.short).width+8;px(c,"#14241fdd",x-bw/2,y+7,bw,12);c.textAlign="center";c.textBaseline="middle";c.fillStyle=p.color;c.fillText(p.short,x,y+13);c.textAlign="left"}
 }
 const z=positions.find(p=>p.id===w.activeSpeech?.actor);if(z){const a=w.residents[z.id];if(a.bubble&&a.bubble.until>w.speechClock)drawBubble(c,a,z.x,z.y,[])}
 return positions;
}

// ── 4 · Canvas camera, hit testing and main application contract ──────────────
export class CanvasView{
 constructor(canvas,select){
  this.canvas=canvas;this.c=canvas.getContext("2d");this.select=select;this.zoom=1;this.pan={x:0,y:0};this.positions=[];this.transform={scale:1,ox:0,oy:0};this.drag=null;
  this.base=document.createElement("canvas");this.base.width=W;this.base.height=H;drawCastle(this.base.getContext("2d"));
  canvas.addEventListener("pointerdown",e=>{this.drag={x:e.clientX,y:e.clientY,px:this.pan.x,py:this.pan.y,moved:false};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.hypot(dx,dy)>5)this.drag.moved=true;if(this.drag.moved){this.pan.x=this.drag.px+dx;this.pan.y=this.drag.py+dy}});
  const release=e=>{if(!this.drag)return;if(!this.drag.moved){const r=canvas.getBoundingClientRect(),p={x:(e.clientX-r.left-this.transform.ox)/this.transform.scale,y:(e.clientY-r.top-this.transform.oy)/this.transform.scale},near=this.positions.map(z=>({...z,d:Math.hypot(z.x-p.x,z.y-13-p.y)})).sort((a,b)=>a.d-b.d)[0];if(near?.d<26)this.select(near.id)}this.drag=null};
  canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",()=>this.drag=null);
  canvas.addEventListener("wheel",e=>{e.preventDefault();this.changeZoom(e.deltaY<0?1.12:.89)}, {passive:false});
 }
 changeZoom(f){this.zoom=clamp(this.zoom*f,.7,3.2)}
 reset(){this.zoom=1;this.pan={x:0,y:0}}
 draw(w,time,alpha,selected){
  const canvas=this.canvas,c=this.c,rect=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  const cw=Math.max(1,rect.width),ch=Math.max(1,rect.height),width=Math.round(cw*dpr),height=Math.round(ch*dpr);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle="#24382d";c.fillRect(0,0,cw,ch);
  const scale=Math.min(cw/W,ch/H)*this.zoom,ox=(cw-W*scale)/2+this.pan.x,oy=(ch-H*scale)/2+this.pan.y;
  this.transform={scale,ox,oy};c.translate(ox,oy);c.scale(scale,scale);c.imageSmoothingEnabled=false;
  this.positions=drawScene(c,w,{time,alpha,selected,base:this.base});
 }
}
