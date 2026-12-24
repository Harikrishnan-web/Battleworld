import {World,CloudBrain,CanvasView,PEOPLE,BY_ID,ROOM,EVENTS,roomName,formatTime,drawSprite,topicLabel} from "./environment.js";
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let world=World.load(),selected="hari",running=true,speed=1,acc=0,last=0,lastUi=0;
const INTERVAL=240,view=new CanvasView($("castle"),selectResident);
const profileNodes={};
let brainMode="Browser society",lastLogFilter="",lastLogSignature="";
const notice=text=>{$("notice").textContent=text};
function selectResident(id){if(!BY_ID[id])return;selected=id;refresh(true)}
function hookWorld(){
 world.onBrainStatus=text=>{brainMode=world.brain?"Cloud AI":"Browser society";$("engine-label").textContent=brainMode;notice(text);refresh(true)};
}
hookWorld();
for(const p of PEOPLE){
 const btn=el("button","resident"),portrait=el("canvas","portrait"),info=el("div","resident-info"),name=el("span","resident-name",p.name),role=el("span","resident-role",p.title),activity=el("span","resident-action"),crown=el("span","resident-crown");
 btn.type="button";portrait.width=38;portrait.height=42;portrait.setAttribute("aria-hidden","true");info.append(name,role,activity);btn.append(portrait,info,crown);btn.onclick=()=>selectResident(p.id);$("residents").append(btn);
 profileNodes[p.id]={btn,portrait,name,activity,crown};
 const option=el("option","",p.name);option.value=p.id;$("ruler-select").append(option);
}
for(const [id,event] of Object.entries(EVENTS)){
 const b=el("button","preset",event.label);b.type="button";b.onclick=()=>introduce("",id);$("presets").append(b)
}
function introduce(text,preset=null){
 try{
  world.introduce(text,preset);notice(world.event.kind==="custom"?"Custom observation delivered. Physical mechanics change only for supported events.":"Event introduced to the castle.");
  if(running)acc=0;refresh(true);save();
 }catch(e){notice(e.message)}
}
$("scenario-form").onsubmit=e=>{e.preventDefault();const t=$("scenario").value;if(t.trim()){introduce(t);$("scenario").value=""}else notice("Enter a situation first.")};
$("run").onclick=()=>{running=!running;acc=0;refresh(false)};
$("step").onclick=()=>{running=false;world.advance();acc=INTERVAL;refresh(true);save()};
$("speed").onchange=e=>{speed=Number(e.target.value)||1;acc=0};
$("zoom-in").onclick=()=>view.changeZoom(1.2);$("zoom-out").onclick=()=>view.changeZoom(.83);$("zoom-reset").onclick=()=>view.reset();
$("castle").onkeydown=e=>{if(e.key==="+"||e.key==="=")view.changeZoom(1.2);if(e.key==="-")view.changeZoom(.83);if(e.key==="0")view.reset()};
$("filter").onchange=()=>renderLog(true);
$("set-hour").onclick=()=>{world.setHour(Number($("hour-select").value));refresh(true);save()};
$("decree").onclick=()=>{world.decree($("ruler-select").value);refresh(true);save();notice("Royal decree enacted.")};
$("cloud-form").onsubmit=e=>{
 e.preventDefault();try{
  const url=$("endpoint").value.trim(),secret=$("access-token").value;
  if(!url)throw Error("Enter a hosted HTTPS inference endpoint.");
  world.setBrain(new CloudBrain(url,secret));$("access-token").value="";brainMode="Cloud · connecting";$("engine-label").textContent=brainMode;notice("Cloud AI configured; first response will verify connectivity. Only a trusted endpoint should receive resident observations.");
 }catch(e){notice(e.message)}
};
$("rules").onclick=()=>{world.setBrain(null);brainMode="Browser society";$("engine-label").textContent=brainMode;notice("Browser rules mode active.")};
$("export").onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(world.snapshot(),null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download="battleworld-save.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};
$("reset").onclick=()=>{if(confirm("Reset the castle, all activities and memories?")){world.setBrain(null);world=new World();hookWorld();selected="hari";running=true;brainMode="Browser society";$("engine-label").textContent=brainMode;acc=0;view.reset();notice("A new castle has begun.");refresh(true);save()}};
function save(){$("save-label").textContent=world.save()?"State saved on this browser":"Storage unavailable · export state to keep it"}
function meter(root,label,val,modifier=""){
 const row=el("div","meter-line");row.append(el("span","",label),el("span","",Math.round(val)+"%"));
 const m=el("div","meter "+modifier),i=el("i");i.style.width=Math.round(val)+"%";m.append(i);root.append(row,m);
}
function renderResidents(){
 for(const p of PEOPLE){
  const a=world.residents[p.id],n=profileNodes[p.id];n.btn.classList.toggle("selected",selected===p.id);n.btn.setAttribute("aria-pressed",String(selected===p.id));
  n.activity.textContent=a.activity+" · "+roomName(a);n.crown.textContent=world.king===p.id?"♛":"";
  const c=n.portrait.getContext("2d");c.clearRect(0,0,38,42);drawSprite(c,p,19,37,{king:world.king===p.id,scale:1.14,time:0});
 }
 const a=world.residents[selected],p=BY_ID[selected],root=$("inspector"),scroll=root.scrollTop;root.replaceChildren();
 root.append(el("h3","",p.name+(world.king===p.id?" · King":"")),el("p","",p.personality));
 root.append(el("div","intent","Goal: "+a.intent));
 meter(root,"Social need",a.socialNeed,"hunger");meter(root,"Energy",a.energy);meter(root,"Hunger",a.hunger,"hunger");meter(root,"Mood",a.mood,"mood");meter(root,"Fitness",a.fitness);meter(root,"Knowledge",a.knowledge);
 root.append(el("div","mem-title","Relationships"));
 for(const q of PEOPLE.filter(q=>q.id!==a.id))root.append(el("div","relation",q.short+" · trust "+Math.round(a.trust[q.id])+"/100"));
 root.append(el("div","mem-title","Recent memories"));
 if(!a.memory.length)root.append(el("p","","No memories recorded."));
 for(const m of a.memory.slice(-5).reverse())root.append(el("div","memory",(m.time||formatTime(m.tick))+" — "+m.text));
 root.scrollTop=scroll;
}
function renderStats(){
 const w=world.world,items=[["Weather",w.weather==="storm"?"Storm":w.weather==="heat"?"Heatwave":"Clear",w.weather!=="clear"],["Power",w.power?"On":"Off",!w.power],["Food",w.food+" meals",w.food<5],["Produce",w.produce+" units",w.produce<3],["Equipment",w.damage?w.damage+" faults":"Operational",!!w.damage],["Windows",w.secure?"Secure":"Unsecured",!w.secure]];
 const root=$("stats");root.replaceChildren();
 for(const [k,v,warn] of items){const n=el("div","stat"+(warn?" warn":""));n.append(el("span","",k),el("strong","",v));root.append(n)}
 $("clock").textContent=world.timeLabel();$("status").textContent=running?"Running":"Paused";$("light").classList.toggle("paused",!running);$("run").textContent=running?"Ⅱ Pause":"▶ Run";
 const label=$("king-label");label.replaceChildren(el("span","","♛"),document.createTextNode(BY_ID[world.king].name));
 $("event-text").textContent=world.event.text;$("event-kind").textContent=EVENTS[world.event.kind]?.label||"Custom";
}
function renderLog(force=false){
 const root=$("log"),f=$("filter").value,signature=world.log.length+":"+world.log.at(-1)?.tick+":"+world.log.at(-1)?.text;
 if(!force&&signature===lastLogSignature&&f===lastLogFilter)return;
 lastLogSignature=signature;lastLogFilter=f;root.replaceChildren();
 const show=world.log.filter(m=>f==="all"||(f==="dialogue"?["speak","joke","reaction"].includes(m.type):["world","event","incident","crown","vote","system"].includes(m.type))).slice(-75).reverse();
 for(const m of show){
  const row=el("div","log-entry"),who=el("span","log-name",BY_ID[m.actor]?.name||(m.actor==="god"?"GOD":"Castle")),content=el("div");
  if(BY_ID[m.actor])who.style.setProperty("--actor",BY_ID[m.actor].color);
  content.append(who,el("span","log-loc",m.type+(m.to?" → "+BY_ID[m.to]?.short:"")+(m.room?" · "+ROOM[m.room]?.name:"")),el("div","log-text"+(["speak","joke","event","crown"].includes(m.type)?"":" action"),m.text));
  row.append(el("span","log-time",(m.time||formatTime(m.tick)).split(" · ")[1]),content);root.append(row);
 }
 if(!show.length)root.append(el("div","log-empty","No matching activity yet."));
}
let meetingSignature="";
function renderMeeting(force){
 const m=world.meeting||world.sessions.at(-1),signature=m?m.id+":"+m.phase+":"+m.messages.length+":"+m.commitments.length:"none";
 if(!force&&meetingSignature===signature)return;
 meetingSignature=signature;
 $("meeting-status").textContent=world.meeting?(m.phase==="gathering"?"Gathering":"In progress"):"Last council";
 $("meeting-topic").textContent=m?"Discussing "+topicLabel(m.topic):"Residents are going about their day.";
 const people=$("meeting-people"),messages=$("meeting-messages"),commits=$("meeting-commitments");
 people.replaceChildren();messages.replaceChildren();commits.replaceChildren();
 if(!m)return;
 for(const id of m.participants){const n=el("span","meeting-person",BY_ID[id].short);n.style.setProperty("--actor",BY_ID[id].color);people.append(n)}
 if(!m.messages.length)messages.append(el("p","secondary","Waiting for residents to arrive and speak."));
 for(const x of m.messages.filter(x=>x.text)){
  const row=el("div","conversation-line"),label=el("div","conversation-speaker",BY_ID[x.actor].short+(x.to?" → "+BY_ID[x.to].short:"")+" · "+(x.source==="cloud"?"LLM":"rules"));
  label.style.setProperty("--actor",BY_ID[x.actor].color);row.append(label,el("div","conversation-text",x.text));messages.append(row);
 }
 messages.scrollTop=messages.scrollHeight;
 if(m.commitments.length){
  commits.append(el("strong","","Agreed actions"));
  for(const c of m.commitments)commits.append(el("span","commit",BY_ID[c.actor].short+" · "+c.type.replace("_"," ")+(c.target&&ROOM[c.target]?" ("+ROOM[c.target].name+")":"")));
 }
}
function refresh(full){renderStats();renderResidents();renderMeeting(full);renderLog(full)}
function frame(now){
 if(!last)last=now;const dt=Math.min(160,now-last);last=now;
 if(running){
  acc+=dt*speed;let updates=0;
  while(acc>=INTERVAL&&updates<8){acc-=INTERVAL;world.advance();updates++;if(world.tick%10===0)save()}
  if(updates&&now-lastUi>140){refresh(false);lastUi=now}
 }
 view.draw(world,now/1000,running?Math.min(1,acc/INTERVAL):1,selected);
 requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){save();last=0}});
window.addEventListener("pagehide",save);
refresh(true);save();$("startup").hidden=true;requestAnimationFrame(frame);
