import {World,PEOPLE,BY_ID,ROOM,roomAt,CanvasView,ROLES,MODES,EVENTS,demoBrain,TILE,COLS,ROWS,drawSprite} from "./environment.js";
import {connect,configured,partiallyConfigured,safeErrorMessage} from "./runner.js";
import {exportJSON,exportVideo,verifyArchive} from "./chronicle.js";

// Local demo uses the browser; live worlds run independently on the cloud.
const $=id=>document.getElementById(id);
const text=(id,s)=>{const e=$(id),v=String(s??"");if(e.textContent!==v)e.textContent=v};
const make=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=value;return e};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const percent=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));
const titleCase=s=>String(s||"").replace(/_/g," ").replace(/^./,c=>c.toUpperCase());
const local=!configured()&&!partiallyConfigured(),brokenConfig=!configured()&&!local;
let store=null,selected=null,display=null,runner=null,runnerId=null,running=false,busy=false,savePromise=null,watch=null,liveItems=[],olderItems=[],cursor=null,olderCursor=undefined,chosen="hari",lastMove=0,lastSave=0,exportJob=null,afterLogin=null,historyFilter="all",toastTimer,renderKey="",libraryKey="",historyKey="",profileKey="",speechKey="";
const worlds=new Map();
const view=new CanvasView($("castle"),id=>{chosen=id;profileKey="";renderKey=""});
const current=()=>runner&&runnerId===selected?runner:display;
const admin=()=>local||Boolean(store?.admin);
const isRunning=w=>local?running:w?.runner?.state==="running";
const opsLocked=()=>busy||!!exportJob;
const mapPanel=document.querySelector(".map-panel");
const byId=id=>allItems().find(x=>x.id===id);
const opts=(id,obj)=>{for(const [value,label] of Object.entries(obj))$(id).add(new Option(label,value))};
opts("mode",MODES);opts("eventType",EVENTS);
const notice=(message,kind="info")=>{
 text("notice",message);if($("createDialog").open)text("createNotice",message);
 text("toastText",message);$("toast").hidden=false;$("toast").dataset.kind=kind;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$("toast").hidden=true,kind==="error"?11000:5000);
};
function setConnection(message,state){const e=$("connection");e.replaceChildren(make("i"),document.createTextNode(message));e.dataset.state=state;text("footerMode",message)}
function report(e){notice(safeErrorMessage(e),"error")}
async function perform(fn){try{await fn()}catch(e){report(e)}}
const button=(id,fn)=>$(id).addEventListener("click",()=>void perform(fn));
function show(dialog){if(!dialog.open)dialog.showModal()}
function authGate(next){if(admin())return next();afterLogin=next;text("notice","Sign in to create, manage or download a kingdom.");show($("adminDialog"));syncControls()}
async function exclusive(fn){if(opsLocked())throw Error("Wait for the current operation to finish.");busy=true;syncControls();renderLibrary();try{return await fn()}finally{busy=false;syncControls();renderKey="";libraryKey="";renderLibrary()}}
function syncControls(){
 const allowed=admin(),w=current(),canRun=!!selected&&w?.status==="living",locked=opsLocked(),active=isRunning(w);
 $("controls").hidden=!allowed;$("loginForm").hidden=allowed||!store;$("logout").hidden=local||!allowed;
 text("adminLabel",allowed?"God control":"Admin sign in");text("adminWorld",w?.settings.name||"No kingdom selected");
 text("runnerState",w?.runner?.message||(active?(local?"Local demo running":"Cloud runner active. You may close this tab."):w?.status==="living"?"Ready to resume":w?titleCase(w.status):"No active world"));
 for(const id of ["run","pause","video","json","newSimulation","emptyCreate"])$(id).hidden=!allowed;
 $("run").disabled=!allowed||!canRun||active||locked;$("adminRun").disabled=!allowed||!canRun||active||locked;
 $("pause").disabled=!active||locked;$("adminPause").disabled=!active||locked;
 text("runLabel",active?"Running":"Resume");
 $("budgetApply").disabled=!allowed||!canRun||locked;
 $("resetSection").hidden=local||!allowed;
 $("resetConfirmation").disabled=!allowed||locked;
 $("resetCheck").disabled=!allowed||local||!store||locked;
 $("resetData").disabled=!allowed||local||!store||locked||$("resetConfirmation").value!=="DELETE ALL SIMULATIONS";
 $("testAI").hidden=local;$("testAI").disabled=!allowed||!store||locked;
 for(const id of ["eventSend","customSend"])$(id).disabled=!allowed||!active||locked;
 for(const id of ["newSimulation","emptyCreate","adminCreate","createSubmit"])$(id).disabled=!allowed||locked||brokenConfig;
 $("video").disabled=!allowed||!selected||locked;$("json").disabled=!allowed||!selected||locked;
 $("loadOlder").disabled=locked;$("loadOlder").hidden=local||!(olderCursor===undefined?cursor:olderCursor);
 $("brain").querySelector('[value="ai"]').disabled=local||brokenConfig;
}
function allItems(){const merged=new Map();for(const x of olderItems)merged.set(x.id,x);for(const x of liveItems)merged.set(x.id,x);return [...merged.values()].sort((a,b)=>(b.updatedAt?.toMillis?.()||b.updatedAt||0)-(a.updatedAt?.toMillis?.()||a.updatedAt||0))}
function itemWorld(item){try{return typeof item?.snapshot==="string"?JSON.parse(item.snapshot):item?.snapshot||null}catch{return null}}
function localList(){liveItems=[...worlds].map(([id,x])=>({id,name:x.world.settings.name,mode:x.world.settings.mode,status:x.world.status,snapshot:x.world.publicSnapshot(),updatedAt:x.updatedAt}));libraryKey="";renderLibrary()}
function clearSelection(){watch?.();watch=null;selected=null;display=null;historyKey=profileKey=renderKey=speechKey=libraryKey="";view.reset();}
function clearLibrary(){liveItems=[];olderItems=[];cursor=null;olderCursor=undefined;clearSelection();}
function setList(items,next){liveItems=items;cursor=next;if(!items.length){olderItems=[];olderCursor=undefined;clearSelection();render();}libraryKey="";renderLibrary();syncControls();if(!selected&&!busy&&items.length)void perform(()=>select(items[0].id))}
function upsertLocalItem(id,w){const item={id,name:w.settings.name,mode:w.settings.mode,status:w.status,snapshot:local?w.publicSnapshot():JSON.stringify(w.publicSnapshot()),updatedAt:Date.now()};liveItems=[item,...liveItems.filter(x=>x.id!==id)];libraryKey=""}
function statusOf(id,w){if(w?.status==="fallen")return ["Fallen","fallen"];if(w?.status==="completed")return ["Completed","completed"];if(local&&id===runnerId&&running||w?.runner?.state==="running"||w?.runState==="running")return ["Running","running"];if(w?.runner?.state==="error"||w?.runState==="error")return ["Needs attention","paused"];return ["Paused","paused"]}
function progressOf(w){return w?Math.min(100,Math.max(0,w.activeMs/(w.settings.days*w.settings.dayMinutes*60000)*100)):0}
function renderLibrary(){
 const items=allItems(),query=$("search").value.trim().toLowerCase(),w=current();
 const signature=JSON.stringify([items.map(x=>[x.id,x.status,x.updatedAt?.toMillis?.()||x.updatedAt,x.snapshot?.seq]),selected,query,admin(),running,runnerId,Math.floor(progressOf(w)),w?.day,opsLocked()]);
 if(signature===libraryKey)return;libraryKey=signature;text("simulationCount",items.length+" "+(items.length===1?"kingdom":"kingdoms"));
 const cards=items.filter(x=>!query||x.name.toLowerCase().includes(query)).map(item=>{
  const snapshot=item.id===selected&&w?w:itemWorld(item),[label,status]=statusOf(item.id,snapshot||item),card=make("article","simulation-card"+(item.id===selected?" selected":""));card.dataset.id=item.id;
  const open=make("button","open-world");open.type="button";open.setAttribute("aria-pressed",String(item.id===selected));open.disabled=opsLocked();open.addEventListener("click",()=>void perform(()=>select(item.id)));
  const top=make("div","sim-top"),name=make("div","sim-name",item.name),badge=make("span","sim-status",label);badge.dataset.status=status;top.append(name,badge);
  const meta=make("div","sim-meta",(snapshot?"Day "+snapshot.day+" / "+snapshot.settings.days+" · ":"")+(MODES[item.mode]||MODES[snapshot?.settings?.mode]||"Kingdom"));
  const bar=make("div","sim-progress"),fill=make("div");fill.style.width=progressOf(snapshot)+"%";bar.append(fill);open.append(top,meta,bar);
  const controls=make("div","sim-archive"),download=make("button","",admin()?"Download video":"Download video · admin");download.type="button";download.disabled=opsLocked();download.setAttribute("aria-label","Download video for "+item.name);download.append(make("span","", "↓"));download.addEventListener("click",()=>void perform(()=>authGate(()=>startExport(item.id,"video"))));controls.append(download);card.append(open);if(admin())card.append(controls);return card;
 });
 $("simulationList").replaceChildren(...(cards.length?cards:[make("p","list-empty",query?"No matching kingdoms.":brokenConfig?"Complete the Firebase configuration.":"No simulations yet.")]));
 syncControls();
}
async function switchWorld(id){
 if(id===selected)return;
 if(runner)await pauseRunner();
 watch?.();watch=null;selected=id;display=id?itemWorld(byId(id)):null;chosen="hari";historyKey=profileKey=renderKey=speechKey=libraryKey="";view.reset();
 if(id&&local){display=worlds.get(id)?.world.publicSnapshot()||null}
 if(id&&!local)watch=store.watch(id,w=>{if(selected!==id||runnerId===id)return;if(!w){olderItems=olderItems.filter(x=>x.id!==id);liveItems=liveItems.filter(x=>x.id!==id);clearSelection();}else{display=w;renderKey="";}syncControls();render()},e=>report(e));
 if(display)$("budgetEdit").value=display.settings.budget;
 render();syncControls();renderLibrary();
}
async function select(id){if(id===selected)return;await exclusive(()=>switchWorld(id))}
async function create(raw){
 if(!admin())throw Error("Administrator authentication required.");
 await exclusive(async()=>{
  if(runner)await pauseRunner();
  const w=new World(raw);let id;
  if(local){id=crypto.randomUUID();worlds.set(id,{world:w,archive:w.outbox.slice(),updatedAt:Date.now()});w.outbox=[];localList()}
  else id=await store.create(w);
  upsertLocalItem(id,w);await switchWorld(id);display=local?w.publicSnapshot():await store.get(id);renderKey="";$("createDialog").close();notice("Kingdom created. Select Resume to begin.");
 });
}
async function resume(){
 if(!admin())return authGate(resume);
 if(!selected||isRunning(current()))return;
 await exclusive(async()=>{
  if(!local){await store.command("resume",selected);display=await store.get(selected);notice("Cloud runner scheduled. The kingdom continues when all browsers close.");return;}
  if(!runner){runner=worlds.get(selected).world;runnerId=selected;}
  if(runner.status!=="living")throw Error("This kingdom has ended.");
  runner.error="";runner.brain=demoBrain;display=runner.publicSnapshot();running=true;lastSave=lastMove=performance.now();notice("Local rules demo running.");
 });
}
async function saveRunner(release=false){
 if(savePromise){await savePromise;if(!runner)return}
 const target=runner,id=runnerId;if(!target||!id)return;
 savePromise=(async()=>{
  if(local){const item=worlds.get(id);item.archive.push(...target.outbox);target.outbox=[];item.updatedAt=Date.now();localList()}
  else throw Error("Live worlds are saved by the cloud runner.");
  lastSave=performance.now();upsertLocalItem(id,target);
 })();
 try{await savePromise}finally{savePromise=null}
}
async function pauseRunner(){
 if(!runner)return;
 running=false;syncControls();while(runner?.pending)await sleep(100);
 await saveRunner(true);const target=runner;display=target.publicSnapshot();runner=null;runnerId=null;renderKey=libraryKey="";syncControls();notice("Simulation paused and saved.");
}
async function pause(){if(!admin())return;if(!local){if(!selected)return;await exclusive(async()=>{await store.command("pause",selected);display=await store.get(selected);notice("Pause requested. An in-flight batch may finish saving.");});}else if(runner)await exclusive(pauseRunner)}
function humanTime(minutes){const m=Math.max(0,Math.round(minutes)),days=Math.floor(m/1440),hours=Math.floor(m%1440/60),mins=m%60;return [days?days+"d":"",hours?hours+"h":"",mins?mins+"m":""].filter(Boolean).join(" ")||"0m"}
function drawPortrait(canvas,p,king=false){const c=canvas.getContext("2d");c.clearRect(0,0,canvas.width,canvas.height);if(p)drawSprite(c,p,canvas.width/2,canvas.height-9,{scale:1.5,king,direction:"down",time:0});else{c.fillStyle="#d7b573";c.font="28px Georgia";c.textAlign="center";c.fillText("♜",canvas.width/2,canvas.height/2+9)}}
function portrait(p,king=false){const c=make("canvas","portrait");c.width=48;c.height=56;c.setAttribute("aria-hidden","true");drawPortrait(c,p,king);return c}
function meter(label,value,color="#80c69e"){const outer=make("div","profile-bar"),row=make("div","bar-label"),bar=make("div","health-meter"),fill=make("span");row.append(make("span","",label),make("strong","",percent(value)+"%"));fill.style.width=percent(value)+"%";fill.style.background=color;bar.append(fill);outer.append(row,bar);return outer}
function renderPeople(w){
 const signature=JSON.stringify([chosen,w.king,Object.values(w.residents).map(a=>[a.id,a.present,a.alive,roomAt(a.x,a.y),a.task?.action,percent(a.health),percent(a.energy),percent(a.hunger),percent(a.mood)]),w.roles,w.activeSpeech?.actor]);if(signature===profileKey)return;profileKey=signature;
 const present=PEOPLE.filter(p=>w.residents[p.id]?.present);text("population",present.filter(p=>w.residents[p.id].alive).length+" alive · "+present.length+" arrived");
 const list=PEOPLE.map(p=>{
  const a=w.residents[p.id];if(!a)return null;
  const el=make("button","resident"+(chosen===p.id?" selected":"")+(!a.alive?" dead":"")+(!a.present?" absent":""));el.type="button";el.setAttribute("aria-pressed",String(chosen===p.id));el.addEventListener("click",()=>{chosen=p.id;profileKey=renderKey="";render()});
  const info=make("div","resident-info"),name=make("div","resident-name");name.append(make("b","",p.short));if(w.king===p.id)name.append(make("span","resident-crown","♛"));
  const location=ROOM[roomAt(a.x,a.y)]?.name||"Corridor",activity=!a.present?"Awaiting arrival":!a.alive?"Deceased":titleCase(a.task?.action|| (w.activeSpeech?.actor===p.id?"speaking":"idle"))+" · "+location;
  info.append(name,make("span","task-label",activity));if(a.alive&&a.present){const b=make("div","health-meter"),f=make("span");f.style.width=percent(a.health)+"%";f.style.background=a.health<30?"#d28279":p.color;b.append(f);info.append(b)}
  el.append(portrait(p,w.king===p.id),info,make("strong","health-value",a.alive&&a.present?percent(a.health)+"%":"—"));return el;
 });$("residents").replaceChildren(...list.filter(Boolean));
 const p=BY_ID[chosen]||PEOPLE[0],a=w.residents[p.id],lead=make("div","profile-lead"),bio=make("div");bio.append(make("h3","",p.name),make("p","",p.title+" · Age "+p.age));lead.append(portrait(p,w.king===p.id),bio);
 const details=make("div","profile-detail"),held=Object.entries(w.roles).filter(([,id])=>id===p.id).map(([role])=>ROLES[role]);
 details.append(make("strong","",a?.present?(a.alive?"Living resident":"Deceased"):"Not yet arrived"),make("p","",held.length?held.join(" · "):"No current duties"));
 const bars=make("div","profile-bars");if(a?.present&&a.alive)bars.append(meter("Health",a.health,"#80c69e"),meter("Energy",a.energy,"#d1bc7f"),meter("Hunger",a.hunger,"#d08d71"),meter("Mood",a.mood,"#9baccd"));
 $("profileBody").replaceChildren(lead,details,bars);$("locateResident").disabled=!a?.alive||!a?.present;
 $("roles").replaceChildren(...Object.entries(w.roles).map(([role,id])=>roleRow(ROLES[role],BY_ID[id]?.short||"Vacant",!id)));
}
function roleRow(label,value,warning=false){const r=make("div","role");r.append(make("span","",label),make("b",warning?"vacant":"",value));return r}
function renderDialogue(w){
 const s=w.activeSpeech||w.lastSpeech,p=s?BY_ID[s.actor]:null,active=!!w.activeSpeech&&w.speechClock<s.until,waiting=!!w.activeSpeech&&!active;
 const state=active?"Speaking":waiting?"Listening pause":s?"Last statement":w.meeting?"Gathering":"Conversation";
 const key=JSON.stringify([s?.actor,s?.text,s?.to,state,w.lastEvent,w.meeting?.topic,w.king]);
 if(key!==speechKey){speechKey=key;text("dialogueState",state);$("speechDot").classList.toggle("speaking",active);text("speaker",p?.name||"The kingdom");text("speech",s?.text||w.lastEvent||"Waiting for the kingdom to awaken.");text("listener",s?.to?"Addressing "+BY_ID[s.to]?.name+(waiting?" · Waiting for response":""):w.meeting?"Meeting: "+w.meeting.topic:"Waiting for a conversation");drawPortrait($("speakerPortrait"),p,w.king===p?.id)}
 const remaining=active?Math.max(0,(s.until-w.speechClock)/1000):0;text("speechTimer",active?Math.ceil(remaining)+"s remaining":waiting?"Listening…":"");$("speechProgress").style.width=active?Math.min(100,remaining/Math.max(8,(s.text.split(/\s+/).length*.43+1.5))*100)+"%": "0%";
}
function renderHistory(w){
 const recent=w.recent||[],key=JSON.stringify([selected,historyFilter,w.seq,recent.length]);if(key===historyKey)return;historyKey=key;
 text("chronicleCount",w.seq+" recorded events · latest "+recent.length);const keep=recent.slice().reverse().filter(e=>historyFilter==="all"||e.type==="speech");
 const scroll=$("history").scrollTop;$("history").replaceChildren(...(keep.length?keep.map(e=>{const row=make("div","event");row.dataset.type=e.type;const stamp=make("div");stamp.append(make("time","","DAY "+e.day),make("div","event-type",titleCase(e.type)));row.append(stamp,make("div","event-text",e.text));return row}):[make("p","list-empty",historyFilter==="speech"?"No conversations recorded yet.":"No events recorded yet.")]));
 if(scroll>16)$("history").scrollTop=scroll;
}
function render(){
 const w=current();$("emptyWorld").hidden=!!w;$("worldView").hidden=!w;$("inspector").hidden=!w;if(!w){renderLibrary();return}
 const key=JSON.stringify([selected,w.seq,w.tick,w.status,chosen,running,w.world,w.calls,admin(),w.settings.budget,w.runner]);if(key===renderKey){return}renderKey=key;
 text("worldName",w.settings.name);text("modeName",MODES[w.settings.mode]);text("era","Day "+w.day+" of "+w.settings.days);text("brainLabel",w.settings.brain==="ai"?"Cloud Gemini":"Rules demo");
 const [label,state]=statusOf(selected,w);
 $("status").dataset.status=state;$("status").replaceChildren(make("i"),document.createTextNode(label));const progress=progressOf(w);$("progress").style.width=progress+"%";text("durationText",humanTime(w.activeMs/60000)+" elapsed · "+humanTime(w.settings.days*w.settings.dayMinutes)+" total");text("elapsedText",Math.floor(progress)+"% complete");
 const metrics=[["▦","Food",w.world.food,w.world.food<6?"danger":""],["✳","Crops",w.world.produce,""],["◈","Stability",percent(w.world.stability)+"%",w.world.stability<30?"danger":"good"],["♥","Morale",percent(w.world.morale)+"%",w.world.morale<30?"danger":""],["☁","Weather",titleCase(w.world.weather),w.world.weather==="storm"?"danger":""]];
 $("stats").replaceChildren(...metrics.map(([symbol,label,value,level])=>{const e=make("div","stat"),head=make("div","stat-head");head.append(make("span","stat-icon",symbol),make("span","",label));e.dataset.level=level;e.append(head,make("strong","",value));return e}));
 $("conditions").replaceChildren(roleRow("Power",w.world.power?"Operational":"Outage",!w.world.power),roleRow("Castle",w.world.secure?"Secured":"Exposed",!w.world.secure),roleRow("Equipment damage",w.world.damage,w.world.damage>0),roleRow("Partnership",BY_ID[w.world.partner]?.short||"None"),roleRow("AI calls",w.calls?.count+"/"+w.settings.budget),roleRow("Runner",local?"Local demo":w.runner?.state||"Paused"));
 renderPeople(w);renderDialogue(w);renderHistory(w);renderLibrary();syncControls();
}
function focusResident(id){const a=current()?.residents[id];if(!a?.present||!a.alive)return;view.zoom=2.35;const r=$("castle").getBoundingClientRect(),fit=Math.min(r.width/(COLS*TILE),r.height/(ROWS*TILE));view.pan={x:(COLS/2*TILE-(a.x+.5)*TILE)*fit*view.zoom,y:(ROWS/2*TILE-(a.y+.5)*TILE)*fit*view.zoom};text("cameraState","Focused on "+BY_ID[id].short)}
let lastFrame=0,lastZoom=1;
function animation(now){const w=current();if(w){render();if(!$("worldView").hidden){if(now-lastFrame>33){view.draw(w,now/1000,running?Math.min(1,(now-lastMove)/250):1,chosen);lastFrame=now}if(view.zoom!==lastZoom){lastZoom=view.zoom;text("zoomPercent",Math.round(view.zoom*100)+"%")}}}requestAnimationFrame(animation)}
function tick(){
 if(!local||!runner||!running)return;runner.advance(250);lastMove=performance.now();
 if(runner.error||runner.status!=="living"){
  running=false;const failed=Boolean(runner.error),message=runner.error||"Simulation ended. Archive saved.";void perform(async()=>{try{await pauseRunner();notice(message,failed?"error":"info")}catch(e){report(e)}});
 }else if((performance.now()-lastSave>15000||(runner.outbox.some(e=>e.type==="speech")&&performance.now()-lastSave>8000))&&!savePromise){
  void perform(async()=>{try{await saveRunner()}catch(e){running=false;syncControls();notice("Cloud save failed. Keep the tab open and retry Pause & save: "+safeErrorMessage(e),"error")}});
 }
}
function updateCreateForm(){
 const descriptions={balanced:"The brothers balance survival, work and relationships.",survival:"Start with scarcity and damaged infrastructure.",succession:"A divided court tests the crown and its succession.",witch:"The newcomer may change the kingdom's relationships."};
 text("modeDescription",descriptions[$("mode").value]||"");const days=Math.max(1,Math.min(365,+$("days").value||1));$("arrival").max=days;if(+$("arrival").value>days)$("arrival").value=days;
 text("runtimeEstimate",humanTime(days*(+$("pace").value||10)));
 text("engineHint",$("brain").value==="ai"?"Server-side Gemini decisions. The cloud runner continues with all tabs closed.":"Procedural demo only, no model calls.");
}
function openCreate(){return authGate(()=>{if(opsLocked())throw Error("Wait for the current operation.");if($("adminDialog").open)$("adminDialog").close();text("createNotice","");$("brain").value=local?"demo":"ai";updateCreateForm();show($("createDialog"));syncControls()})}
async function archiveFor(id,signal){
 signal.throwIfAborted();if(!admin())throw Error("Administrator authentication required.");
 // Only pause the world being exported; another selected kingdom is never changed.
 if(local&&runnerId===id&&runner)await pauseRunner();signal.throwIfAborted();
 const snapshot=local?worlds.get(id)?.world.publicSnapshot():await store.get(id);
 if(!snapshot)throw Error("Simulation not found.");
 const cutoff=snapshot.seq,records=local?worlds.get(id).archive.filter(e=>e.seq<=cutoff):await store.events(id,cutoff,signal);
 signal.throwIfAborted();verifyArchive(records,cutoff);return {snapshot,records};
}
async function startExport(id,kind){
 if(!admin())return authGate(()=>startExport(id,kind));if(opsLocked())throw Error("Wait for the current operation.");
 const job={id,kind,controller:new AbortController()},signal=job.controller.signal;exportJob=job;syncControls();renderLibrary();
 text("exportTitle",kind==="video"?"Download video":"Download event archive");text("exportName",byId(id)?.name||"Kingdom");text("exportMessage","Fetching the full saved history…");text("exportDetail","The exported history is fixed at the latest saved event.");$("exportProgress").style.width="0%";$("cancelExport").hidden=false;$("cancelExport").disabled=false;$("exportDone").hidden=true;$("closeExport").disabled=false;show($("exportDialog"));
 try{
  const {snapshot,records}=await archiveFor(id,signal);text("exportName",snapshot.settings.name);
  const stem=snapshot.settings.name.replace(/[^\p{L}\p{N} _-]/gu,"").trim().replace(/\s+/g,"-")||"battleworld";
  const name=stem+"-"+id.slice(0,8)+"-day-"+snapshot.day+"-through-"+snapshot.seq;
  if(kind==="json"){exportJSON(records,name);$("exportProgress").style.width="100%"}
  else{
   text("exportMessage","Rendering "+records.length+" events…");text("exportDetail","Estimated video duration: "+humanTime(records.reduce((sum,e)=>sum+Math.max(2000,Math.min(9000,String(e.text).split(/\s+/).length*310+1200)),0)/60000)+". Keep this tab visible; cancel anytime.");
   await exportVideo(records,name,(n,total)=>{$("exportProgress").style.width=(100*n/total)+"%";text("exportMessage","Rendering event "+n+" of "+total);text("exportDetail",Math.round(n/total*100)+"% complete · Day "+snapshot.day+" cutoff");},{signal,title:snapshot.settings.name});
  }
  text("exportMessage","Download ready.");text("exportDetail","Includes all "+records.length+" recorded events through Day "+snapshot.day+", event "+snapshot.seq+".");
 }catch(e){if(signal.aborted){text("exportMessage","Export cancelled.");text("exportDetail","No incomplete video was downloaded.")}else{text("exportMessage","Export failed.");text("exportDetail",safeErrorMessage(e))}}
 finally{exportJob=null;$("cancelExport").hidden=true;$("exportDone").hidden=false;$("closeExport").disabled=false;syncControls();libraryKey="";renderLibrary()}
}
function cancelExport(){if(exportJob){exportJob.controller.abort();$("cancelExport").disabled=true;text("exportMessage","Cancelling export…")}else $("exportDialog").close()}
button("newSimulation",openCreate);button("emptyCreate",openCreate);button("adminCreate",openCreate);
button("adminToggle",()=>{afterLogin=null;text("notice",brokenConfig?"Complete every Firebase configuration field in firebase.js.":local?"Local demo — changes are not synchronized.":"");show($("adminDialog"));syncControls()});
button("closeAdmin",()=>{$("adminDialog").close();afterLogin=null});button("closeCreate",()=>$("createDialog").close());
button("closeExport",cancelExport);button("cancelExport",cancelExport);button("exportDone",()=>$("exportDialog").close());$("exportDialog").addEventListener("cancel",e=>{if(exportJob){e.preventDefault();cancelExport()}});
button("dismissToast",()=>$("toast").hidden=true);button("zoomIn",()=>view.changeZoom(1.25));button("zoomOut",()=>view.changeZoom(.8));button("reset",()=>{view.reset();text("cameraState","Full castle")});button("focus",()=>focusResident(current()?.activeSpeech?.actor||chosen));button("locateResident",()=>focusResident(chosen));
button("fullscreen",async()=>{if(document.fullscreenElement)await document.exitFullscreen();else if(mapPanel.requestFullscreen)await mapPanel.requestFullscreen();else notice("Fullscreen is unavailable on this browser. Use the zoom controls.")});
button("run",resume);button("adminRun",resume);button("pause",pause);button("adminPause",pause);
button("budgetApply",()=>exclusive(async()=>{if(!admin()||!selected)return;const value=Math.max(10,Math.min(150,Math.round(+$("budgetEdit").value||50)));if(!local){const result=await store.command("budget",selected,{value});notice(result.queued?"Budget update queued for next cloud batch.":"Budget updated.");return;}const w=worlds.get(selected).world;w.settings.budget=value;await saveRunner();display=w.publicSnapshot();notice("Budget updated.");}));
async function introduceEvent(kind){if(!admin()||!isRunning(current()))return;const textValue=$("eventText").value;if(kind==="custom"&&!textValue.trim())return;if(!local){await store.command("event",selected,{kind,text:textValue});notice("Circumstance queued for the next cloud batch.");}else{runner.event(kind,textValue);notice("World event introduced.");}$("eventText").value="";}
button("eventSend",()=>exclusive(()=>introduceEvent($("eventType").value)));
button("customSend",()=>exclusive(()=>introduceEvent("custom")));
button("testAI",()=>exclusive(async()=>{if(!admin()||local)return;const result=await store.testAI();notice(result.message,result.ok?"info":"error");}));
$("resetConfirmation").addEventListener("input",syncControls);
button("resetCheck",()=>exclusive(async()=>{if(!admin()||local)return;const result=await store.resetStatus();text("resetStatus",result.pending?"Deletion is in progress. New simulations remain locked.":result.complete?"Reset complete. You can create a new kingdom.":"No reset requested.");}));
button("resetData",()=>exclusive(async()=>{
 if(!admin()||local||$("resetConfirmation").value!=="DELETE ALL SIMULATIONS")return;
 text("resetStatus","Stopping cloud runners and deleting all kingdoms. Please wait…");
 try{
  const result=await store.resetAll($("resetConfirmation").value);
  if(!result?.ok)throw Error("Reset was not accepted. Check the data and retry.");
  if(result.pending){text("resetStatus","Reset queued. The external runner will delete archives in batches even if you close this tab.");notice("Reset queued; check the panel for progress.");$("resetConfirmation").value="";return;}
  clearLibrary();$("resetConfirmation").value="";render();renderLibrary();
  text("resetStatus","All simulation data deleted. Create a new kingdom to start again.");
  notice("All simulation data deleted. Create a new kingdom.");
 }catch(e){text("resetStatus",safeErrorMessage(e));throw e;}
}));
button("video",()=>authGate(()=>startExport(selected,"video")));button("json",()=>authGate(()=>startExport(selected,"json")));
button("historyAll",()=>{historyFilter="all";$("historyAll").classList.add("active");$("historySpeech").classList.remove("active");$("historyAll").setAttribute("aria-pressed","true");$("historySpeech").setAttribute("aria-pressed","false");historyKey=renderKey="";render()});
button("historySpeech",()=>{historyFilter="speech";$("historySpeech").classList.add("active");$("historyAll").classList.remove("active");$("historySpeech").setAttribute("aria-pressed","true");$("historyAll").setAttribute("aria-pressed","false");historyKey=renderKey="";render()});
$("search").addEventListener("input",()=>{libraryKey="";renderLibrary()});
button("loadOlder",()=>exclusive(async()=>{const next=olderCursor===undefined?cursor:olderCursor;if(!next)return;const page=await store.older(next);olderItems.push(...page.items);olderCursor=page.cursor;libraryKey="";renderLibrary()}));
$("loginForm").addEventListener("submit",e=>{e.preventDefault();void perform(async()=>{if(!store)throw Error("Firebase is not connected.");try{await store.login($("email").value,$("password").value);if(!store.admin){await store.logout();throw Error("This account is not the administrator.")}notice("Administrator authenticated.");syncControls();libraryKey="";renderLibrary();const next=afterLogin;afterLogin=null;if(next){$("adminDialog").close();await next()}}finally{$("password").value=""}})});
button("logout",()=>exclusive(async()=>{if(local&&runner)await pauseRunner();await store.logout();$("resetConfirmation").value="";text("resetStatus","");notice("Signed out. Cloud kingdoms continue running.")}));
$("createForm").addEventListener("submit",e=>{e.preventDefault();void perform(()=>create({name:$("name").value,mode:$("mode").value,days:+$("days").value,dayMinutes:+$("pace").value,witchDay:+$("arrival").value,brain:$("brain").value,budget:+$("budget").value}))});
for(const id of ["days","pace","mode","brain"])$(id).addEventListener("change",updateCreateForm);
$("days").addEventListener("input",updateCreateForm);
window.addEventListener("beforeunload",e=>{if(local&&runner&&(running||runner.outbox.length)||exportJob){e.preventDefault();e.returnValue=""}});
async function init(){
 if(brokenConfig){setConnection("Configuration incomplete","error");notice("Complete all configuration values in firebase.js. No live requests have been made.","error");render();syncControls();return}
 if(local){setConnection("Local demo · not synced","demo");$("brain").value="demo";await create({name:"The last kingdom",brain:"demo",days:7,witchDay:1});$("toast").hidden=true;return}
 try{store=await connect();setConnection("Firebase connected","online");store.watchAuth(()=>{if(local&&!store.admin&&runner){running=false;runner=null;runnerId=null}libraryKey=renderKey="";syncControls();renderLibrary()});store.list(setList,e=>{setConnection("Connection error","error");report(e)});syncControls();render()}catch(e){setConnection("Configuration error","error");report(e);syncControls();render()}
}
setInterval(tick,250);requestAnimationFrame(animation);void perform(init);
