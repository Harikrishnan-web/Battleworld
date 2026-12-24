import hari from "./agents/harikrishnan.js";
import jeeva from "./agents/jeeva.js";
import akshay from "./agents/akshay.js";
import sugu from "./agents/avaninth.js";
import giri from "./agents/girijan.js";

// ── 1 · Castle data and navigation ─────────────────────────────────────────────
export const PEOPLE=[hari,jeeva,akshay,sugu,giri];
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
 room("storage","Storage",58,15,8,11,"service",[[61,15],[61,25]],[item("crate",59,17,2,2),item("crate",63,17,2,2),item("crate",59,22,2,2),item("crate",63,22,2,2)]),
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
 const owner=ROOM[zone[y][x]]?.owner;return !owner||owner===id;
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
const actionObject={eat:"table",sleep:"bed",exercise:"weights",read:"books",music:"piano",experiment:"benchwork",repair:"benchwork",secure:"window",harvest:"plot",cook:"stove"};
const actionRoom={eat:"kitchen",exercise:"gym",read:"library",music:"music",experiment:"workshop",repair:"workshop",secure:"hall",harvest:"garden",cook:"kitchen"};
const ACTIONS=new Set(["move","social","speak","joke","sleep","eat","exercise","read","music","experiment","repair","secure","harvest","cook","vote","wait","request_help","offer_help","call_meeting"]);
const duration={move:1,social:5,speak:3,joke:4,sleep:18,eat:7,exercise:12,read:11,music:11,experiment:10,repair:8,secure:6,harvest:10,cook:8,vote:1,wait:5,request_help:3,offer_help:5};
const publicRooms=ROOMS.filter(r=>!r.owner).map(r=>r.id);
const participant=(a,b)=>roomAt(a.x,a.y)===roomAt(b.x,b.y)&&dist(a,b)<=10;

