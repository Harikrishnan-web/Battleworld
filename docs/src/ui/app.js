import {agents,agentMap} from "../agents/index.js";
import {rooms,roomMap} from "../world/map.js";
import {newWorld,load,save,step,introduce,setKing,timeLabel} from "../world/engine.js";
import {scenarios} from "../world/events.js";
import {rulesBrain,modelBrain} from "../brain/index.js";
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
let state=load(),selected=null,running=false,busy=false,timer=null,engine=rulesBrain;
const accent=(e,color)=>e.style.setProperty("--accent",color);
function select(id){selected=id;render();}
function residents(){
 const root=$("residents");root.replaceChildren();
 for(const p of agents){const a=state.agents[p.id],b=el("button","resident"+(p.id===selected?" selected":""));b.type="button";b.addEventListener("click",()=>select(p.id));
 const avatar=el("span","avatar",p.initials);accent(avatar,p.color);b.append(avatar);const info=el("div");const name=el("span","fullname",p.name+(state.king===p.id?" ♛":""));info.append(name,el("span","activity",a.activity+" · "+roomMap[a.room].name));b.append(info);root.append(b)}
 const detail=$("detail");detail.replaceChildren();
 if(!selected){detail.append(el("h3",null,"Resident journal"),el("p",null,"Select a resident to inspect their activity and private memory."));return}
 const p=agentMap[selected],a=state.agents[selected];detail.append(el("h3",null,p.name),el("div","trait",p.role),el("p",null,p.personality),el("p",null,"Mood: "+a.mood+" · Energy: "+a.energy+"%"));
 const bar=el("div","bar"),fill=el("i");fill.style.width=a.energy+"%";bar.append(fill);detail.append(bar,el("h3",null,"Relationships"));
 detail.append(el("p",null,Object.entries(a.trust).map(([id,v])=>agentMap[id].short+" "+v+"/100").join(" · ")),el("h3",null,"Recent memories"));
 for(const m of a.memory.slice(-8).reverse())detail.append(el("div","memory",timeLabel(m.tick)+" · "+m.text));
 if(!a.memory.length)detail.append(el("p",null,"No memories yet."));
}
function castle(){
 const root=$("map");root.replaceChildren();
 for(const room of rooms){const node=el("div","room "+(room.type||""));node.style.gridColumn=room.x+" / span "+room.w;node.style.gridRow=room.y+" / span "+room.h;
 node.append(el("div","room-name",room.name),el("div","feature",room.feature));const tokens=el("div","tokens");
 for(const p of agents.filter(p=>state.agents[p.id].room===room.id)){
 const token=el("button","token"+(state.king===p.id?" king":"")+(selected===p.id?" selected":""),p.initials);token.type="button";accent(token,p.color);token.title=p.name;token.setAttribute("aria-label","Inspect "+p.name);token.addEventListener("click",()=>select(p.id));tokens.append(token)}
 node.append(tokens);root.append(node)}
 $("map-shell").classList.toggle("storm",state.world.weather==="storm");
 $("map-shell").classList.toggle("dark",state.world.power==="off");
 $("ruler").textContent="♛ Ruler: "+agentMap[state.king].name;
 const stats=$("world-stats");stats.replaceChildren();
 for(const [label,value] of [["Weather",state.world.weather],["Power",state.world.power],["Food",state.world.food+" units"],["Equipment",state.world.damage?state.world.damage+" faults":"Operational"],["Windows",state.world.secure?"Secure":"Unsecured"]]){
 const stat=el("div","stat");stat.append(el("span",null,label),el("strong",null,value));stats.append(stat)}
 $("event").textContent=state.event.text;
}
function chronicle(){
 const log=$("log"),filter=$("filter").value;log.replaceChildren();
 const records=state.log.filter(m=>filter==="all"||(filter==="speak"?["speak","joke","reaction"].includes(m.type):["event","incident","crown","vote"].includes(m.type))).slice(-80).reverse();
 for(const m of records){const row=el("div","log-entry"),main=el("div","log-main"),name=el("span","log-name",agentMap[m.actor]?.name||(m.actor==="god"?"GOD":"Castle"));accent(name,agentMap[m.actor]?.color||"#d1b475");main.append(name,el("span","log-type",m.type+(m.room?" · "+roomMap[m.room]?.name:"")),el("div","log-body"+(["speak","joke","event"].includes(m.type)?"":" action"),m.text));row.append(el("span","log-time",timeLabel(m.tick).split(" · ")[1]),main);log.append(row)}
 if(!records.length)log.append(el("p","muted","No matching entries yet."));
}
function render(){residents();castle();chronicle();$("time").textContent=timeLabel(state.tick);$("status").textContent=busy?"Thinking…":running?"Running":"Paused";$("status-light").classList.toggle("live",running);$("run").textContent=running?"❚❚ Pause":"▶ Run";$("step").disabled=busy||running;$("brain").disabled=busy||running;$("reset").disabled=busy;$("crown").disabled=busy;$("scenario").disabled=busy;for(const b of document.querySelectorAll("#scenario-form button,.preset"))b.disabled=busy;try{save(state)}catch(e){$("error").textContent="Browser storage is unavailable. Export state to keep a copy."}}
function pause(){running=false;clearTimeout(timer);timer=null;render()}
async function tick(){if(busy)return;busy=true;$("error").textContent="";render();try{await step(state,engine)}catch(e){$("error").textContent="Decision engine: "+e.message;running=false}finally{busy=false;render();if(running)timer=setTimeout(tick,Number($("speed").value))}}
$("run").onclick=()=>{if(running){pause();return}running=true;if(!busy)tick();render()};
$("step").onclick=tick;$("filter").onchange=chronicle;
$("scenario-form").onsubmit=e=>{e.preventDefault();try{introduce(state,$("scenario").value);$("scenario").value="";$("error").textContent="";render()}catch(err){$("error").textContent=err.message}};
for(const [id,s] of Object.entries(scenarios)){const b=el("button","preset",s.label);b.type="button";b.onclick=()=>{introduce(state,"",id);render()};$("presets").append(b)}
for(const p of agents){const option=el("option",null,p.name);option.value=p.id;$("king").append(option)}
$("crown").onclick=()=>{setKing(state,$("king").value);render()};
$("brain").onchange=()=>{engine=$("brain").value==="model"?modelBrain():rulesBrain;$("brain-note").textContent=engine.name==="Ollama"?"Requires the local Node server and a downloaded Ollama model. Model mode pauses on errors.":"Rules-based agents. For generated dialogue, run the optional local model server."; $("error").textContent=""};
$("reset").onclick=()=>{if(confirm("Reset the castle and all resident memories?")){pause();state=newWorld();selected=null;$("error").textContent="";render()}};
$("export").onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=el("a");a.href=url;a.download="battleworld-state.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500)};
render();
