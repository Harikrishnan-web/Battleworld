import {agents,agentMap} from "../agents/index.js";
import {rooms,roomMap,nextRoom} from "./map.js";
import {interpret,scenarios} from "./events.js";
export const VERSION=1;
export const ACTIONS=["wait","speak","move","secure","repair","inventory","exercise","rest","music","experiment","joke","nominate"];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function newWorld(){
 return {version:VERSION,tick:0,king:"hari",world:{weather:"clear",power:"on",food:10,damage:0,secure:true},event:{id:0,kind:"calm",text:"The residents begin their lives in the castle."},
 agents:Object.fromEntries(agents.map(a=>[a.id,{id:a.id,room:a.start,energy:80,mood:"settled",activity:"Settling in",memory:[],trust:Object.fromEntries(agents.filter(b=>b.id!==a.id).map(b=>[b.id,50])),vote:null}])),
 log:[{tick:0,actor:"god",type:"event",text:"The castle opens. Harikrishnan takes the throne.",room:null,event:0}],eventSeq:0};
}
export function timeLabel(tick){const minutes=8*60+tick*5;return "Day "+(1+Math.floor(minutes/1440))+" · "+String(Math.floor(minutes/60)%24).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0")}
function record(s,actor,type,text,room=null){
 const m={tick:s.tick,actor,type,text,room,event:s.event.id};s.log.push(m);s.log=s.log.slice(-300);
 for(const a of Object.values(s.agents))if(room===null||a.room===room||a.id===actor)a.memory=[...a.memory,m].slice(-60);
 return m;
}
export function introduce(s,text,preset){const e=preset&&scenarios[preset]?{kind:preset,text:scenarios[preset].text,patch:scenarios[preset].patch}:interpret(text);
 s.event={id:++s.eventSeq,kind:e.kind,text:e.text};Object.assign(s.world,e.patch);record(s,"god","event",e.text);return s.event;
}
export function observation(s,id){
 const self=s.agents[id];return {self:structuredClone(self),world:{...s.world},king:s.king,event:{...s.event},nearby:Object.values(s.agents).filter(a=>a.room===self.room&&a.id!==id).map(a=>({id:a.id,name:agentMap[a.id].name,activity:a.activity,mood:a.mood})),rooms:rooms.map(r=>({id:r.id,name:r.name})),time:timeLabel(s.tick),knownResidents:agents.map(a=>({id:a.id,name:a.name}))};
}
export function validateDecision(d){if(!d||!ACTIONS.includes(d.type))return {type:"wait",speech:"",target:""};return {type:d.type,speech:typeof d.speech==="string"?d.speech.slice(0,500):"",target:typeof d.target==="string"?d.target.slice(0,40):""}}
function apply(s,id,raw,random){
 const a=s.agents[id],d=validateDecision(raw),name=agentMap[id].name;let action="",room=a.room;
 const say=()=>{if(d.speech)record(s,id,"speak",d.speech,a.room)};
 switch(d.type){
 case "move": {
  if(!roomMap[d.target]||d.target===a.room)break;
  // Private chambers are accessible only to their respective owners; pass through them only if necessary is disallowed.
  const next=nextRoom(a.room,d.target,id);const dest=roomMap[next];
  if(dest?.type==="private"&&dest.id!==id){action="Waits outside a private chamber";break;}
  a.room=next;action="Moves to "+roomMap[next].name;room=next;break;}
 case "secure":if(a.room==="hall"){s.world.secure=true;action="Secures doors and windows";a.mood="focused";}else action="Looks for a way to secure the castle";break;
 case "repair":if(a.room==="workshop"){s.world.damage=Math.max(0,s.world.damage-1);if(s.world.damage===0)s.world.power="on";action="Repairs castle equipment";a.mood="focused";}else action="Inspects the problem";break;
 case "inventory":if(a.room==="kitchen"){action="Counts "+s.world.food+" remaining food units";a.mood="thoughtful";}else action="Plans to check supplies";break;
 case "exercise":if(a.room==="gym"){action="Trains in the yard";a.energy-=8;a.mood="energized";}else action="Stretches";break;
 case "rest":action="Rests";a.energy+=12;a.mood="relaxed";break;
 case "music":action="Practises music";a.mood="calm";break;
 case "experiment":if(a.room==="workshop"){const fails=random()<.24;if(fails){s.world.damage++;action="An experiment misfires";a.mood="concerned";record(s,id,"incident",name+"'s experiment damaged equipment.",a.room);d.speech=d.speech||"That went wrong. Can somebody help?"}else{action="Builds a useful prototype";a.mood="inspired"}}else action="Sketches a prototype";break;
 case "joke":action="Makes a shark joke";record(s,id,"joke",d.speech||"A little shark humour never hurts.",a.room);for(const b of Object.values(s.agents))if(b.id!==id&&b.room===a.room){b.mood="amused";b.trust[id]=clamp(b.trust[id]+2,0,100);record(s,b.id,"reaction",agentMap[b.id].short+" laughs.",a.room)}d.speech="";break;
 case "nominate":if(agentMap[d.target]){a.vote=d.target;action="Nominates "+agentMap[d.target].name;record(s,id,"vote",action,a.room);const votes=Object.values(s.agents).filter(b=>b.vote===d.target).length;if(votes>=3&&s.king!==d.target){s.king=d.target;record(s,"world","crown",agentMap[s.king].name+" becomes the new ruler. Three residents supported the transfer.");for(const b of Object.values(s.agents))b.vote=null}}break;
 case "speak":action="Talks";break;
 default:action="Observes quietly";break;
 }
 a.activity=action||"Observes quietly";a.energy=clamp(a.energy-(d.type==="rest"?0:1),0,100);
 if(!["speak","wait","joke","nominate"].includes(d.type)&&action)record(s,id,d.type,action,room);
 say();
}
export function setKing(s,id){if(!agentMap[id])throw new Error("Invalid resident");s.king=id;for(const a of Object.values(s.agents))a.vote=null;record(s,"god","crown",agentMap[id].name+" receives the crown by GOD's decree.");}
export async function step(s,brain,random=Math.random){
 const id=agents[s.tick%agents.length].id,view=observation(s,id);
 const decision=await brain.decide(agentMap[id],view,random);
 s.tick++;
 apply(s,id,decision,random);
 if(s.tick%10===0&&s.world.weather==="storm"&&!s.world.secure){s.world.damage++;record(s,"world","incident","The storm damages unsecured equipment.");}
 return id;
}
export function save(s,storage=localStorage){storage.setItem("battleworld.v1",JSON.stringify(s))}
export function load(storage=localStorage){try{const s=JSON.parse(storage.getItem("battleworld.v1"));if(s?.version===VERSION&&agents.every(a=>s.agents?.[a.id]&&roomMap[s.agents[a.id].room])&&s.world&&Array.isArray(s.log)&&agentMap[s.king])return s;}catch{}return newWorld()}