export const EVENTS={
 storm:{label:"Thunderstorm",text:"Thunder rolls across the valley. A violent storm approaches the castle.",patch:{weather:"storm",secure:false}},
 outage:{label:"Power outage",text:"The castle's electrical relay fails; the lights go out.",patch:{power:false,damage:1}},
 shortage:{label:"Food shortage",text:"Supplies are running dangerously low.",patch:{food:2,produce:2}},
 damage:{label:"Equipment failure",text:"A workshop mechanism breaks down.",patch:{damage:3}},
 heat:{label:"Heatwave",text:"An oppressive heatwave settles over the castle.",patch:{weather:"heat"}},
 festival:{label:"Castle festival",text:"A festival has been announced. Everyone is invited to the great hall.",patch:{}},
 election:{label:"Royal election",text:"The council calls a royal election. Residents will nominate the next ruler.",patch:{}},
 calm:{label:"Clear skies",text:"The storm clouds disperse. The weather becomes peaceful.",patch:{weather:"clear"}}
};
export function classify(text){
 const s=text.toLowerCase();
 if(/clear skies|storm.*(end|over|stop)|weather.*clear/.test(s))return"calm";
 if(/election|vote.*king|choose.*(ruler|king)/.test(s))return"election";
 if(/storm|thunder|heavy rain|lightning/.test(s))return"storm";
 if(/blackout|power (cut|failure|outage)|electricity.*(off|fail|lost)/.test(s))return"outage";
 if(/food shortage|no food|running out of food|food.*scarce/.test(s))return"shortage";
 if(/equipment.*(fail|break)|broken.*equipment/.test(s))return"damage";
 if(/heatwave|heat wave|extreme heat/.test(s))return"heat";
 if(/festival|party|celebration/.test(s))return"festival";
 return"custom";
}
const initialStats={hari:[79,51,75,35,55],jeeva:[92,37,83,82,45],akshay:[63,42,70,28,61],sugu:[85,49,87,45,52],giri:[85,47,89,46,68]};
const VERSION=4, SAVE_KEY="battleworld.v4";
export const formatTime=t=>{const n=8*60+t;return "Day "+(1+Math.floor(n/1440))+" · "+String(Math.floor(n/60)%24).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
export const roomName=(a)=>ROOM[roomAt(a.x,a.y)]?.name||"Passage";

export const topicLabel=t=>({morning:"today's plans",storm:"the approaching storm",outage:"the power outage",shortage:"the food shortage",damage:"the damaged equipment",heat:"the heatwave",festival:"the festival",election:"royal succession",calm:"the return of clear skies",custom:"GOD's new situation",everyday:"castle life",invention:"a new invention",training:"training together",music:"music and reflection",friendship:"catching up",help:"a request for help"}[t]||t);
const goalLabel=(t,target)=>({secure:"Secure the windows",repair:"Restore the equipment",cook:"Prepare meals",harvest:"Gather produce",experiment:"Try a prototype",music:"Play music",read:"Study in the library",exercise:"Train",sleep:"Rest",eat:"Eat a meal",vote:"Choose a ruler",offer_help:"Help a resident",social:"Spend time with friends",joke:"Make friends laugh",speak:"Share an idea",request_help:"Ask for assistance",move:"Visit "+(ROOM[target]?.name||"the castle"),wait:"Observe surroundings"}[t]||t);
const urgentTopics=new Set(["storm","outage","damage","shortage","help","election"]);
const validTopics=new Set(["morning","storm","outage","damage","shortage","heat","festival","election","calm","custom","everyday","invention","training","music","friendship","help"]);
export class World{
 constructor({random=Math.random}={}){
  this.random=random;this.tick=0;this.clockOffset=0;this.king="hari";this.sequence=0;this.event={id:0,kind:"calm",text:"A new day begins at the castle."};
  this.world={weather:"clear",power:true,food:24,produce:10,damage:0,secure:true,help:null};
  this.log=[];this.residents={};this.election=null;this.brain=null;this.onBrainStatus=()=>{};this.pending=new Set();this.meeting=null;this.sessions=[];this.meetingSequence=0;this.nextMeeting=0;this.meetingPending=null;this.speechClock=0;this.activeSpeech=null;this.lastSpeech=null;this.cloudNextAt=0;
  PEOPLE.forEach((p,i)=>{
   const r=ROOM[p.start];const point=nearest(r,p.id,{x:r.x+r.w/2,y:r.y+r.h/2});
   const [energy,hunger,mood,fitness,knowledge]=initialStats[p.id];
   this.residents[p.id]={id:p.id,...point,prevX:point.x,prevY:point.y,direction:"down",energy,hunger,mood,fitness,knowledge,activity:"Beginning the day",intent:"Choose how to begin the day",socialNeed:42+i*5,meeting:null,invite:null,lastCall:-1000,lastCallEvent:-1,lastDecision:"Beginning the day",decisionSource:"rules",pose:"idle",reputation:50,trust:Object.fromEntries(PEOPLE.filter(q=>q.id!==p.id).map(q=>[q.id,50])),memory:[],handled:[],next:i*2,task:null,bubble:null,vote:null};
  });
  this.record("god","event","The gates open. Harikrishnan receives the crown.",null,true);

 }
 record(actor,type,text,place=null,all=false,meta={}){
  const owner=this.residents[actor],loc=owner?{x:owner.x,y:owner.y}:place;
  const entry={tick:this.tick,time:this.timeLabel(),actor,type,text:String(text).slice(0,220),room:loc?roomAt(loc.x,loc.y):null,event:this.event.id,...meta};
  this.log.push(entry);if(this.log.length>280)this.log.shift();
  for(const a of Object.values(this.residents))if(all||a.id===actor||meta.recipients?.includes(a.id)||(loc&&participant(a,loc))){
   a.memory.push({...entry});if(a.memory.length>45)a.memory.shift();
  }
  return entry;
 }
 introduce(text,preset=null){
  text=String(text).trim().slice(0,400);if(!preset&&!text)throw Error("Enter a situation.");
  const kind=preset&&EVENTS[preset]?preset:classify(text),e=EVENTS[kind];
  if(!text)text=e.text;
  this.event={id:++this.sequence,kind,text};
  if(e){const patch={...e.patch};if(patch.damage!==undefined)patch.damage=Math.max(this.world.damage,patch.damage);if(patch.food!==undefined)patch.food=Math.min(this.world.food,patch.food);if(patch.produce!==undefined)patch.produce=Math.min(this.world.produce,patch.produce);Object.assign(this.world,patch);}
  if(kind==="election"){
   this.election={id:this.sequence,votes:{},started:this.tick};for(const a of Object.values(this.residents))a.vote=null;
  }else this.election=null;
  this.record("god","event",text,null,true);
  // GOD changes shared circumstances, not residents' choices or destinations.
  this.nextMeeting=Math.min(this.nextMeeting,this.tick);
  for(const a of Object.values(this.residents)){
   if(!a.task&&!a.meeting)a.next=Math.min(a.next,this.tick+1);
  }
  return kind;
 }
 timeLabel(){return formatTime(this.tick+this.clockOffset)}
 setHour(hour){if(!Number.isFinite(hour)||hour<0||hour>=24)return false;const now=8*60+this.tick+this.clockOffset,day=Math.floor(now/1440);this.clockOffset=day*1440+hour*60-8*60-this.tick;this.record("god","event","GOD changes the time to "+String(hour).padStart(2,"0")+":00.",null,true);return true}
 decree(id){if(!BY_ID[id])return false;this.king=id;this.election=null;for(const a of Object.values(this.residents))a.vote=null;this.record("god","crown",BY_ID[id].name+" receives the crown by decree.",null,true);return true}
 view(id){
  const a=this.residents[id];
  return {self:{id,room:roomAt(a.x,a.y),energy:a.energy,hunger:a.hunger,mood:a.mood,socialNeed:a.socialNeed,activity:a.activity,task:a.task?.type||null,lastCall:a.lastCall,lastCallEvent:a.lastCallEvent,fitness:a.fitness,knowledge:a.knowledge,trust:{...a.trust},memory:a.memory.slice(-10),handled:[...a.handled],vote:a.vote},
   tick:this.tick,world:{...this.world},king:this.king,event:{...this.event},election:this.election?{id:this.election.id,votes:{...this.election.votes}}:null,
   nearby:Object.values(this.residents).filter(b=>b.id!==id&&participant(a,b)).map(b=>({id:b.id,name:BY_ID[b.id].name,activity:b.activity,mood:b.mood})),
   residents:PEOPLE.map(p=>({id:p.id,name:p.name,reputation:this.residents[p.id].reputation,room:roomAt(this.residents[p.id].x,this.residents[p.id].y),activity:this.residents[p.id].activity})),rooms:ROOMS.filter(r=>!r.owner||r.owner===id).map(r=>({id:r.id,name:r.name})),time:this.timeLabel(),canCall:!this.meeting&&this.tick>=this.nextMeeting&&(this.tick-a.lastCall>=240||a.lastCallEvent!==this.event.id),invitation:a.invite?{...a.invite}:null,conversation:this.meeting&&a.meeting===this.meeting.id?this.meetingView():null};
 }
 helpers(o){
  return {chance:n=>this.random()<n,pick:xs=>{
   const said=o.self.memory.filter(m=>m.actor===o.self.id&&["speak","joke"].includes(m.type)).map(m=>m.text);
   const fresh=xs.filter(x=>!said.slice(-6).includes(x)), pool=fresh.length?fresh:xs.filter(x=>x!==said.at(-1));const values=pool.length?pool:xs;
   return values[Math.floor(this.random()*values.length)];
  },recent:(type,ticks)=>o.self.memory.some(m=>m.type===type&&m.actor===o.self.id&&this.tick-m.tick<ticks),fresh:kind=>o.event.kind===kind&&!o.self.handled.includes(o.event.id),
   go:(type,target,speech="")=>({type,target,speech}),talk:speech=>({type:"speak",speech,target:""}),
   invite:(topic,room,preferred=[],count=2,reason="I'd like to talk.")=>{
    const pool=o.residents.filter(p=>p.id!==o.self.id).map(p=>({id:p.id,score:(o.self.trust[p.id]??50)+(preferred.includes(p.id)?20:0)+(p.room===o.self.room?8:0)+this.random()*30-o.self.memory.filter(m=>m.type==="invite"&&m.actor===o.self.id&&m.to===p.id&&o.tick-m.tick<500).length*18}));
    pool.sort((a,b)=>b.score-a.score);
    return {type:"call_meeting",topic,target:room,invitees:pool.slice(0,count).map(p=>p.id),speech:reason};
   },
   election:v=>v.election&&!Object.hasOwn(v.election.votes,v.self.id),
   vote:(v,bias={})=>{
    const candidates=v.residents.map(p=>({id:p.id,score:(v.self.trust[p.id]??48)*.55+p.reputation*.4+(bias[p.id]||0)-(p.id===v.king?3:0)+this.random()*9}));
    candidates.sort((a,b)=>b.score-a.score);return {type:"vote",target:candidates[0].id,speech:""};
   }};
 }
 ruleDecision(id){
  const o=this.view(id),h=this.helpers(o),p=BY_ID[id];
  // The individual chooses whether to organize a meeting, not the world.
  if(o.self.hunger>69&&o.world.food>0)return h.go("eat","kitchen");
  if(o.self.energy<23)return h.go("sleep",p.home);
  if(o.world.food<5&&o.world.produce<2)return h.go("harvest","garden");
  if(o.canCall&&o.self.energy>28&&o.self.hunger<77){
   const proposal=p.initiative(o,h);
   if(proposal)return proposal;
  }
  return p.decide(o,h);
 }
 normalize(id,d){
  if(!d||!ACTIONS.has(d.type))return {type:"wait",target:"",speech:""};
  let type=d.type,target=typeof d.target==="string"?d.target.slice(0,40):"",speech=typeof d.speech==="string"?d.speech.trim().slice(0,180):"";
  if(type==="call_meeting"){
   const invitees=Array.isArray(d.invitees)?[...new Set(d.invitees.filter(x=>x!==id&&Object.hasOwn(BY_ID,x)))].slice(0,4):[];
   const topic=validTopics.has(d.topic)?d.topic:"everyday";
   return {type,target:publicRooms.includes(target)?target:"hall",topic,invitees,speech};
  }
  if(type==="vote"&&(!this.election||!BY_ID[target]||Object.hasOwn(this.election.votes,id)))type="wait";
  if(type==="sleep")target=BY_ID[id].home;
  if(type==="offer_help")target=this.world.help?.room||roomAt(this.residents[id].x,this.residents[id].y)||"hall";
  if(actionRoom[type])target=actionRoom[type];
  if(!["vote","speak","wait","request_help"].includes(type)&&(!ROOM[target]||(ROOM[target].owner&&ROOM[target].owner!==id))){type="wait";target=""}
  if(type==="social")target=ROOM[target]?target:"hall";
  return {type,target,speech};
 }
 plan(id,raw){
  const a=this.residents[id],d=this.normalize(id,raw);
  if(!a||a.task||!raw||a.meeting)return false;
  a.lastDecision=raw.type==="call_meeting"?"Call a meeting: "+topicLabel(d.topic):goalLabel(d.type,d.target);
  a.decisionSource=raw.source||"rules";
  if(d.type==="call_meeting"){
   if(this.callMeeting(id,d))return true;
   a.next=this.tick+4;return false;
  }
  let target=null,path=[];
  if(ROOM[d.target]&&!["vote","speak","wait","request_help"].includes(d.type)){
   const r=ROOM[d.target],obj=r.items.find(f=>f.kind===actionObject[d.type]);
   const point=obj?{x:obj.x+obj.w/2,y:obj.y+obj.h/2}:{x:r.x+r.w/2,y:r.y+r.h/2};
   target=nearest(r,id,point,Object.values(this.residents).filter(b=>b.id!==id));
   if(!target||(path=pathfind(a,target,id))===null){a.next=this.tick+3;a.activity="Cannot reach destination";return false}
  }
  a.task={...d,path,stage:path.length?"travel":"work",remaining:duration[d.type]||4,started:false};
  a.intent=goalLabel(d.type,d.target);
  a.pose=path.length?"walk":"idle";
  a.activity=path.length?"Walking to "+ROOM[d.target].name:"Preparing";
  return true;
 }
 speechBusy(){return !!this.activeSpeech&&this.speechClock<this.activeSpeech.until}
 speak(a,text,type="speak",meta={}){
  text=String(text||"").trim().slice(0,220);
  if(!text||this.speechBusy())return false;
  // A single shared speaking floor. Reading time uses a separate clock.
  if(this.meeting&&!meta.meeting)return false;
  const words=text.split(/\s+/).length,hold=clamp(Math.ceil(words*1.65+8),22,64);
  for(const r of Object.values(this.residents))r.bubble=null;
  const utterance={actor:a.id,to:meta.to||null,text,source:meta.source||"rules",until:this.speechClock+hold,started:this.speechClock};
  this.activeSpeech=utterance;this.lastSpeech={...utterance};
  a.bubble={text,until:utterance.until};this.record(a.id,type,text,null,false,meta);
  return true;
 }
 startAction(a){
  const t=a.task;t.started=true;
  const descriptions={move:"Arrives",social:"Socializing",speak:"Talking",joke:"Telling a joke",sleep:"Sleeping",eat:"Eating",exercise:"Training",read:"Reading",music:"Playing music",experiment:"Experimenting",repair:"Repairing equipment",secure:"Securing windows",harvest:"Harvesting",cook:"Cooking",vote:"Voting",wait:"Observing",request_help:"Asking for help",offer_help:"Helping"};
  a.activity=descriptions[t.type]||"Observing";
  a.pose={move:"idle",social:"sit",speak:"talk",joke:"talk",sleep:"sleep",eat:"eat",exercise:"exercise",read:"read",music:"music",experiment:"work",repair:"work",secure:"work",harvest:"work",cook:"work",vote:"think",wait:"idle",request_help:"talk",offer_help:"work"}[t.type]||"idle";
  const said=t.speech&&this.speak(a,t.speech,t.type==="joke"?"joke":"speak",{source:a.decisionSource});
  if(t.speech&&!said&&["speak","joke"].includes(t.type)){a.activity="Waiting quietly";a.pose="idle";}
  if(t.type==="joke"&&said)for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b)){
   b.mood=clamp(b.mood+5);b.trust[a.id]=clamp(b.trust[a.id]+2);b.reactionUntil=this.tick+4;
   this.record(b.id,"reaction",BY_ID[b.id].short+" laughs.");
  }
 }
 finish(a,t){
  const w=this.world;
  const note=(type,text)=>this.record(a.id,type,text);
  switch(t.type){
   case "eat":if(w.food>0){w.food--;a.hunger=clamp(a.hunger-55);a.energy=clamp(a.energy+12);a.mood=clamp(a.mood+3);note("action","Ate a meal. Food remaining: "+w.food+".")}else note("action","Found no food in the kitchen.");break;
   case "sleep":a.energy=clamp(a.energy+38);a.mood=clamp(a.mood+5);note("action","Rested in their chamber.");break;
   case "exercise":a.fitness=clamp(a.fitness+1.5);a.energy=clamp(a.energy-12);a.mood=clamp(a.mood+5);note("action","Completed physical training.");break;
   case "read":a.knowledge=clamp(a.knowledge+1.5);a.mood=clamp(a.mood+2);note("action","Read in the library.");break;
   case "music":a.mood=clamp(a.mood+7);for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b)){b.mood=clamp(b.mood+5);b.trust[a.id]=clamp(b.trust[a.id]+1)}note("action","Played music in the music room.");break;
   case "secure":if(!w.secure){w.secure=true;a.reputation=clamp(a.reputation+3);note("world","The castle windows are secured.");}break;
   case "repair":if(w.damage>0||!w.power){w.damage=Math.max(0,w.damage-1);if(w.damage===0){w.power=true;if(w.help){const asker=this.residents[w.help.from];if(asker&&asker.id!==a.id){asker.trust[a.id]=clamp(asker.trust[a.id]+5);note("world",BY_ID[asker.id].short+" receives help with the repair.")}w.help=null}}a.reputation=clamp(a.reputation+3);note("world","Repaired equipment. "+w.damage+" fault(s) remain.");for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b))b.trust[a.id]=clamp(b.trust[a.id]+3)}break;
   case "experiment":if(this.random()<.26){w.damage=Math.min(5,w.damage+1);a.mood=clamp(a.mood-8);a.reputation=clamp(a.reputation-2);note("incident","An experiment misfired and damaged equipment.");w.help={from:a.id,room:"workshop",reason:"Failed experiment"};this.speak(a,"That didn't go as planned. Can someone help me?","speak");}else{a.knowledge=clamp(a.knowledge+2);a.reputation=clamp(a.reputation+1);a.mood=clamp(a.mood+4);note("action","Completed a useful prototype.")}break;
   case "harvest":w.produce=Math.min(30,w.produce+4);a.energy=clamp(a.energy-5);note("world","Harvested four units of produce.");break;
   case "cook":if(w.produce>=2){w.produce-=2;w.food=Math.min(40,w.food+5);a.reputation=clamp(a.reputation+2);note("world","Prepared five meals.")}else note("action","Not enough produce to cook.");break;
   case "social":a.socialNeed=clamp(a.socialNeed-12);for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b)){a.trust[b.id]=clamp(a.trust[b.id]+1);b.trust[a.id]=clamp(b.trust[a.id]+1);a.mood=clamp(a.mood+2)}break;
   case "request_help":{const r=roomAt(a.x,a.y);if(r&&!ROOM[r].owner){w.help={from:a.id,room:r,reason:"Requested assistance"};note("action","Requested assistance in "+ROOM[r].name+".")}break;}
   case "offer_help":{const asker=w.help&&this.residents[w.help.from];if(asker&&participant(a,asker)){asker.trust[a.id]=clamp(asker.trust[a.id]+4);asker.mood=clamp(asker.mood+4);w.help=null;note("action","Helped "+BY_ID[asker.id].name+".")}else for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b)){b.trust[a.id]=clamp(b.trust[a.id]+2);b.mood=clamp(b.mood+2)}break;}
   case "vote":this.castVote(a.id,t.target);break;
   case "move":note("action","Arrived at "+ROOM[t.target]?.name+".");break;
  }
  const relevant={storm:["secure","speak","joke","social"],outage:["repair","speak","joke"],shortage:["cook","harvest","joke","speak"],damage:["repair","speak"],heat:["rest","sleep","social","speak"],festival:["social","joke"],custom:["speak","social","request_help"],election:["vote"],calm:[]};
  if(this.event.id&&(relevant[this.event.kind]||[]).includes(t.type)&&!a.handled.includes(this.event.id)){a.handled.push(this.event.id);a.handled=a.handled.slice(-24)}
  a.task=null;a.pose="idle";a.next=this.tick+2+Math.floor(this.random()*4);
 }
 castVote(id,target){
  if(!this.election||!BY_ID[target]||Object.hasOwn(this.election.votes,id))return;
  this.election.votes[id]=target;this.residents[id].vote=target;
  this.record(id,"vote",BY_ID[id].short+" nominates "+BY_ID[target].name+".",null,true);
  if(Object.keys(this.election.votes).length===PEOPLE.length||Object.values(this.election.votes).filter(v=>v===target).length>=3)this.resolveElection();
 }
 resolveElection(){
  if(!this.election)return;
  const counts={};for(const id of Object.values(this.election.votes))counts[id]=(counts[id]||0)+1;
  const order=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  if(order.length&&(!order[1]||order[0][1]>order[1][1])){
   this.king=order[0][0];this.record("world","crown",BY_ID[this.king].name+" wins the election with "+order[0][1]+" nomination(s).",null,true);
  }else this.record("world","crown","The election is tied. The current ruler remains.",null,true);
  this.election=null;
 }


 meetingView(){
  const m=this.meeting;if(!m)return null;
  return {topic:m.topic,reason:m.reason,host:m.host,room:m.room,eventText:this.event.text,participants:m.participants.filter(id=>this.residents[id].meeting===m.id).map(id=>({id,name:BY_ID[id].name})),messages:m.messages.slice(-8),commitments:m.commitments.slice(),turn:m.turn};
 }
 callMeeting(id,d){
  const a=this.residents[id];
  if(this.meeting||this.tick<this.nextMeeting||(this.tick-a.lastCall<240&&a.lastCallEvent===this.event.id)||!d.invitees.length||a.energy<20||a.hunger>84)return false;
  const m={id:++this.meetingSequence,host:id,room:d.target,topic:d.topic,reason:d.speech||"Let's discuss "+topicLabel(d.topic)+".",source:a.decisionSource,event:this.event.id,phase:"inviting",started:this.tick,next:this.speechClock+2,turn:0,messages:[],commitments:[],participants:[],invites:{},seats:{},dispatched:[],quietRounds:0,closeRequested:false};
  this.meeting=m;
  if(!this.joinMeeting(a,m)){this.meeting=null;return false}
  a.lastCall=this.tick;a.lastCallEvent=this.event.id;
  this.record(id,"meeting",BY_ID[id].short+" calls a meeting about "+topicLabel(m.topic)+" in "+ROOM[m.room].name+". "+m.reason,null,false,{meeting:m.id,source:m.source});
  for(const [i,other] of d.invitees.entries()){
   const b=this.residents[other];
   m.invites[other]={status:"pending",reason:"Awaiting response"};
   b.invite={meeting:m.id,from:id,topic:m.topic,room:m.room,reason:m.reason,due:this.tick+2+i*3+Math.floor(this.random()*4),expires:this.tick+58};
   this.record(id,"invite",BY_ID[id].short+" invites "+BY_ID[other].short+" to "+ROOM[m.room].name+".",null,false,{meeting:m.id,to:other,recipients:[other]});
  }
  return true;
 }
 joinMeeting(a,m){
  const r=ROOM[m.room],center={x:r.x+r.w/2,y:r.y+r.h/2};
  const point=nearest(r,a.id,center,Object.values(m.seats)),path=point&&pathfind(a,point,a.id);
  if(!path)return false;
  m.seats[a.id]=point;m.participants.push(a.id);a.meeting=m.id;a.invite=null;
  a.task=path.length?{type:"move",target:m.room,speech:"",path,remaining:1,started:false}:null;
  a.intent="Meet "+BY_ID[m.host].short+" about "+topicLabel(m.topic);a.activity=path.length?"Walking to "+r.name:"Waiting for others";a.pose=path.length?"walk":"idle";
  return true;
 }
 handleInvite(a){
  const inv=a.invite,m=this.meeting;if(!inv)return;
  if(!m||m.id!==inv.meeting){a.invite=null;return}
  if(this.tick<inv.due)return;
  const o=this.view(a.id),h=this.helpers(o),p=BY_ID[a.id];
  // Invitation is a separate, personal choice. A resident may finish their
  // current job before replying, or decline without abandoning that job.
  if(this.brain&&typeof this.brain.invite==="function"&&!inv.cloudTried&&this.tick+16<inv.expires){
   if(this.pending.size||this.meetingPending||Date.now()<this.cloudNextAt){inv.due=this.tick+5;return}
   inv.cloudTried=true;inv.waiting=true;this.pending.add(a.id);this.cloudNextAt=Date.now()+3200;
   const brain=this.brain;
   brain.invite(p,o).then(choice=>{
    if(this.brain===brain&&a.invite===inv&&this.meeting===m){inv.cloudChoice=choice;inv.waiting=false;inv.due=this.tick;}
   }).catch(e=>{
    if(a.invite===inv){inv.waiting=false;inv.due=this.tick;}
    if(this.brain===brain){this.brain=null;this.onBrainStatus("Cloud unavailable — using browser rules: "+e.message)}
   }).finally(()=>this.pending.delete(a.id));
   return;
  }
  if(inv.waiting&&this.tick<inv.expires)return;
  const choice=inv.cloudChoice&&a.energy>18&&a.hunger<90?inv.cloudChoice:p.acceptInvite(o,h,inv);
  if(inv.cloudChoice)inv.cloudTried=false;
  const source=inv.cloudChoice?"cloud":"rules";delete inv.cloudChoice;
  if(choice.response==="defer"&&this.tick<inv.expires){inv.due=this.tick+7;m.invites[a.id]={status:"deferred",reason:choice.reason,source};return}
  const accepted=choice.response==="accept"&&this.joinMeeting(a,m);
  const reason=accepted?choice.reason:choice.response==="defer"?"Didn't become available in time":choice.reason||"Unavailable";
  m.invites[a.id]={status:accepted?"accepted":"declined",reason,source};
  a.invite=null;
  this.record(a.id,"invite",BY_ID[a.id].short+(accepted?" accepts":" declines")+" "+BY_ID[m.host].short+"'s invitation: "+reason,null,false,{to:m.host,meeting:m.id,recipients:[m.host],source});
  if(!accepted&&!a.task)a.next=this.tick+1;
 }
 leaveMeeting(a,m,reason,execute=true){
  if(a.meeting!==m.id)return;
  a.meeting=null;a.task=null;a.pose="idle";a.next=this.tick+1;
  if(m.invites[a.id])m.invites[a.id]={...m.invites[a.id],status:"left",reason};
  const job=execute&&m.commitments.find(c=>c.actor===a.id);
  if(job)this.plan(a.id,job);
  else{a.activity="Leaves the discussion";a.intent="Choose the next activity"}
  this.record(a.id,"meeting",BY_ID[a.id].short+" leaves: "+reason,null,false,{meeting:m.id});
  if(this.meeting===m&&a.id===m.host&&m.phase!=="talking")this.endMeeting(false,"The host withdrew");
 }
 updateMeeting(){
  const m=this.meeting;if(!m)return;
  const active=()=>m.participants.filter(id=>this.residents[id].meeting===m.id);
  if(["inviting","gathering"].includes(m.phase)){
   const waiting=Object.values(m.invites).some(x=>["pending","deferred"].includes(x.status));
   m.phase=waiting?"inviting":"gathering";
   const present=active().filter(id=>{const a=this.residents[id];return !a.task&&roomAt(a.x,a.y)===m.room});
   if(!waiting&&active().length<2){this.endMeeting(false,"Nobody accepted");return}
   if((!waiting&&present.length===active().length&&present.length>=2)||(this.tick-m.started>120&&present.length>=2)){
    for(const id of active().filter(x=>!present.includes(x)))this.leaveMeeting(this.residents[id],m,"Could not arrive in time",false);
    for(const a of Object.values(this.residents))if(a.invite?.meeting===m.id){m.invites[a.id]={status:"declined",reason:"Invitation expired"};a.invite=null}
    m.phase="talking";m.next=this.speechClock+2;
   }else if(this.tick-m.started>145)this.endMeeting(false,"Not enough residents arrived");
   return;
  }
  if(this.meetingPending||this.speechBusy()||this.speechClock<m.next)return;
  for(const id of active()){
   const a=this.residents[id];
   if(a.hunger>89||a.energy<17)this.leaveMeeting(a,m,a.hunger>89?"Needs a meal":"Needs rest");
  }
  const ids=active();
  if(ids.length<2){this.endMeeting(true,"The participants are leaving");return}
  if(m.closeRequested||m.turn>=10||m.quietRounds>=2){this.endMeeting(true,m.closeRequested?"A resident concluded the discussion":"No further contributions");return}
  const last=m.messages.at(-1);
  // Every resident independently assesses whether they have something to add.
  const bids=ids.filter(id=>id!==last?.actor).map(id=>{
   const o=this.view(id),h=this.helpers(o);
   return {id,score:BY_ID[id].speakBid(o,h)};
  }).filter(b=>b.score>0).sort((a,b)=>b.score-a.score);
  const id=!m.messages.length&&ids.includes(m.host)?m.host:bids[0]?.id;
  if(!id){m.quietRounds++;m.next=this.speechClock+8;return}
  m.quietRounds=0;
  const a=this.residents[id],o=this.view(id),h=this.helpers(o),profile=BY_ID[id];
  a.activity="Considering a response";a.pose="think";a.intent="Consider "+(last?BY_ID[last.actor].short+"'s point":topicLabel(m.topic));
  const local=()=>profile.converse(o,h);
  if(!this.brain){this.applyTurn(m,id,local(),"rules");return}
  if(this.pending.size||Date.now()<this.cloudNextAt)return;
  const brain=this.brain,stamp={meeting:m.id,turn:m.turn};
  this.meetingPending=stamp;this.cloudNextAt=Date.now()+3200;
  brain.converse(profile,o).then(d=>{
   if(this.meeting===m&&this.meetingPending===stamp&&this.brain===brain){this.applyTurn(m,id,d,"cloud");this.onBrainStatus("Cloud AI connected")}
  }).catch(e=>{
   if(this.meeting===m&&this.meetingPending===stamp&&this.brain===brain){this.brain=null;this.onBrainStatus("Cloud unavailable — using browser rules: "+e.message);this.applyTurn(m,id,local(),"rules")}
  }).finally(()=>{if(this.meetingPending===stamp)this.meetingPending=null});
 }
 applyTurn(m,id,raw,source){
  if(this.meeting!==m||this.residents[id].meeting!==m.id)return;
  const a=this.residents[id],previous=m.messages.at(-1);
  const r=raw||{},to=m.participants.includes(r.to)&&this.residents[r.to].meeting===m.id&&r.to!==id?r.to:previous?.actor!==id?previous?.actor:null;
  let speech=typeof r.speech==="string"?r.speech.trim().slice(0,220):"";
  const stance=["agree","challenge","joke","offer","observe","listen","close"].includes(r.stance)?r.stance:"observe";
  if(stance==="listen")speech="";
  const proposed=this.normalize(id,r.action||r);
  const useful=["secure","repair","harvest","cook","exercise","read","music","experiment","offer_help","vote","sleep","eat"];
  const action=useful.includes(proposed.type)?{type:proposed.type,target:proposed.target,speech:""}:null;
  const commitment=action&&!m.commitments.some(c=>c.actor===id)&&(!["secure","cook","harvest"].includes(action.type)||!m.commitments.some(c=>c.type===action.type));
  if(commitment)m.commitments.push({actor:id,...action});
  const msg={actor:id,to:to||null,text:speech,stance,tick:this.tick,source};
  m.messages.push(msg);
  if(speech)this.speak(a,speech,stance==="joke"?"joke":"speak",{to:msg.to,meeting:m.id,stance,source});
  a.activity=speech?"Speaking to "+(to?BY_ID[to].short:"the council"):"Listening";
  a.pose=speech?"talk":"idle";
  for(const other of m.participants.filter(x=>x!==id&&this.residents[x].meeting===m.id)){
   const b=this.residents[other];b.socialNeed=clamp(b.socialNeed-9);
   if(!speech)continue;
   const delta=stance==="joke"?3:stance==="challenge"&&other===to?-1:stance==="agree"&&other===to?3:stance==="offer"?2:1;
   b.trust[id]=clamp(b.trust[id]+delta);
   if(other===to)a.trust[other]=clamp(a.trust[other]+(stance==="challenge"?-1:2));
   if(stance==="joke"){b.mood=clamp(b.mood+4);b.reactionUntil=this.tick+5;this.record(other,"reaction",BY_ID[other].short+" laughs at "+BY_ID[id].short+"'s joke.",null,false,{meeting:m.id})}
  }
  a.socialNeed=clamp(a.socialNeed-9);m.turn++;m.next=this.speechClock+3;
  if(stance==="close"&&m.turn>=2)m.closeRequested=true;
  // A safety promise may take priority over talking. Jeeva can secure the hall
  // while the other residents continue the conversation.
  if(commitment&&["secure","repair","cook","harvest"].includes(action.type)&&urgentTopics.has(m.topic)){
   a.meeting=null;this.plan(id,action);m.dispatched=(m.dispatched||[]).concat(id);
   this.record(id,"commitment",BY_ID[id].short+" leaves to "+goalLabel(action.type,action.target).toLowerCase()+".",null,false,{meeting:m.id});
  }
 }
 endMeeting(execute=true,reason="Discussion complete"){
  const m=this.meeting;if(!m)return;
  this.meeting=null;this.meetingPending=null;
  this.nextMeeting=this.tick+12;
  for(const a of Object.values(this.residents)){
   if(a.invite?.meeting===m.id)a.invite=null;
   if(a.meeting===m.id)this.leaveMeeting(a,m,reason,execute);
  }
  const complete={...m,phase:execute?"finished":"interrupted",ended:this.tick,endReason:reason};this.sessions.push(complete);this.sessions=this.sessions.slice(-24);
  this.record(m.host,"meeting",BY_ID[m.host].short+"'s meeting ends: "+reason,null,false,{meeting:m.id});
 }

 setBrain(brain){this.brain=brain;this.pending.clear();this.meetingPending=null;this.cloudNextAt=0;for(const a of Object.values(this.residents)){a.lastCloudEvent=-1;a.lastCloudAt=0;a.cloudWaitStart=null;}}
 decide(a){
  const local=()=>this.plan(a.id,this.ruleDecision(a.id));
  if(!this.brain){local();return}
  if(this.pending.has(a.id))return;
  const important=a.lastCloudEvent!==this.event.id||((a.lastCloudTick??-150)+120<=this.tick&&Date.now()-(a.lastCloudAt??0)>=30000);
  if(!important||a.hunger>80||a.energy<20){local();return}
  const councilNeedsFloor=this.meeting?.phase==="talking"&&!this.speechBusy()&&this.speechClock>=this.meeting.next;
  if(this.pending.size||this.meetingPending||Date.now()<this.cloudNextAt||councilNeedsFloor){
   // Each agent gets its own model decision opportunity instead of immediately
   // being replaced with a routine because another model request is pending.
   a.cloudWaitStart??=Date.now();
   if(Date.now()-a.cloudWaitStart<22000){a.activity="Waiting to consider a decision";a.pose="think";a.next=this.tick+3;return}
   a.cloudWaitStart=null;local();return;
  }
  a.cloudWaitStart=null;a.lastCloudEvent=this.event.id;a.lastCloudTick=this.tick;a.lastCloudAt=Date.now();
  const stamp=this.event.id,brain=this.brain;
  this.pending.add(a.id);this.cloudNextAt=Date.now()+3200;a.activity="Considering the situation";
  brain.decide(BY_ID[a.id],this.view(a.id)).then(d=>{
   if(this.brain===brain&&this.event.id===stamp&&!a.task&&!a.meeting){this.plan(a.id,{...d,source:"cloud"});this.onBrainStatus("Cloud AI connected")}
  }).catch(e=>{
   if(this.brain===brain){this.brain=null;this.onBrainStatus("Cloud unavailable — rules mode: "+e.message);this.record("world","system","Cloud inference unavailable; switched to rules-based decisions.",null,true)}
  }).finally(()=>this.pending.delete(a.id));
 }
 advance({readingStep=1}={}){
  this.tick++;this.speechClock+=readingStep;
  if(this.activeSpeech&&!this.speechBusy())this.activeSpeech=null;
  if(this.world.weather==="storm"&&!this.world.secure&&this.tick%70===0){this.world.damage=Math.min(5,this.world.damage+1);if(this.world.damage>=3)this.world.power=false;this.record("world","incident","Stormwater damages unsecured equipment.",null,true)}
  if(this.election&&this.tick-this.election.started>220)this.resolveElection();
  for(const a of Object.values(this.residents)){
   a.prevX=a.x;a.prevY=a.y;
   a.socialNeed=clamp(a.socialNeed+.17);
   a.hunger=clamp(a.hunger+.25);a.energy=clamp(a.energy-(this.world.weather==="heat"?.14:.06));
   if(a.hunger>85)a.mood=clamp(a.mood-.12);
   if(a.bubble&&a.bubble.until<=this.speechClock)a.bubble=null;
   if(a.invite)this.handleInvite(a);
   // A personality can independently interrupt a routine for an important new event.
   if(!a.invite&&a.lastReactedEvent!==this.event.id){
    a.lastReactedEvent=this.event.id;const o=this.view(a.id);if((a.task||a.meeting)&&BY_ID[a.id].interrupt(o,this.helpers(o))){if(a.meeting&&this.meeting)this.leaveMeeting(a,this.meeting,"Responding to the changed conditions",false);a.task=null;a.pose="idle";a.next=this.tick;}
   }
   if(a.task){
    const t=a.task;
    if(t.path.length){
     const n=t.path.shift();if(!walkable(n.x,n.y,a.id)){a.task=null;a.pose="idle";a.next=this.tick+1;continue}
     a.direction=n.x>a.x?"right":n.x<a.x?"left":n.y>a.y?"down":"up";a.x=n.x;a.y=n.y;a.pose="walk";
    }else{
     if(!t.started){if(["speak","joke","request_help"].includes(t.type)&&t.speech&&!this.meeting&&this.speechBusy())continue;this.startAction(a);}
     t.remaining--;
     if(t.remaining<=0)this.finish(a,t);
    }
   }else if(a.meeting){if(this.activeSpeech?.actor===a.id){a.pose="talk";}else{a.activity=this.meeting?.phase==="talking"?"Listening":"Waiting for the others";a.pose="idle";}}else if(a.next<=this.tick)this.decide(a);
  }
  this.updateMeeting();
 }
 snapshot(){return {version:VERSION,tick:this.tick,clockOffset:this.clockOffset,king:this.king,sequence:this.sequence,event:this.event,world:this.world,log:this.log,residents:this.residents,election:this.election,meeting:this.meeting,sessions:this.sessions,meetingSequence:this.meetingSequence,nextMeeting:this.nextMeeting,speechClock:this.speechClock,activeSpeech:this.activeSpeech,lastSpeech:this.lastSpeech}}
 serialize(){return JSON.stringify(this.snapshot())}
 static restore(raw,opts){
  const s=typeof raw==="string"?JSON.parse(raw):raw;if(s?.version!==VERSION||!BY_ID[s.king]||!Number.isFinite(s.tick)||!s.world||!s.event||!Array.isArray(s.log)||!PEOPLE.every(p=>s.residents?.[p.id]&&walkable(s.residents[p.id].x,s.residents[p.id].y,p.id)))throw Error("Incompatible or invalid save.");
  const w=new World(opts);for(const k of ["tick","king","sequence","event","world","log","residents","election","meeting","sessions","meetingSequence","nextMeeting","speechClock","activeSpeech","lastSpeech"])w[k]=structuredClone(s[k]);w.clockOffset=Number.isFinite(s.clockOffset)?s.clockOffset:0;
  for(const a of Object.values(w.residents)){a.prevX=a.x;a.prevY=a.y;a.cloudWaitStart=null;if(a.invite?.waiting){a.invite.waiting=false;a.invite.cloudTried=false;} if(!Array.isArray(a.memory)||!a.trust)throw Error("Invalid resident state.");}
  return w;
 }
 static load(){try{const raw=localStorage.getItem(SAVE_KEY);return raw?World.restore(raw):new World()}catch{return new World()}}
 save(){try{localStorage.setItem(SAVE_KEY,this.serialize());return true}catch{return false}}
}

