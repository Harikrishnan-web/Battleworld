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
const ACTIONS=new Set(["move","social","speak","joke","sleep","eat","exercise","read","music","experiment","repair","secure","harvest","cook","vote","wait","request_help","offer_help"]);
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
const VERSION=3, SAVE_KEY="battleworld.v3";
export const formatTime=t=>{const n=8*60+t;return "Day "+(1+Math.floor(n/1440))+" · "+String(Math.floor(n/60)%24).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
export const roomName=(a)=>ROOM[roomAt(a.x,a.y)]?.name||"Passage";

export const topicLabel=t=>({morning:"today's plans",storm:"the approaching storm",outage:"the power outage",shortage:"the food shortage",damage:"the damaged equipment",heat:"the heatwave",festival:"the festival",election:"royal succession",calm:"the return of clear skies",custom:"GOD's new situation",everyday:"castle life"}[t]||t);
const goalLabel=(t,target)=>({secure:"Secure the windows",repair:"Restore the equipment",cook:"Prepare meals",harvest:"Gather produce",experiment:"Try a prototype",music:"Play music",read:"Study in the library",exercise:"Train",sleep:"Rest",eat:"Eat a meal",vote:"Choose a ruler",offer_help:"Help a resident",social:"Spend time with friends",joke:"Make friends laugh",speak:"Share an idea",request_help:"Ask for assistance",move:"Visit "+(ROOM[target]?.name||"the castle"),wait:"Observe surroundings"}[t]||t);
const aSocial=o=>o.self.socialNeed>68&&o.self.energy>35&&o.self.hunger<72;
export class World{
 constructor({random=Math.random}={}){
  this.random=random;this.tick=0;this.clockOffset=0;this.king="hari";this.sequence=0;this.event={id:0,kind:"calm",text:"A new day begins at the castle."};
  this.world={weather:"clear",power:true,food:24,produce:10,damage:0,secure:true,help:null};
  this.log=[];this.residents={};this.election=null;this.brain=null;this.onBrainStatus=()=>{};this.pending=new Set();this.meeting=null;this.sessions=[];this.meetingSequence=0;this.nextMeeting=0;this.meetingPending=null;this.lastMeetingEvent=-1;this.encounters=[];this.pairCooldown={};
  PEOPLE.forEach((p,i)=>{
   const point={x:30+i*2,y:20};
   const [energy,hunger,mood,fitness,knowledge]=initialStats[p.id];
   this.residents[p.id]={id:p.id,...point,prevX:point.x,prevY:point.y,direction:"down",energy,hunger,mood,fitness,knowledge,activity:"Beginning the day",intent:"Meet the other residents",socialNeed:35+i*5,meeting:null,pose:"idle",reputation:50,trust:Object.fromEntries(PEOPLE.filter(q=>q.id!==p.id).map(q=>[q.id,50])),memory:[],handled:[],next:i*2,task:null,bubble:null,vote:null};
  });
  this.record("god","event","The gates open. Harikrishnan receives the crown.",null,true);
  this.startMeeting("morning",true);
 }
 record(actor,type,text,place=null,all=false,meta={}){
  const owner=this.residents[actor],loc=owner?{x:owner.x,y:owner.y}:place;
  const entry={tick:this.tick,time:this.timeLabel(),actor,type,text:String(text).slice(0,220),room:loc?roomAt(loc.x,loc.y):null,event:this.event.id,...meta};
  this.log.push(entry);if(this.log.length>280)this.log.shift();
  for(const a of Object.values(this.residents))if(all||a.id===actor||(loc&&participant(a,loc))){
   a.memory.push({...entry});if(a.memory.length>45)a.memory.shift();
  }
  return entry;
 }
 introduce(text,preset=null){
  text=String(text).trim().slice(0,400);if(!preset&&!text)throw Error("Enter a situation.");
  const kind=preset&&EVENTS[preset]?preset:classify(text),e=EVENTS[kind];
  if(!text)text=e.text;
  this.endMeeting(false);this.encounters=[];this.event={id:++this.sequence,kind,text};
  if(e){const patch={...e.patch};if(patch.damage!==undefined)patch.damage=Math.max(this.world.damage,patch.damage);if(patch.food!==undefined)patch.food=Math.min(this.world.food,patch.food);if(patch.produce!==undefined)patch.produce=Math.min(this.world.produce,patch.produce);Object.assign(this.world,patch);}
  if(kind==="election"){
   this.election={id:this.sequence,votes:{},started:this.tick};for(const a of Object.values(this.residents))a.vote=null;
  }else this.election=null;
  this.record("god","event",text,null,true);
  // Interrupt routine activity so an environmental change is actually perceived.
  for(const [i,a] of Object.values(this.residents).entries()){
   a.task=null;a.pose="idle";a.next=this.tick+1+i*2;
   a.activity="Observes new circumstances";
  }
  this.startMeeting(kind,true);
  return kind;
 }
 timeLabel(){return formatTime(this.tick+this.clockOffset)}
 setHour(hour){if(!Number.isFinite(hour)||hour<0||hour>=24)return false;const now=8*60+this.tick+this.clockOffset,day=Math.floor(now/1440);this.clockOffset=day*1440+hour*60-8*60-this.tick;this.record("god","event","GOD changes the time to "+String(hour).padStart(2,"0")+":00.",null,true);return true}
 decree(id){if(!BY_ID[id])return false;this.king=id;this.election=null;for(const a of Object.values(this.residents))a.vote=null;this.record("god","crown",BY_ID[id].name+" receives the crown by decree.",null,true);return true}
 view(id){
  const a=this.residents[id];
  return {self:{id,room:roomAt(a.x,a.y),energy:a.energy,hunger:a.hunger,mood:a.mood,socialNeed:a.socialNeed,fitness:a.fitness,knowledge:a.knowledge,trust:{...a.trust},memory:a.memory.slice(-10),handled:[...a.handled],vote:a.vote},
   tick:this.tick,world:{...this.world},king:this.king,event:{...this.event},election:this.election?{id:this.election.id,votes:{...this.election.votes}}:null,
   nearby:Object.values(this.residents).filter(b=>b.id!==id&&participant(a,b)).map(b=>({id:b.id,name:BY_ID[b.id].name,activity:b.activity,mood:b.mood})),
   residents:PEOPLE.map(p=>({id:p.id,name:p.name,reputation:this.residents[p.id].reputation})),rooms:ROOMS.filter(r=>!r.owner||r.owner===id).map(r=>({id:r.id,name:r.name})),time:this.timeLabel(),conversation:this.meeting&&a.meeting===this.meeting.id?this.meetingView():null};
 }
 helpers(o){
  return {chance:n=>this.random()<n,pick:xs=>{
   const said=o.self.memory.filter(m=>m.actor===o.self.id&&["speak","joke"].includes(m.type)).map(m=>m.text);
   const fresh=xs.filter(x=>!said.slice(-6).includes(x)), pool=fresh.length?fresh:xs.filter(x=>x!==said.at(-1));const values=pool.length?pool:xs;
   return values[Math.floor(this.random()*values.length)];
  },recent:(type,ticks)=>o.self.memory.some(m=>m.type===type&&m.actor===o.self.id&&this.tick-m.tick<ticks),fresh:kind=>o.event.kind===kind&&!o.self.handled.includes(o.event.id),
   go:(type,target,speech="")=>({type,target,speech}),talk:speech=>({type:"speak",speech,target:""}),
   election:v=>v.election&&!Object.hasOwn(v.election.votes,v.self.id),
   vote:(v,bias={})=>{
    const candidates=v.residents.map(p=>({id:p.id,score:(v.self.trust[p.id]??48)*.55+p.reputation*.4+(bias[p.id]||0)-(p.id===v.king?3:0)+this.random()*9}));
    candidates.sort((a,b)=>b.score-a.score);return {type:"vote",target:candidates[0].id,speech:""};
   }};
 }
 ruleDecision(id){
  const o=this.view(id),h=this.helpers(o),p=BY_ID[id];
  // Relationships and the immediate conversation can influence a response.
  if(o.event.kind==="festival"&&h.fresh("festival")&&o.self.energy>35&&o.self.hunger<75)return h.go(p.id==="sugu"?"joke":"social","hall",p.id==="sugu"?"A castle festival? Finally, a school of party fish!":p.id==="jeeva"?"":"I'll join the others.");
  const recent=o.self.memory.at(-1);
  if(o.world.help&&o.world.help.from!==id&&o.self.energy>35&&o.self.hunger<75&&!o.election&&o.world.damage===0&&h.chance(.5))return h.go("offer_help",o.world.help.room,"I can help with that.");
  if(!o.election&&o.world.damage===0&&o.world.power&&o.world.weather==="clear"&&recent?.type==="speak"&&recent.actor!==id&&this.tick-recent.tick<6&&o.nearby.some(x=>x.id===recent.actor)&&h.chance(p.id==="jeeva"?.12:.3)){
   const reply=p.id==="giri"?"Let's look at the practical side of that.":p.id==="akshay"?"There's probably a simpler option.":p.id==="sugu"?"That sounds positively fin-tastic.":p.id==="jeeva"?"I hear you.":"Let's work through that idea together.";
   return h.talk(reply);
  }
  if(aSocial(o)&&!this.meeting&&this.tick>=this.nextMeeting){
   if(this.startMeeting(this.meetingTopic(),false,id))return null;
  }
  return p.decide(o,h);
 }
 normalize(id,d){
  if(!d||!ACTIONS.has(d.type))return {type:"wait",target:"",speech:""};
  let type=d.type,target=typeof d.target==="string"?d.target.slice(0,40):"",speech=typeof d.speech==="string"?d.speech.trim().slice(0,180):"";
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
 speak(a,text,type="speak",meta={}){
  if(!text)return;
  a.bubble={text,until:this.tick+13};this.record(a.id,type,text,null,false,meta);
 }
 startAction(a){
  const t=a.task;t.started=true;
  const descriptions={move:"Arrives",social:"Socializing",speak:"Talking",joke:"Telling a joke",sleep:"Sleeping",eat:"Eating",exercise:"Training",read:"Reading",music:"Playing music",experiment:"Experimenting",repair:"Repairing equipment",secure:"Securing windows",harvest:"Harvesting",cook:"Cooking",vote:"Voting",wait:"Observing",request_help:"Asking for help",offer_help:"Helping"};
  a.activity=descriptions[t.type]||"Observing";
  a.pose={move:"idle",social:"sit",speak:"talk",joke:"talk",sleep:"sleep",eat:"eat",exercise:"exercise",read:"read",music:"music",experiment:"work",repair:"work",secure:"work",harvest:"work",cook:"work",vote:"think",wait:"idle",request_help:"talk",offer_help:"work"}[t.type]||"idle";
  if(t.speech)this.speak(a,t.speech,t.type==="joke"?"joke":"speak");
  if(t.type==="joke")for(const b of Object.values(this.residents))if(b.id!==a.id&&participant(a,b)){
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


 updateEncounters(){
  // Residents notice and respond to a nearby peer while pursuing everyday goals.
  for(const e of this.encounters){
   if(e.replied||this.tick<e.next)continue;
   const a=this.residents[e.to],b=this.residents[e.from];
   e.replied=true;
   if(a.meeting||b.meeting||!participant(a,b)||a.pose==="sleep"||a.pose==="walk")continue;
   const replies={
    hari:["Good point. I'll keep that in mind.","That's worth testing, but let's start small."],
    jeeva:["I hear you.","Good. Keep going."],
    akshay:["That's the efficient way to do it.","Fine, but let's not overcomplicate it."],
    sugu:["Now that's thinking with your fins.","Smart move. A shark would approve."],
    giri:["One step at a time. That works.","I agree. We can make that work."]
   };
   const line=BY_ID[b.id].short+", "+replies[a.id][Math.floor(this.random()*2)];
   this.speak(a,line,"speak",{to:b.id,encounter:e.id,stance:"agree",source:"rules"});
   a.trust[b.id]=clamp(a.trust[b.id]+2);b.trust[a.id]=clamp(b.trust[a.id]+2);
   a.socialNeed=clamp(a.socialNeed-10);b.socialNeed=clamp(b.socialNeed-10);
  }
  this.encounters=this.encounters.filter(e=>!e.replied&&this.tick-e.next<30);
  if(this.tick%12!==0||this.encounters.length)return;
  const people=Object.values(this.residents).filter(a=>!a.meeting&&a.pose!=="sleep"&&a.pose!=="walk"&&!a.bubble);
  for(const a of people)for(const b of people){
   if(a.id===b.id||!participant(a,b)||a.socialNeed<20)continue;
   const pair=[a.id,b.id].sort().join(":");
   if((this.pairCooldown[pair]??-90)+90>this.tick)continue;
   const observation=({repair:"The repairs are taking time. Let's keep the work manageable.",exercise:"Consistency beats rushing.",cook:"Food is important. Let's save enough for later.",experiment:"One small test before a big change.",music:"A quiet moment helps."})[b.task?.type]||"How is your day going?";
   const open=a.id==="sugu"?"A shark always checks on its school. How are you?":a.id==="jeeva"?"Doing okay?":a.id==="akshay"?"Found a shortcut yet?":a.id==="giri"?"How are things on your side?":observation;
   const id="encounter-"+this.tick+"-"+a.id;
   this.speak(a,BY_ID[b.id].short+", "+open,"speak",{to:b.id,encounter:id,stance:"observe",source:"rules"});
   this.pairCooldown[pair]=this.tick;this.encounters.push({id,from:a.id,to:b.id,next:this.tick+7,replied:false});return;
  }
 }

 meetingTopic(){
  const w=this.world;
  if(w.weather==="storm"&&!w.secure)return "storm";
  if(!w.power)return "outage";
  if(w.damage>0)return "damage";
  if(w.food<6)return "shortage";
  if(this.election)return "election";
  if(w.weather==="heat")return "heat";
  return "everyday";
 }
 meetingView(){
  const m=this.meeting;
  if(!m)return null;
  return {topic:m.topic,eventText:m.eventText,participants:m.participants.map(id=>({id,name:BY_ID[id].name})),messages:m.messages.slice(-8),commitments:m.commitments.slice(),turn:m.turn};
 }
 startMeeting(topic,urgent=false,host=null){
  if(this.meeting)return false;
  const residents=Object.values(this.residents);
  const eligible=residents.filter(a=>urgent||(a.energy>27&&a.hunger<82&&(!a.task||["move","social","speak","joke","wait","read"].includes(a.task.type))));
  if(eligible.length<2)return false;
  if(!urgent){
   eligible.sort((a,b)=>(b.socialNeed+(b.id===host?100:0))-(a.socialNeed+(a.id===host?100:0)));
   // Conversations can be private groups rather than every resident moving in lockstep.
   eligible.splice(topic==="everyday"?3:5);
  }
  const ids=eligible.map(a=>a.id);
  if(ids.includes(host)){ids.splice(ids.indexOf(host),1);ids.unshift(host)}
  else if(ids.includes(this.king)){ids.splice(ids.indexOf(this.king),1);ids.unshift(this.king)}
  const m={id:++this.meetingSequence,topic,eventText:this.event.text,participants:ids,phase:"gathering",started:this.tick,next:this.tick+2,turn:0,messages:[],commitments:[],maxTurns:ids.length+2};
  this.meeting=m;this.lastMeetingEvent=this.event.id;
  ids.forEach((id,i)=>{
   const a=this.residents[id],point={x:30+i*2,y:20},path=pathfind(a,point,id);
   if(path===null){m.participants=m.participants.filter(x=>x!==id);return}
   a.meeting=m.id;a.task=path.length?{type:"move",target:"hall",speech:"",path,remaining:1,started:false}:null;
   a.intent="Discuss "+topicLabel(topic);a.activity=path.length?"Heading to the council":"Waiting for the others";a.pose=path.length?"walk":"idle";
  });
  this.record("world","meeting","Residents gather to discuss "+topicLabel(topic)+".",{x:34,y:20});
  if(m.participants.length<2){this.endMeeting(false);return false}
  return true;
 }
 updateMeeting(){
  const m=this.meeting;if(!m)return;
  if(m.phase==="gathering"){
   const present=m.participants.filter(id=>{const a=this.residents[id];return !a.task&&roomAt(a.x,a.y)==="hall"});
   if(present.length===m.participants.length||(this.tick-m.started>85&&present.length>=2)){
    for(const id of m.participants.filter(x=>!present.includes(x))){const a=this.residents[id];a.meeting=null;a.next=this.tick+1}
    m.participants=present;m.maxTurns=present.length+2;m.phase="talking";m.next=this.tick+2;
   }else if(this.tick-m.started>100)this.endMeeting(false);
   return;
  }
  if(this.meetingPending||this.tick<m.next)return;
  const exhausted=m.participants.filter(id=>this.residents[id].energy<12||this.residents[id].hunger>97);
  if(exhausted.length){this.endMeeting();return;}
  if(m.turn>=m.maxTurns){this.endMeeting();return}
  // All members speak once before any member takes a second turn.
  const last=m.messages.at(-1),unused=m.participants.filter(id=>!m.messages.some(entry=>entry.actor===id));
  let id=unused.includes(last?.to)?last.to:unused[0];
  if(!id)id=m.participants.filter(id=>id!==last?.actor&&id!=="jeeva"&&!m.dispatched?.includes(id)).sort((a,b)=>m.messages.filter(x=>x.actor===a).length-m.messages.filter(x=>x.actor===b).length)[0]||m.participants[0];
  const a=this.residents[id],o=this.view(id),h=this.helpers(o),profile=BY_ID[id];
  a.activity="Considering a response";a.pose="think";a.intent="Respond to "+(last?BY_ID[last.actor].short:topicLabel(m.topic));
  const local=()=>profile.converse(o,h);
  if(!this.brain){this.applyTurn(m,id,local(),"rules");return}
  const brain=this.brain,stamp={meeting:m.id,turn:m.turn};
  this.meetingPending=stamp;
  brain.converse(profile,o).then(d=>{
   if(this.meeting===m&&this.meetingPending===stamp&&this.brain===brain){this.applyTurn(m,id,d,"cloud");this.onBrainStatus("Cloud AI connected")}
  }).catch(e=>{
   if(this.meeting===m&&this.meetingPending===stamp&&this.brain===brain){this.brain=null;this.onBrainStatus("Cloud unavailable — using browser rules: "+e.message);this.applyTurn(m,id,local(),"rules")}
  }).finally(()=>{if(this.meetingPending===stamp)this.meetingPending=null});
 }
 applyTurn(m,id,raw,source){
  if(this.meeting!==m)return;
  const a=this.residents[id],previous=m.messages.at(-1);
  const r=raw||{},to=m.participants.includes(r.to)&&r.to!==id?r.to:previous?.actor!==id?previous?.actor:null;
  const speech=typeof r.speech==="string"?r.speech.trim().slice(0,220):"";
  const stance=["agree","challenge","joke","offer","observe","listen"].includes(r.stance)?r.stance:"observe";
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
  for(const other of m.participants.filter(x=>x!==id&&!m.dispatched?.includes(x))){
   const b=this.residents[other];b.socialNeed=clamp(b.socialNeed-9);
   if(!speech)continue;
   const delta=stance==="joke"?3:stance==="challenge"&&other===to?-1:stance==="agree"&&other===to?3:stance==="offer"?2:1;
   b.trust[id]=clamp(b.trust[id]+delta);
   if(other===to)a.trust[other]=clamp(a.trust[other]+(stance==="challenge"?-1:2));
   if(stance==="joke"){b.mood=clamp(b.mood+4);b.reactionUntil=this.tick+5;this.record(other,"reaction",BY_ID[other].short+" laughs at "+BY_ID[id].short+"'s joke.",null,false,{meeting:m.id})}
  }
  a.socialNeed=clamp(a.socialNeed-15);m.turn++;m.next=this.tick+10;
  // A safety promise may take priority over talking. Jeeva can secure the hall
  // while the other residents continue the conversation.
  if(commitment&&action.type==="secure"&&!this.world.secure){
   a.meeting=null;this.plan(id,action);m.dispatched=(m.dispatched||[]).concat(id);
   this.record(id,"commitment",BY_ID[id].short+" leaves to secure the windows.",null,false,{meeting:m.id});
  }
 }
 endMeeting(execute=true){
  const m=this.meeting;if(!m)return;
  this.meeting=null;this.meetingPending=null;
  const complete={...m,phase:execute?"finished":"interrupted",ended:this.tick};this.sessions.push(complete);this.sessions=this.sessions.slice(-24);
  this.nextMeeting=this.tick+(execute?95:35);
  for(const id of m.participants){
   const a=this.residents[id];if(a.meeting!==m.id)continue;
   a.meeting=null;a.task=null;a.pose="idle";a.next=this.tick+1;
   const task=execute&&m.commitments.find(c=>c.actor===id);
   if(task){this.plan(id,task);this.record(id,"commitment",BY_ID[id].short+" follows through: "+goalLabel(task.type,task.target)+".",null,false,{meeting:m.id})}
   else{a.activity="Leaving the discussion";a.intent="Choose the next activity";}
  }
  this.record("world","meeting",execute?"Council ends; residents return to their own lives.":"The discussion is interrupted.",{x:34,y:20});
 }

 setBrain(brain){this.brain=brain;this.pending.clear();this.meetingPending=null}
 decide(a){
  if(!this.brain){this.plan(a.id,this.ruleDecision(a.id));return}
  if(this.pending.has(a.id))return;
  const important=a.lastCloudEvent!==this.event.id||!!this.election||((a.lastCloudTick??-100)+60<=this.tick&&this.random()<.5);
  if(!important||a.hunger>80||a.energy<20){this.plan(a.id,this.ruleDecision(a.id));return}
  if(this.pending.size>=1||this.meeting){this.plan(a.id,this.ruleDecision(a.id));return}
  a.lastCloudEvent=this.event.id;a.lastCloudTick=this.tick;
  const stamp=this.event.id,brain=this.brain;
  this.pending.add(a.id);a.activity="Considering the situation";
  brain.decide(BY_ID[a.id],this.view(a.id)).then(d=>{
   if(this.brain===brain&&this.event.id===stamp&&!a.task&&!a.meeting){this.plan(a.id,d);this.onBrainStatus("Cloud AI connected")}
  }).catch(e=>{
   if(this.brain===brain){this.brain=null;this.onBrainStatus("Cloud unavailable — rules mode: "+e.message);this.record("world","system","Cloud inference unavailable; switched to rules-based decisions.",null,true)}
  }).finally(()=>this.pending.delete(a.id));
 }
 advance(){
  this.tick++;
  if(this.world.weather==="storm"&&!this.world.secure&&this.tick%70===0){this.world.damage=Math.min(5,this.world.damage+1);if(this.world.damage>=3)this.world.power=false;this.record("world","incident","Stormwater damages unsecured equipment.",null,true)}
  if(this.election&&this.tick-this.election.started>220)this.resolveElection();
  for(const a of Object.values(this.residents)){
   a.prevX=a.x;a.prevY=a.y;
   a.socialNeed=clamp(a.socialNeed+.17);
   a.hunger=clamp(a.hunger+.25);a.energy=clamp(a.energy-(this.world.weather==="heat"?.14:.06));
   if(a.hunger>85)a.mood=clamp(a.mood-.12);
   if(a.bubble&&a.bubble.until<this.tick)a.bubble=null;
   if(a.task){
    const t=a.task;
    if(t.path.length){
     const n=t.path.shift();if(!walkable(n.x,n.y,a.id)){a.task=null;a.pose="idle";a.next=this.tick+1;continue}
     a.direction=n.x>a.x?"right":n.x<a.x?"left":n.y>a.y?"down":"up";a.x=n.x;a.y=n.y;a.pose="walk";
    }else{
     if(!t.started)this.startAction(a);
     t.remaining--;
     if(t.remaining<=0)this.finish(a,t);
    }
   }else if(a.meeting){a.activity="Listening in the great hall";a.pose="idle";}else if(a.next<=this.tick)this.decide(a);
  }
  this.updateMeeting();this.updateEncounters();
  if(!this.meeting&&this.tick>=this.nextMeeting&&this.tick%15===0)this.startMeeting(this.meetingTopic());
 }
 snapshot(){return {version:VERSION,tick:this.tick,clockOffset:this.clockOffset,king:this.king,sequence:this.sequence,event:this.event,world:this.world,log:this.log,residents:this.residents,election:this.election,meeting:this.meeting,sessions:this.sessions,meetingSequence:this.meetingSequence,nextMeeting:this.nextMeeting,lastMeetingEvent:this.lastMeetingEvent,encounters:this.encounters,pairCooldown:this.pairCooldown}}
 serialize(){return JSON.stringify(this.snapshot())}
 static restore(raw,opts){
  const s=typeof raw==="string"?JSON.parse(raw):raw;if(s?.version!==VERSION||!BY_ID[s.king]||!Number.isFinite(s.tick)||!s.world||!s.event||!Array.isArray(s.log)||!PEOPLE.every(p=>s.residents?.[p.id]&&walkable(s.residents[p.id].x,s.residents[p.id].y,p.id)))throw Error("Incompatible or invalid save.");
  const w=new World(opts);for(const k of ["tick","king","sequence","event","world","log","residents","election","meeting","sessions","meetingSequence","nextMeeting","lastMeetingEvent","encounters","pairCooldown"])w[k]=structuredClone(s[k]);w.clockOffset=Number.isFinite(s.clockOffset)?s.clockOffset:0;
  for(const a of Object.values(w.residents)){a.prevX=a.x;a.prevY=a.y; if(!Array.isArray(a.memory)||!a.trust)throw Error("Invalid resident state.");}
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
 async decide(profile,observation){return this.request(profile,observation,"action")}
 async request(profile,observation,purpose){
  const headers={"Content-Type":"application/json"};if(this.token)headers.Authorization="Bearer "+this.token;
  const res=await fetch(this.url,{method:"POST",headers,body:JSON.stringify({purpose,agent:{id:profile.id,name:profile.name,personality:profile.personality},observation,allowedActions:[...ACTIONS]}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  const data=await res.json();if(!ACTIONS.has(data?.type)||typeof data.target!=="string"||typeof data.speech!=="string"||(purpose==="conversation"&&(!["agree","challenge","joke","offer","observe","listen"].includes(data.stance)||typeof data.to!=="string")))throw Error("Invalid action JSON");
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
 for(const w of words){const next=(lineText+" "+w).trim();if(c.measureText(next).width>158&&lineText){lines.push(lineText);lineText=w}else lineText=next}
 if(lineText)lines.push(lineText);
 const max=lines.slice(0,3);if(lines.length>3)max[2]=max[2].slice(0,-3)+"…";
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
  drawSprite(c,p,x,y,{pose,direction:a.direction,time,king:w.king===p.id,speaking:Boolean(a.bubble&&a.bubble.until>=w.tick)});
  if(labels){c.font="bold 10px system-ui,sans-serif";const bw=c.measureText(p.short).width+8;px(c,"#14241fdd",x-bw/2,y+7,bw,12);c.textAlign="center";c.textBaseline="middle";c.fillStyle=p.color;c.fillText(p.short,x,y+13);c.textAlign="left"}
 }
 const bubbles=[];for(const z of positions){const a=w.residents[z.id];if(a.bubble&&a.bubble.until>=w.tick)drawBubble(c,a,z.x,z.y,bubbles)}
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
