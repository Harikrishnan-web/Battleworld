// Read-only event replay. No video encoder, downloadable file or new AI requests.
import {lifeValue,selectHighlights} from "./story.js?v=10.7";
import {drawScene,drawCastle,W,H,BY_ID} from "./environment.js?v=10.7";
export function verifyArchive(events,cutoff){
 if(!Number.isSafeInteger(cutoff)||cutoff<1||events.length!==cutoff)throw Error("The saved archive is incomplete. Wait for a successful save and try again.");
 for(let i=0;i<events.length;i++)if(events[i].seq!==i+1||!events[i].frame?.world)throw Error("The archive contains a missing or invalid event.");
 return events;
}
export function verifyHighlights(records,seqs,cutoff){
 if(!records.length||records.length!==seqs.length||records.length>32||!Number.isSafeInteger(cutoff)||records.some((e,i)=>e.seq!==seqs[i]||e.seq>cutoff||(i&&e.seq<=records[i-1].seq)||!e.frame?.world||!e.frame?.residents))throw Error("The selected highlights are incomplete or invalid. Try again after a successful save.");
 return records;
}
// Exclude routine small talk and ordinary gatherings. Important speech is
// recognized by the existing highlight priority, and old indexes remain usable.
export function selectReplayHighlights(index){
 const key=new Set(["founding","ending","death","arrival","collapse","coronation","relationship","courtship","conflict","peace","crisis","tension","god","risk","recovery","chapter","succession","coverage"]);
 return selectHighlights(index.filter(e=>key.has(e.type)||e.type==="speech"&&e.priority>=72||e.type==="work"&&e.priority>=68));
}
export function eventDuration(e){
 if(e.type==="ending")return 7000;
 const spoken=e.dialogue?.text||e.text||"";
 return Math.max(3500,Math.min(9000,Math.max(Number(e.dialogue?.duration)||0,String(spoken).split(/\s+/).length*230)+1300));
}
// Pure timeline state, independent of Firebase, the live world and animation frame scheduling.
export class ReplayTimeline {
 constructor(records){if(!records.length)throw Error("There are no saved key events yet.");this.records=records;this.index=0;this.elapsed=0;this.speed=1;this.playing=false;this.ended=false;}
 get current(){return this.records[this.index]}
 get duration(){return eventDuration(this.current)}
 get progress(){return Math.min(1,this.elapsed/this.duration)}
 play(){if(this.ended)this.seek(0);this.playing=true;}
 pause(){this.playing=false;}
 toggle(){this.playing?this.pause():this.play();}
 setSpeed(speed){if([.75,1,1.5,2].includes(Number(speed)))this.speed=Number(speed);}
 seek(index){this.index=Math.max(0,Math.min(this.records.length-1,Math.round(Number(index)||0)));this.elapsed=0;this.ended=false;}
 step(delta){this.seek(this.index+delta)}
 advance(ms){
  if(!this.playing||!Number.isFinite(ms)||ms<=0)return;
  this.elapsed+=ms*this.speed;
  while(this.elapsed>=this.duration){
   if(this.index===this.records.length-1){this.elapsed=this.duration;this.ended=true;this.playing=false;break;}
   this.elapsed-=this.duration;this.index++;
  }
 }
}
// Reconstruct only the recorded event. Do not make up movements, deaths or speech.
// Suppress unrelated speech bubbles left over from another live turn.
export function replayWorld(event){
 const frame=event.frame,actor=event.type==="speech"?event.actor:null;
 const speech=actor?(event.dialogue?.text||((frame.activeSpeech?.actor===actor)?frame.activeSpeech.text:"")):"";
 const residents=Object.fromEntries(Object.entries(frame.residents).map(([id,a])=>[id,{
  ...a,prevX:a.x,prevY:a.y,bubble:speech&&id===actor&&a.alive&&a.present?{text:speech,until:(frame.speechClock||0)+eventDuration(event)+1}:null,
  pose:speech&&id===actor&&a.alive&&a.present?"talk":a.pose==="talk"?"idle":a.pose
 }]));
 return {...frame,residents,speechClock:frame.speechClock||0,activeSpeech:speech?{actor,text:speech}:null};
}
const $=id=>document.getElementById(id);
const put=(id,value)=>{$(id).textContent=String(value??"")};
const eventName=e=>({founding:"The founding",arrival:"Arrival",coronation:"Crown succession",relationship:"Royal relationship",courtship:"Confession",conflict:"Confrontation",death:"A resident is lost",ending:"Final chapter",risk:"Kingdom at risk",recovery:"Recovery",collapse:"Collapse",speech:"Recorded dialogue",god:"God circumstance",coverage:"Duty reassignment",work:"Kingdom work"}[e.type]||String(e.type||"Event").replace(/_/g," ").replace(/^./,c=>c.toUpperCase()));
const timeLabel=ms=>{const s=Math.max(0,Math.floor((Number(ms)||0)/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+"h ":"")+m+"m "+String(s%60).padStart(2,"0")+"s";};
export class ReplayPlayer{
 constructor(){
  this.canvas=$("replayCanvas");this.ctx=this.canvas.getContext("2d");
  this.base=document.createElement("canvas");this.base.width=W;this.base.height=H;drawCastle(this.base.getContext("2d"));
  this.timeline=null;this.raf=null;this.lastTime=null;this.frameAt=0;this.renderedIndex=-1;this.focus=true;this.events=[];
  $("replayPlay").addEventListener("click",()=>{if(this.timeline){this.timeline.toggle();this.render(true)}});
  $("replayPrevious").addEventListener("click",()=>this.seek((this.timeline?.index||0)-1));
  $("replayNext").addEventListener("click",()=>this.seek((this.timeline?.index||0)+1));
  $("replayRestart").addEventListener("click",()=>{if(this.timeline){this.timeline.seek(0);this.timeline.play();this.render(true)}});
  $("replaySpeed").addEventListener("change",e=>this.timeline?.setSpeed(e.target.value));
  $("replaySeek").addEventListener("input",e=>this.seek(Number(e.target.value)));
  $("replayFocus").addEventListener("click",()=>{this.focus=!this.focus;$("replayFocus").setAttribute("aria-pressed",String(this.focus));put("replayFocus",this.focus?"Focus actor":"Full castle");this.render(true)});
  document.addEventListener("visibilitychange",()=>{this.lastTime=null;});
 }
 reset(){
  if(this.raf!==null)cancelAnimationFrame(this.raf);this.raf=null;this.timeline=null;this.events=[];this.lastTime=null;this.endRendered=false;this.renderedIndex=-1;this.currentFrame=null;
  $("replayBody").hidden=true;$("replayEvents").replaceChildren();$("replayCanvas").getContext("2d").clearRect(0,0,W,H);put("replayEventText","");put("replayActor","");put("replaySubtitle","");
 }
 load(records,title,cutoff,day){
  this.reset();this.timeline=new ReplayTimeline(records);this.events=records;
  this.focus=true;$("replayFocus").setAttribute("aria-pressed","true");put("replayFocus","Focus actor");$("replaySpeed").value="1";
  put("replayTitle",title);put("replaySubtitle",records.length+" key events · Saved through day "+day+", event "+cutoff);
  $("replaySeek").max=String(records.length-1);$("replaySeek").value="0";
  $("replayEvents").replaceChildren(...records.map((e,i)=>{
   const button=document.createElement("button");button.type="button";button.className="replay-event";
   const top=document.createElement("span"),tag=document.createElement("small"),name=document.createElement("strong"),summary=document.createElement("span");
   top.className="replay-event-top";tag.textContent="DAY "+e.day+" · "+timeLabel(e.at);name.textContent=eventName(e);summary.className="replay-event-summary";summary.textContent=e.text;
   top.append(tag,name);button.append(top,summary);button.dataset.index=String(i);button.addEventListener("click",()=>this.seek(i));return button;
  }));
  $("replayBody").hidden=false;$("replayStatus").hidden=true;this.timeline.play();this.render(true);
  const frame=now=>{if(!this.timeline)return;const delta=this.lastTime===null?0:Math.min(100,now-this.lastTime);this.lastTime=now;
   if(!document.hidden)this.timeline.advance(delta);
   if((this.timeline.playing&&now-this.frameAt>=33)||this.renderedIndex!==this.timeline.index||this.timeline.ended&&!this.endRendered){this.frameAt=now;this.render(false);this.endRendered=this.timeline.ended;}
   this.raf=requestAnimationFrame(frame);
  };this.raf=requestAnimationFrame(frame);
 }
 seek(index){if(!this.timeline)return;this.timeline.seek(index);this.lastTime=null;this.render(true);}
 render(force){
  const t=this.timeline;if(!t)return;const e=t.current,changed=this.renderedIndex!==t.index;
  if(changed||force){
   this.renderedIndex=t.index;this.currentFrame=replayWorld(e);
   put("replayNumber","Event "+(t.index+1)+" of "+t.records.length);put("replayEventType",eventName(e));put("replayEventTime","Day "+e.day+" · "+timeLabel(e.at));put("replayEventText",e.dialogue?.text||e.text);
   const actor=BY_ID[e.actor]?.name||"The kingdom",listener=BY_ID[e.dialogue?.to]?.name;put("replayActor",actor+(listener?" → "+listener:""));
   put("replayLife",Math.round(lifeValue(e.frame))+"%");put("replayKing",BY_ID[e.frame.king]?.short||"Vacant");put("replayAlive",Object.values(e.frame.residents).filter(a=>a.present&&a.alive).length);
   $("replayLifeBar").style.width=lifeValue(e.frame)+"%";
   $("replaySeek").value=String(t.index);
   [...$("replayEvents").children].forEach((row,i)=>{row.classList.toggle("active",i===t.index);row.setAttribute("aria-current",i===t.index?"true":"false");if(i===t.index&&changed){const list=$("replayEvents");if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop-list.clientHeight/3;}});
  }
  put("replayPlay",t.ended?"↻ Replay":t.playing?"Ⅱ Pause":"▶ Play");
  $("replayPrevious").disabled=t.index===0;$("replayNext").disabled=t.index===t.records.length-1;
  $("replayProgress").style.width=((t.index+t.progress)/t.records.length*100)+"%";
  const w=this.currentFrame,c=this.ctx,scale=this.focus&&e.actor&&w.residents[e.actor]?.alive&&w.residents[e.actor]?.present?1.65:1;
  c.save();c.clearRect(0,0,W,H);if(scale>1){const a=w.residents[e.actor],x=Math.max(0,Math.min(W-W/scale,(a.x+.5)*W/68-W/(2*scale))),y=Math.max(0,Math.min(H-H/scale,(a.y+.5)*H/44-H/(2*scale)));c.scale(scale,scale);c.translate(-x,-y);}
  drawScene(c,w,{time:t.elapsed/1000,alpha:1,base:this.base,selected:scale>1?e.actor:null});c.restore();
 }
}