// ── 2 · Optional cloud decision adapter (no embedded secrets) ─────────────────
export class CloudBrain{
 constructor(url,token=""){
  const parsed=new URL(url);if(parsed.protocol!=="https:")throw Error("Use an HTTPS endpoint.");
  this.url=parsed.href;this.token=token;
 }
 async converse(profile,observation){return this.request(profile,observation,"conversation")}
 async invite(profile,observation){return this.request(profile,observation,"invitation")}
 async decide(profile,observation){return this.request(profile,observation,"action")}
 async request(profile,observation,purpose){
  const headers={"Content-Type":"application/json"};if(this.token)headers.Authorization="Bearer "+this.token;
  const res=await fetch(this.url,{method:"POST",headers,body:JSON.stringify({purpose,agent:{id:profile.id,name:profile.name,personality:profile.personality},observation,allowedActions:[...ACTIONS]}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  const data=await res.json();if(!ACTIONS.has(data?.type)||typeof data.target!=="string"||typeof data.speech!=="string"||(purpose==="conversation"&&(!["agree","challenge","joke","offer","observe","listen","close"].includes(data.stance)||typeof data.to!=="string")))throw Error("Invalid action JSON");
  if(purpose==="invitation"&&(!["accept","decline","defer"].includes(data.response)||typeof data.reason!=="string"))throw Error("Invalid invitation response");
  if(data.type==="call_meeting"&&(!Array.isArray(data.invitees)||typeof data.topic!=="string"))throw Error("Invalid meeting proposal");
  return data;
 }
}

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
 const hour=((8*60+w.tick+w.clockOffset)%1440+1440)%1440/60,night=hour<6||hour>=19;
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
 const people=PEOPLE.map(p=>({p,a:w.residents[p.id]})).sort((a,b)=>a.a.y-b.a.y);
 const positions=[];
 for(const {p,a} of people){
  let x=(a.prevX+(a.x-a.prevX)*alpha+.5)*TILE,y=(a.prevY+(a.y-a.prevY)*alpha+.7)*TILE;
  // Slight separation prevents residents sharing a tile from hiding each other.
  const overlap=positions.filter(z=>Math.abs(z.x-x)<9&&Math.abs(z.y-y)<9).length;x+=overlap*9;
  if(a.pose==="sleep"){const bed=ROOM[p.home].items.find(f=>f.kind==="bed");if(bed&&roomAt(a.x,a.y)===p.home){x=(bed.x+bed.w/2)*TILE;y=(bed.y+bed.h/2)*TILE+8}}
  positions.push({id:p.id,x,y});
  if(selected===p.id){c.strokeStyle="#f4d585";c.lineWidth=2;c.beginPath();c.ellipse(x,y+1,13,7,0,0,Math.PI*2);c.stroke()}
  const pose=a.reactionUntil>w.tick?"laugh":a.bubble&&a.pose==="idle"?"talk":a.pose;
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
