import {dutyRows} from "./duties.js?v=10.8";
import {DialoguePlayback} from "./playback.js?v=10.8";
import {BEATS} from "./plot.js?v=10.8";
import {lifeValue,lifeBand,lifeReasons,LIFE_LABELS,chapter,indexHistory} from "./story.js?v=10.8";
import {World,parseDuration,PEOPLE,BY_ID,ROOM,roomAt,CanvasView,ROLES,MODES,EVENTS,demoBrain,TILE,COLS,ROWS,drawSprite} from "./environment.js?v=10.8";
import {connect,configured,partiallyConfigured,safeErrorMessage,runnerMeta,maxBudget,parseBudget,formatBudget,projectLimit,projectCount,hasDailyRoom,isDailyWait,removedMinuteWait,expiredReset,checkpointDue} from "./client.js?v=10.8";
import {RecoveryError,recoveryFor,classify} from "./decision.js?v=10.8";
import {ReplayPlayer,verifyArchive,verifyHighlights,selectReplayHighlights} from "./chronicle.js?v=10.8";

// One controller owns one selected world. Firebase keeps all other worlds separate.
const $=id=>document.getElementById(id);
const text=(id,s)=>{const e=$(id),v=String(s??"");if(e.textContent!==v)e.textContent=v};
const make=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=value;return e};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const percent=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));
const titleCase=s=>String(s||"").replace(/_/g," ").replace(/^./,c=>c.toUpperCase());
const local=!configured()&&!partiallyConfigured(),brokenConfig=!configured()&&!local;
let store=null,selected=null,display=null,runner=null,runnerId=null,running=false,busy=false,savePromise=null,watch=null,liveItems=[],olderItems=[],cursor=null,olderCursor=undefined,chosen="hari",lastMove=0,lastSave=0,replayJob=null,afterLogin=null,historyFilter="all",toastTimer,renderKey="",libraryKey="",historyKey="",profileKey="",speechKey="";
const worlds=new Map();
const playback=new DialoguePlayback();const replayPlayer=new ReplayPlayer();let receivedAt=0,savedAt=0,followSpeaker=false,followedActor=null,storyKey="";
let control={},controlWatch=null,fence=0,saveRecovery=null,saveFailures=0,saveRetryAt=0,manualStop=false,acquiring=false,nextAcquire=0,wake=null,wakePending=false,watchRetryAt=0,resetInProgress=false,lastSavedState="",repairBusy=false,repairNext=0,repairNote="",projectBudgetDirty=false;
const selectedActive=()=>local?runnerId===selected&&!!runner:control.activeId===selected;
const activeId=()=>local?runnerId:control.activeId;
function statusMeta(id,w){
 if(!w)return null;
 if(runner&&runnerId===id){if(manualStop&&!saveRecovery)return {state:'recovering',message:'Pausing: saving final progress automatically.'};return saveRecovery||{...runnerMeta(runner),leaseExpires:local?0:control.expires||0};}
 const meta=w.runner;if(!meta)return {state:'paused',message:'Ready to run.'};
 if(meta.leaseExpires&&Date.now()>meta.leaseExpires&&w.status==='living'&&meta.state!=='paused')return {state:'paused',message:'Waiting for an authenticated administrator browser.'};
 return meta;
}
async function wakeLock(){if(!running||document.hidden||wake||wakePending||!navigator.wakeLock)return;wakePending=true;try{const lock=await navigator.wakeLock.request('screen');if(!running){await lock.release();return}wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}catch{}finally{wakePending=false;}}
function releaseWake(){const lock=wake;wake=null;lock?.release().catch(()=>{});}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void wakeLock();});
function dropRunner(){runner=null;runnerId=null;running=false;manualStop=false;fence=0;saveRecovery=null;saveFailures=0;saveRetryAt=0;releaseWake();renderKey=libraryKey="";syncControls();}

const view=new CanvasView($("castle"),id=>{chosen=id;profileKey="";renderKey=""});
const current=()=>runner&&runnerId===selected?runner:display;
const admin=()=>local||Boolean(store?.admin);
const opsLocked=()=>busy||!!replayJob;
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
function authGate(next){if(admin())return next();afterLogin=next;text("notice","Sign in to create, manage or replay a kingdom.");show($("adminDialog"));syncControls()}
async function exclusive(fn){if(opsLocked())throw Error("Wait for the current operation to finish.");busy=true;try{syncControls();renderLibrary();return await fn()}finally{busy=false;syncControls();renderKey="";libraryKey="";renderLibrary()}}
function resetMessage(){
 if(!control.resetting)return "";
 if(resetInProgress)return "Deleting data. Keep this tab open.";
 if(!expiredReset(control)){const seconds=Math.max(1,Math.ceil((Number(control.resetExpires)-Date.now())/1000));return "Previous reset still has a lease. Check again in "+seconds+"s.";}
 return repairNote||"Interrupted reset detected. Checking saved data; no additional records will be deleted automatically.";
}
function wakeDailyWait(){
 if(runner&&(removedMinuteWait(runner.recovery)||isDailyWait(runner.recovery)&&hasDailyRoom(control))){runner.recovery=null;runner.failureStreak=0;renderKey=libraryKey="";}
}
async function repairReset(force=false){
 if(local||!store||!admin()||!control.resetting||resetInProgress||repairBusy||(!force&&Date.now()<repairNext))return;
 if(!expiredReset(control)){syncControls();return;}
 if(!force&&repairNote.startsWith("Saved kingdoms"))return;
 repairBusy=true;repairNext=Date.now()+10000;syncControls();
 try{
  const result=await store.recoverEmptyReset();
  if(result.state==="clear"||result.state==="recovered"){
   control={...control,resetting:false,activeId:"",owner:"",expires:0,resetOwner:"",resetExpires:0};
   repairNote="";$("cancelResetConfirmation").value="";text("resetStatus","Reset lock cleared. You can create a new kingdom.");notice("Reset lock cleared. Create a new kingdom.");
  }else if(result.state==="remaining"){
   repairNote="Saved kingdoms remain. Finish deletion using the red button, or cancel the interrupted reset below without deleting more data.";
  }else{
   repairNote="A reset still owns the lease. Checking automatically when it expires.";
  }
 }catch(e){repairNote="Could not check reset: "+safeErrorMessage(e)+". Retry after checking the connection.";repairNext=Date.now()+30000;}
 finally{repairBusy=false;renderKey=libraryKey="";syncControls();renderLibrary();}
}
function syncControls(){
 const allowed=admin(),w=current(),canRun=!!selected&&w?.status==="living",locked=opsLocked(),active=selectedActive(),meta=statusMeta(selected,w);
 $("controls").hidden=!allowed;$("loginForm").hidden=allowed||!store;$("logout").hidden=local||!allowed;
 text("adminLabel",allowed?"God control":"Admin sign in");text("adminWorld",w?.settings.name||"No kingdom selected");
 const remaining=meta?.until?Math.max(0,Math.ceil((meta.until-Date.now())/1000)):0;
 const recovering=active&&(meta?.state==="recovering"||["recovering","quota"].includes(meta?.aiState));
 text("aiNotice",recovering?meta.message+(remaining?" Retry in "+remaining+"s.":""):"");
 $("aiNotice").hidden=!recovering;
 text("runnerState",control.resetting?resetMessage():activeId()&&activeId()!==selected?"Another kingdom is running. Switch to it to pause.":meta?.message||"No active world");
 for(const id of ["run","pause","newSimulation","emptyCreate"])$(id).hidden=!allowed;
 const canStart=allowed&&canRun&&!locked&&!control.resetting&&(!activeId()||activeId()===selected)&&!active;
 $("run").disabled=!canStart;$("adminRun").disabled=!canStart;
 $("pause").disabled=!allowed||!active||locked||manualStop;$("adminPause").disabled=$("pause").disabled;
 text("runLabel",active?(meta?.state==="running"?(meta?.aiState==="recovering"?"Running · local dialogue":meta?.aiState==="quota"?"Running · local dialogue":"Running"):"Saving / reconnecting"):"Run");
 $("budgetApply").disabled=!allowed||!canRun||locked||control.resetting||active&&runnerId!==selected;
 $("testAI").hidden=local;$("testAI").disabled=!allowed||!store||locked||control.resetting;
 $("resetSection").hidden=local||!allowed;$("resetConfirmation").disabled=!allowed||local||locked;
 $("resetData").disabled=!allowed||local||!store||locked||$("resetConfirmation").value!=="DELETE ALL SIMULATIONS";
 for(const id of ["eventSend","customSend"])$(id).disabled=!allowed||runnerId!==selected||!running||locked||!!saveRecovery||manualStop;
 for(const id of ["newSimulation","emptyCreate","adminCreate"])$(id).disabled=!allowed||locked||brokenConfig||resetInProgress;
 $("createSubmit").disabled=!allowed||locked||brokenConfig||!!control.resetting;
 $("resetRecovery").hidden=!control.resetting;
 $("retryResetCheck").disabled=!allowed||local||!control.resetting||resetInProgress||repairBusy||!expiredReset(control);
 $("cancelResetConfirmation").disabled=!allowed||resetInProgress||!expiredReset(control);
 $("cancelReset").disabled=!allowed||local||locked||resetInProgress||repairBusy||!expiredReset(control)||$("cancelResetConfirmation").value!=="STOP RESET";
 text("resetRecoveryText",resetMessage());
 $("createBlocked").hidden=!control.resetting;
 text("createBlocked",control.resetting?"Creating kingdoms is locked until the interrupted reset is recovered. Open God Control to finish or cancel the reset.":"");
 $("projectLimitSection").hidden=local||!allowed;
 $("projectBudgetApply").disabled=!allowed||local||!store||locked||repairBusy||resetInProgress;
 $("projectBudget").disabled=!allowed||local||resetInProgress;
 $("unlimitedAI").disabled=!allowed||!selected||!canRun||locked||control.resetting||active&&runnerId!==selected;
 text("projectUsage",projectCount(control)+" / "+formatBudget(projectLimit(control))+" AI calls used this UTC day.");
 if(!projectBudgetDirty&&document.activeElement!==$("projectBudget"))$("projectBudget").value=formatBudget(projectLimit(control));
 $("replay").hidden=!selected;$("replay").disabled=!selected||locked||!!control.resetting;
 $("finalReplay").hidden=!w||w.status==="living";$("finalReplay").disabled=$("replay").disabled;
 $("loadOlder").disabled=locked;$("loadOlder").hidden=local||!(olderCursor===undefined?cursor:olderCursor);
 $("brain").querySelector('[value="ai"]').disabled=local||brokenConfig;
}
function allItems(){const merged=new Map();for(const x of olderItems)merged.set(x.id,x);for(const x of liveItems)merged.set(x.id,x);return [...merged.values()].sort((a,b)=>(b.updatedAt?.toMillis?.()||b.updatedAt||0)-(a.updatedAt?.toMillis?.()||a.updatedAt||0))}
function itemWorld(item){try{return typeof item?.snapshot==="string"?JSON.parse(item.snapshot):item?.snapshot||null}catch{return null}}
function localList(){liveItems=[...worlds].map(([id,x])=>({id,name:x.world.settings.name,mode:x.world.settings.mode,status:x.world.status,snapshot:x.world.publicSnapshot(),updatedAt:x.updatedAt}));libraryKey="";renderLibrary()}
function clearSelection(){watch?.();watch=null;selected=null;display=null;playback.reset();savedAt=receivedAt=0;storyKey="";followedActor=null;historyKey=profileKey=renderKey=speechKey=libraryKey="";view.reset();}
function setList(items,next){liveItems=items;cursor=next;if(!items.length){olderItems=[];olderCursor=undefined;if(!runner){clearSelection();render();}}libraryKey="";renderLibrary();syncControls();if(!selected&&!busy&&items.length)void perform(()=>select(items[0].id))}
function upsertLocalItem(id,w,meta=statusMeta(id,w)){const item={id,name:w.settings.name,mode:w.settings.mode,status:w.status,snapshot:local?{...w.publicSnapshot(),runner:meta}:JSON.stringify({...w.publicSnapshot(),runner:meta}),updatedAt:Date.now()};liveItems=[item,...liveItems.filter(x=>x.id!==id)];libraryKey=""}
function statusOf(id,w){if(w?.status==="fallen")return ["Fallen","fallen"];if(w?.status==="completed")return ["Completed","completed"];const meta=statusMeta(id,w);if(meta?.state==="running")return ["Running","running"];if(meta?.state==="recovering")return ["Recovering","paused"];if(meta?.state==="quota")return ["Waiting for quota","paused"];if(meta?.state==="blocked")return ["Check setup","paused"];return ["Paused","paused"]}
function eraMinutes(w){return w.settings.durationMinutes??w.settings.days*w.settings.dayMinutes;}
function progressOf(w){return w?Math.min(100,Math.max(0,w.activeMs/(eraMinutes(w)*60000)*100)):0}
function renderLibrary(){
 const items=allItems(),query=$("search").value.trim().toLowerCase(),w=current();
 const signature=JSON.stringify([items.map(x=>[x.id,x.status,x.updatedAt?.toMillis?.()||x.updatedAt,x.snapshot?.seq]),selected,query,admin(),running,runnerId,Math.floor(progressOf(w)),Math.round(lifeValue(w)),w?.day,opsLocked(),statusMeta(selected,w),control.activeId,control.resetting]);
 if(signature===libraryKey)return;libraryKey=signature;text("simulationCount",items.length+" "+(items.length===1?"kingdom":"kingdoms"));
 const cards=items.filter(x=>!query||x.name.toLowerCase().includes(query)).map(item=>{
  const snapshot=item.id===selected&&w?w:itemWorld(item),[label,status]=statusOf(item.id,snapshot||item),card=make("article","simulation-card"+(item.id===selected?" selected":""));card.dataset.id=item.id;
  const open=make("button","open-world");open.type="button";open.setAttribute("aria-pressed",String(item.id===selected));open.disabled=opsLocked();open.addEventListener("click",()=>void perform(()=>select(item.id)));
  const top=make("div","sim-top"),name=make("div","sim-name",item.name),badge=make("span","sim-status",label);badge.dataset.status=status;top.append(name,badge);
  const meta=make("div","sim-meta",(snapshot?humanTime(snapshot.activeMs/60000)+" / "+humanTime(eraMinutes(snapshot))+" · ":"")+(MODES[item.mode]||MODES[snapshot?.settings?.mode]||"Lost kingdom"));
  const bar=make("div","sim-progress"),fill=make("div");fill.style.width=progressOf(snapshot)+"%";bar.append(fill);open.append(top,meta,bar);
  if(snapshot){const life=lifeValue(snapshot),mini=make("div","mini-life"),line=make("div","mini-life-label"),meter=make("div","mini-life-track"),value=make("div");mini.dataset.band=lifeBand(life);line.append(make("span","","Kingdom life"),make("strong","",Math.round(life)+"%"));value.style.width=life+"%";meter.append(value);mini.append(line,meter);open.append(mini);}
  const controls=make("div","sim-archive"),replay=make("button","",snapshot?.status==="completed"||snapshot?.status==="fallen"?"Replay final story":"Replay key events");replay.type="button";replay.disabled=opsLocked()||!!control.resetting;replay.setAttribute("aria-label","Replay key events for "+item.name);replay.append(make("span","","▶"));replay.addEventListener("click",()=>void perform(()=>openReplay(item.id)));controls.append(replay);card.append(open,controls);return card;
 });
 $("simulationList").replaceChildren(...(cards.length?cards:[make("p","list-empty",query?"No matching kingdoms.":brokenConfig?"Complete the Firebase configuration.":"No simulations yet.")]));
 syncControls();
}
async function switchWorld(id){
 if(id===selected)return;
 watch?.();watch=null;selected=id;display=id?itemWorld(byId(id)):null;playback.reset();storyKey="";followedActor=null;receivedAt=Date.now();const stamp=byId(id)?.updatedAt;savedAt=stamp?.toMillis?.()||(typeof stamp==="number"?stamp:0);chosen="hari";historyKey=profileKey=renderKey=speechKey=libraryKey="";view.reset();
 if(id&&local){display=worlds.get(id)?.world.publicSnapshot()||null}
 if(id&&!local)watch=store.watch(id,(w,updatedAt)=>{if(selected!==id||runnerId===id)return;receivedAt=Date.now();savedAt=updatedAt||receivedAt;if(!w){olderItems=olderItems.filter(x=>x.id!==id);liveItems=liveItems.filter(x=>x.id!==id);clearSelection();}else display=w;renderKey="";syncControls();render()},e=>report(e));
 if(display)$("budgetEdit").value=formatBudget(display.settings.budget);
 render();syncControls();renderLibrary();
}
async function select(id){if(id===selected)return;await exclusive(()=>switchWorld(id))}
async function create(raw){
 if(!admin())throw Error("Administrator authentication required.");
 await exclusive(async()=>{
  if(control.resetting)throw Error("Kingdom creation is locked by an interrupted data reset. Open God Control to recover it.");
  const w=new World(raw);let id;
  if(local){id=crypto.randomUUID();worlds.set(id,{world:w,archive:w.outbox.slice(),updatedAt:Date.now()});w.outbox=[];localList()}
  else id=await store.create(w);
  upsertLocalItem(id,w);await switchWorld(id);display=w.publicSnapshot();renderKey="";$("createDialog").close();notice("Kingdom created. Select Run to begin.");
 });
}
async function attach(id,manual){
 if(acquiring||runner||!admin())return;
 acquiring=true;
 try{
  const acquired=local?{state:worlds.get(id).world.snapshot(),fence:0}:await store.acquire(id,manual);
  runner=local?worlds.get(id).world:World.restore(acquired.state);runnerId=id;fence=acquired.fence;
  if(runner.status!=="living"){dropRunner();return;}
  if(manual){runner.recovery=null;runner.error="";runner.failureStreak=0;runner.sceneRecovery=runner.decisionRecovery=null;runner.sceneFailures=runner.decisionFailures=0;}
  runner.brain=runner.settings.brain==="ai"?store.brain(id,fence,runner):demoBrain;
  if(!local)control={...control,activeId:id,owner:store.token,epoch:fence,expires:Date.now()+120000};
  running=true;manualStop=false;saveRecovery=null;saveFailures=0;saveRetryAt=0;lastSavedState="";lastSave=lastMove=performance.now();savedAt=receivedAt=Date.now();
  if(selected!==id)await switchWorld(id);
  $("budgetEdit").value=formatBudget(runner.settings.budget);display=runner.publicSnapshot();renderKey=libraryKey="";syncControls();void wakeLock();
  if(manual)notice(local?"Local demo running.": "Simulation started. AI requests run in the background. Keep an administrator browser open.");
 }finally{acquiring=false;}
}
async function resume(){
 if(!admin())return authGate(resume);
 if(!selected)return;
 await exclusive(async()=>{
  if(runnerId===selected&&running)return;
  if(runner||activeId()&&activeId()!==selected)throw Error("Pause the active kingdom first.");
  await attach(selected,true);
 });
}
async function autoRecover(){
 if(local||!admin()||opsLocked()||acquiring||runner||Date.now()<nextAcquire)return;
 const id=control.activeId;if(!id||control.resetting)return;
 if(control.owner&&control.owner!==store.token&&Number(control.expires)>Date.now())return;
 nextAcquire=Date.now()+10000;
 try{await attach(id,false);}catch(e){const kind=classify(e,"Runner").kind;if(kind==='configuration'){nextAcquire=Date.now()+30000;notice("Automatic reconnection: "+safeErrorMessage(e),"error");}}
}
async function saveRunner(release=false){
 if(savePromise){await savePromise;if(!runner)return;}
 const target=runner,id=runnerId,expected=fence;if(!target||!id)return;
 savePromise=(async()=>{
  let meta;
  if(local){const item=worlds.get(id);item.archive.push(...target.outbox);target.outbox=[];item.updatedAt=Date.now();localList();meta=release?{state:"paused",message:"Manually paused."}:runnerMeta(target);}
  else meta=await store.save(id,target,expected,release);
  lastSave=performance.now();lastSavedState=meta.state+":"+(meta.until||0);saveRecovery=null;saveFailures=0;saveRetryAt=0;
  if(selected===id){display={...target.publicSnapshot(),runner:meta};receivedAt=savedAt=Date.now();}
  upsertLocalItem(id,target,meta);
  if(release&&runner===target){if(!local)control={...control,activeId:"",owner:"",expires:0};dropRunner();}
  renderKey=libraryKey="";syncControls();
 })();
 try{await savePromise}finally{savePromise=null;}
}
function saveFailed(e){
 if(e?.kind==='lease'){dropRunner();nextAcquire=Date.now()+10000;notice("Another tab took control, or data was reset. Saved data is protected.");return;}
 const r=recoveryFor(classify(e,"Firestore save"),++saveFailures);
 saveRecovery={state:"recovering",message:"Saving progress automatically: "+r.message,until:r.until};
 saveRetryAt=r.until||Date.now()+10000;if(r.reason==="authorization")void store?.refreshCredentials().catch(()=>{});renderKey=libraryKey="";syncControls();
}
async function pauseRunner(){
 if(!runner)return;
 manualStop=true;running=false;releaseWake();syncControls();while(runner?.pending||runner?.scenePending)await sleep(100);
 try{await saveRunner(true);notice("Simulation paused and saved.");}catch(e){saveFailed(e);notice("Pause requested. Saving automatically when possible.","error");throw e;}
}
async function pause(){
 if(!admin()||!selectedActive())return;
 await exclusive(async()=>{if(runnerId===selected)await pauseRunner();else if(!local){await store.pauseRemote(selected);control={...control,activeId:"",owner:"",expires:0};display=await store.get(selected);notice("Simulation paused on all devices.");}});
}
function humanTime(minutes){const m=Math.max(0,Math.round(minutes)),days=Math.floor(m/1440),hours=Math.floor(m%1440/60),mins=m%60;return [days?days+"d":"",hours?hours+"h":"",mins?mins+"m":""].filter(Boolean).join(" ")||"0m"}
function drawPortrait(canvas,p,king=false){const c=canvas.getContext("2d");c.clearRect(0,0,canvas.width,canvas.height);if(p)drawSprite(c,p,canvas.width/2,canvas.height-9,{scale:1.5,king,direction:"down",time:0});else{c.fillStyle="#d7b573";c.font="28px Georgia";c.textAlign="center";c.fillText("♜",canvas.width/2,canvas.height/2+9)}}
function portrait(p,king=false){const c=make("canvas","portrait");c.width=48;c.height=56;c.setAttribute("aria-hidden","true");drawPortrait(c,p,king);return c}
function meter(label,value,color="#80c69e"){const outer=make("div","profile-bar"),row=make("div","bar-label"),bar=make("div","health-meter"),fill=make("span");row.append(make("span","",label),make("strong","",percent(value)+"%"));fill.style.width=percent(value)+"%";fill.style.background=color;bar.append(fill);outer.append(row,bar);return outer}
function renderPeople(w){
 const signature=JSON.stringify([chosen,w.king,Object.values(w.residents).map(a=>[a.id,a.present,a.alive,roomAt(a.x,a.y),a.task?.action,a.task?.source,a.queuedSteps??a.plan?.length,a.goal,w.pendingActor===a.id,percent(a.health),percent(a.energy),percent(a.hunger),percent(a.mood),a.advantageXP,a.traits]),w.roles,w.coverage,w.activeSpeech?.actor]);if(signature===profileKey)return;profileKey=signature;
 const present=PEOPLE.filter(p=>w.residents[p.id]?.present);text("population",present.filter(p=>w.residents[p.id].alive).length+" alive · "+present.length+" arrived");
 const list=PEOPLE.map(p=>{
  const a=w.residents[p.id];if(!a)return null;
  const el=make("button","resident"+(chosen===p.id?" selected":"")+(!a.alive?" dead":"")+(!a.present?" absent":""));el.type="button";el.setAttribute("aria-pressed",String(chosen===p.id));el.addEventListener("click",()=>{chosen=p.id;profileKey=renderKey="";render()});
  const info=make("div","resident-info"),name=make("div","resident-name");name.append(make("b","",p.short));if(w.king===p.id)name.append(make("span","resident-crown","♛"));
  const location=ROOM[roomAt(a.x,a.y)]?.name||"Corridor",activity=!a.present?(w.status==="living"?"Awaiting arrival":"Did not arrive"):!a.alive?"Deceased":titleCase(a.task?.action|| (w.activeSpeech?.actor===p.id?"speaking":w.pendingActor===p.id?"thinking":"idle"))+" · "+location+(a.task?.source==="routine"?" · routine":a.task?.source==="ai-plan"?" · AI plan":"");
  info.append(name,make("span","task-label",activity));if(a.goal&&(a.task?.source==="ai-plan"||(a.queuedSteps??a.plan?.length)>0))info.append(make("span","task-label",a.goal+" · "+(a.queuedSteps??a.plan?.length??0)+" queued"));if(a.alive&&a.present){const b=make("div","health-meter"),f=make("span");f.style.width=percent(a.health)+"%";f.style.background=a.health<30?"#d28279":p.color;b.append(f);info.append(b)}
  el.append(portrait(p,w.king===p.id),info,make("strong","health-value",a.alive&&a.present?percent(a.health)+"%":"—"));return el;
 });$("residents").replaceChildren(...list.filter(Boolean));
 const p=BY_ID[chosen]||PEOPLE[0],a=w.residents[p.id],lead=make("div","profile-lead"),bio=make("div");bio.append(make("h3","",p.name),make("p","",p.title+" · Age "+p.age));lead.append(portrait(p,w.king===p.id),bio);
 const details=make("div","profile-detail"),held=[...Object.entries(w.roles).filter(([,id])=>id===p.id).map(([role])=>ROLES[role]),...Object.entries(w.coverage||{}).filter(([role,id])=>id===p.id&&!w.roles[role]).map(([role])=>"Acting "+ROLES[role].toLowerCase())];
 details.append(make("strong","",a?.present?(a.alive?"Living resident":"Deceased"):"Not yet arrived"),make("p","",held.length?held.join(" · "):"No current duties"));
 if(p.advantage){const skill=make("div","advantage-detail");skill.append(make("strong","",p.advantage.title),make("p","",p.advantage.description));if(a?.present&&a.alive)skill.append(meter("Earned advantage",a.advantageXP||0,p.color));details.append(skill);if(a?.traits){const traits=make("div","profile-bars rolled-traits");for(const [key,val] of Object.entries(a.traits))traits.append(meter(titleCase(key),val,p.color));details.append(traits);}}
 const bars=make("div","profile-bars");if(a?.present&&a.alive)bars.append(meter("Health",a.health,"#80c69e"),meter("Energy",a.energy,"#d1bc7f"),meter("Hunger",a.hunger,"#d08d71"),meter("Mood",a.mood,"#9baccd"));
 $("profileBody").replaceChildren(lead,details,bars);$("locateResident").disabled=!a?.alive||!a?.present;
 $("roles").replaceChildren(...Object.entries(w.roles).map(([role,id])=>roleRow(ROLES[role],BY_ID[id]?.short||(BY_ID[w.coverage?.[role]]?BY_ID[w.coverage[role]].short+" (acting)":"Vacant"),!id&&!w.coverage?.[role])));
}
function roleRow(label,value,warning=false){const r=make("div","role");r.append(make("span","",label),make("b",warning?"vacant":"",value));return r}
function renderDialogue(w){
 const isRunner=runner&&runnerId===selected,now=performance.now();
 if(!isRunner)playback.ingest(selected,w);
 const frame=isRunner?null:playback.frame(now);
 const s=isRunner?(w.activeSpeech||w.lastSpeech):(frame.speech||w.lastSpeech),p=s?BY_ID[s.actor]:null;
 const active=isRunner?!!w.activeSpeech&&w.speechClock<s.until:frame.active,waiting=isRunner?!!w.activeSpeech&&!active:frame.waiting;
 const queued=isRunner?(w.meeting?.bufferedLines??w.meeting?.buffer?.length??0):frame.queued;
 const source=s?.source==="story"?"Story dialogue":s?.source==="rules"?"Rules dialogue":s?.source==="ai"?"Gemini dialogue":"Recorded dialogue";
 const state=!isRunner?(active?"Recorded playback":waiting?"Listening pause":s?"Last recorded line":"Conversation"):(active?"Speaking":waiting?"Listening pause":w.meeting?.phase==="gathering"?"Gathering":w.meeting?"Preparing conversation":s?"Last statement":"Conversation");
 const key=JSON.stringify([s?.actor,s?.text,s?.to,state,source,w.lastEvent,w.meeting?.topic,w.king,queued,w.seq]);
 if(key!==speechKey){speechKey=key;text("dialogueState",state+(queued?" · "+queued+" queued":"")+" · "+source);$("speechDot").classList.toggle("speaking",active);text("speaker",p?.name||"The kingdom");text("speech",s?.text||w.lastEvent||"Waiting for the kingdom to awaken.");text("listener",s?.to?"Addressing "+(BY_ID[s.to]?.name||"the court")+(waiting?" · Listening":""):w.meeting?"Meeting: "+w.meeting.topic:"Waiting for conversation");drawPortrait($("speakerPortrait"),p,w.king===p?.id);
  const lines=(w.recent||[]).filter(e=>e.type==="speech").slice(-5);
  $("conversationLog").replaceChildren(...lines.map(e=>{const row=make("div","conversation-line");row.append(make("span","conversation-source",e.source==="story"?"Story":e.source==="rules"?"Rules":e.source==="ai"?"Gemini":"Dialogue"),make("span","conversation-text",e.text));return row;}));
 }
 const remaining=isRunner?(active?Math.max(0,s.until-w.speechClock):0):frame.remaining;text("speechTimer",active?Math.ceil(remaining/1000)+"s":waiting?"Listening…":"");$("speechProgress").style.width=active?Math.min(100,remaining/Math.max(1,Number(s.duration)||3000)*100)+"%":"0%";
 if(followSpeaker&&active&&s?.actor!==followedActor&&w.residents[s.actor]?.present&&w.residents[s.actor]?.alive){followedActor=s.actor;focusResident(s.actor);}
}
function renderStoryTimeline(w){
 const complete=new Set(w.plot?.completed||[]),skipped=new Set(w.plot?.skipped||[]),active=w.meeting?.plotId,next=BEATS[w.plot?.next??0],key=JSON.stringify([selected,w.status,Array.from(complete),Array.from(skipped),active,next?.id,eraMinutes(w),w.plot?.schedule]);
 if(key===storyKey)return;storyKey=key;
 text("storyProgress",w.status==="fallen"?"Story ended · kingdom fallen":w.status==="completed"?"Story ended · final king":(complete.size+skipped.size)+" / "+BEATS.length+" milestones resolved"+(active?" · scene in progress":next?" · next: "+next.title:""));
 $("storyTimeline").replaceChildren(...BEATS.map((beat,i)=>{const state=active===beat.id?"active":complete.has(beat.id)?"done":skipped.has(beat.id)?"skipped":"upcoming",li=make("li");li.dataset.state=state;li.append(make("span","",state==="active"?"▶":state==="done"?"✓":state==="skipped"?"–":"○"),make("span","",beat.title),make("time","",humanTime(eraMinutes(w)*(w.plot?.schedule?.[i]??beat.at))));return li;}));
}
function renderSnapshotStatus(w){
 const isRunner=runner&&runnerId===selected,at=savedAt||receivedAt,age=at?Math.max(0,Math.floor((Date.now()-at)/1000)):null;
 text("snapshotStatus",isRunner?(saveRecovery?"Saving / reconnecting automatically":age===null?"Running · first save pending":"Live runner · last saved "+age+"s ago"):(w.status!=="living"?"Final saved kingdom":("Shared saved snapshot"+(age===null?"":" · "+age+"s ago")+" · recorded dialogue playback")));
}
function renderHistory(w){
 const recent=w.recent||[],key=JSON.stringify([selected,historyFilter,w.seq,recent.length]);if(key===historyKey)return;historyKey=key;
 text("chronicleCount",w.seq+" recorded events · latest "+recent.length);const keep=recent.slice().reverse().filter(e=>historyFilter==="all"||e.type==="speech");
 const scroll=$("history").scrollTop;$("history").replaceChildren(...(keep.length?keep.map(e=>{const row=make("div","event");row.dataset.type=e.type;const stamp=make("div");stamp.append(make("time","","DAY "+e.day),make("div","event-type",titleCase(e.type)));row.append(stamp,make("div","event-text",e.text));return row}):[make("p","list-empty",historyFilter==="speech"?"No conversations recorded yet.":"No events recorded yet.")]));
 if(scroll>16)$("history").scrollTop=scroll;
}
function renderDuties(w){
 const rows=dutyRows(w);const container=$("vitalDuties");
 if(!rows.length){container.replaceChildren(make("p","list-empty","Duty monitoring begins when this kingdom is next run with V10.8."));return;}
 container.replaceChildren(...rows.map(d=>{
  const row=make("div","duty-card"),header=make("div","duty-heading"),bar=make("div","duty-track"),fill=make("span"),bottom=make("div","duty-meta");
  row.dataset.state=d.integrity<=0?"failed":d.overdue?"late":d.integrity<75?"recovering":"ok";
  header.append(make("strong","",d.title),make("b","",Math.round(d.integrity)+"%"));
  fill.style.width=d.integrity+"%";bar.append(fill);
  const owner=BY_ID[d.owner]?.short||"Unassigned",seconds=Math.ceil(d.remaining/1000);
  bottom.append(make("span","",owner+(d.lastBy&&d.lastBy!==d.owner?" · last by "+(BY_ID[d.lastBy]?.short||d.lastBy):"")),make("strong","",w.status!=="living"?"Final condition":d.overdue?"OVERDUE":Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+" left"));
  row.append(header,make("p","duty-description",d.description),bar,bottom,make("p","duty-detail",d.count+" completed · "+d.impact));return row;
 }));
}
function render(){
 const w=current();$("emptyWorld").hidden=!!w;$("worldView").hidden=!w;$("inspector").hidden=!w;if(!w){renderLibrary();return}
 const key=JSON.stringify([selected,w.seq,w.tick,w.status,chosen,running,w.world,w.duties,w.dialogueStats,w.lastAIResponseAt,w.calls,admin(),w.settings.budget,w.coverage,w.story,w.meeting?.bufferedLines,w.meeting?.phase,statusMeta(selected,w),statusMeta(selected,w)?.until?Math.floor(Date.now()/1000):0,control.activeId,control.resetting]);if(key===renderKey){return}renderKey=key;
 text("worldName",w.settings.name);text("modeName",MODES[w.settings.mode]||"Lost kingdom");text("era",humanTime(Math.max(0,eraMinutes(w)-w.activeMs/60000))+" remaining");text("brainLabel",w.settings.brain==="ai"?"Firebase AI Logic":"Rules demo");
 const [label,state]=statusOf(selected,w);
 $("status").dataset.status=state;$("status").replaceChildren(make("i"),document.createTextNode(label));const progress=progressOf(w);$("progress").style.width=progress+"%";text("durationText",humanTime(w.activeMs/60000)+" elapsed · "+humanTime(eraMinutes(w))+" total");text("elapsedText",Math.floor(progress)+"% complete");
 const life=lifeValue(w),band=lifeBand(life),story=chapter(w),risk=lifeReasons(w),ended=w.status!=="living",roundedLife=Math.round(life);
 $("lifePanel").dataset.band=band;$("lifeFill").style.width=life+"%";$("lifeTrack").setAttribute("aria-valuenow",String(roundedLife));text("lifePercent",roundedLife+"%");text("lifeState",LIFE_LABELS[band]);
 const delta=Number(w.world.lifeDelta)||0;text("lifeTrend",ended?"Final condition":delta>.001?"Recovering":delta<-.001?"Declining":"Stable");text("lifeReasons",risk.length?risk.join(" · "):"The kingdom's vital systems are holding.");
 text("chapterTitle",story.title);text("chapterText",story.text);
 $("endingPanel").hidden=!ended;$("endingPanel").dataset.outcome=w.status;
 if(ended){text("endingTitle",w.status==="fallen"?"The kingdom has fallen":"The era is complete");text("endingText",w.recent?.slice().reverse().find(e=>e.type==="ending")?.text||story.text);}
 const metrics=[["▦","Food",w.world.food,w.world.food<6?"danger":""],["✳","Crops",w.world.produce,""],["◈","Stability",percent(w.world.stability)+"%",w.world.stability<30?"danger":"good"],["♥","Morale",percent(w.world.morale)+"%",w.world.morale<30?"danger":""],["☁","Weather",titleCase(w.world.weather),w.world.weather==="storm"?"danger":""]];
 $("stats").replaceChildren(...metrics.map(([symbol,label,value,level])=>{const e=make("div","stat"),head=make("div","stat-head");head.append(make("span","stat-icon",symbol),make("span","",label));e.dataset.level=level;e.append(head,make("strong","",value));return e}));
 $("conditions").replaceChildren(roleRow("Power",w.world.power?"Operational":"Outage",!w.world.power),roleRow("Castle",w.world.secure?"Secured":"Exposed",!w.world.secure),roleRow("Equipment damage",w.world.damage,w.world.damage>0),roleRow("Partnership",BY_ID[w.world.partner]?.short||"None"),roleRow("Nyra’s choice",BY_ID[w.plot?.chosen]?.short||"Not yet"),roleRow("Story direction",w.plot?.resolution?titleCase(w.plot.resolution):"Undecided"),roleRow("Dialogue sources",(w.dialogueStats?.ai||0)+" AI · "+(w.dialogueStats?.rules||0)+" local · "+(w.dialogueStats?.story||0)+" story"),roleRow("AI replies rejected",w.dialogueStats?.rejected||0),roleRow("AI calls",w.calls?.count+"/"+(formatBudget(w.settings.budget))),roleRow("Runner",statusOf(selected,w)[0]));
 renderPeople(w);renderDuties(w);renderDialogue(w);renderStoryTimeline(w);renderSnapshotStatus(w);renderHistory(w);renderLibrary();syncControls();
}
function focusResident(id){const a=current()?.residents[id];if(!a?.present||!a.alive)return;view.zoom=2.35;const r=$("castle").getBoundingClientRect(),fit=Math.min(r.width/(COLS*TILE),r.height/(ROWS*TILE));view.pan={x:(COLS/2*TILE-(a.x+.5)*TILE)*fit*view.zoom,y:(ROWS/2*TILE-(a.y+.5)*TILE)*fit*view.zoom};text("cameraState","Focused on "+BY_ID[id].short)}
function spectatorCanvas(w,now){
 const frame=playback.frame(now),line=frame.active?frame.speech:null;
 const actor=line&&w.residents[line.actor]?.alive&&w.residents[line.actor]?.present?line.actor:null;
 const residents=Object.fromEntries(Object.entries(w.residents).map(([id,a])=>[id,{...a,bubble:id===actor?{text:line.text,until:line.until}:null,pose:id===actor?"talk":a.pose==="talk"?"idle":a.pose}]));
 return {...w,residents,speechClock:now,activeSpeech:actor?line:null};
}
let lastFrame=0,lastZoom=1,lastUI=0;
function animation(now){const w=current();if(w){if(now-lastUI>=250){render();if(!runner||runnerId!==selected)renderDialogue(w);renderSnapshotStatus(w);lastUI=now;}if(!$("worldView").hidden){if(now-lastFrame>33){view.draw(runner&&runnerId===selected?w:spectatorCanvas(w,now),now/1000,running&&runnerId===selected?Math.min(1,(now-lastMove)/250):1,chosen);lastFrame=now}if(view.zoom!==lastZoom){lastZoom=view.zoom;text("zoomPercent",Math.round(view.zoom*100)+"%")}}}requestAnimationFrame(animation)}
function tick(){
 if(resetInProgress)return;
 if(!local&&admin()&&control.resetting){void repairReset();syncControls();}
 if(!local&&admin()&&!controlWatch&&Date.now()>watchRetryAt){watchRetryAt=Date.now()+10000;startControlWatch();}
 if(!runner){void autoRecover();return;}
 wakeDailyWait();
 if(!local&&!admin()){dropRunner();return;}
 if(runner.recovery?.kind==="lease"){dropRunner();nextAcquire=Date.now()+10000;return;}
 if(!local&&savePromise&&control.expires&&Date.now()>=control.expires)return;
 if(!local&&navigator.onLine===false){if(!saveRecovery){saveRecovery={state:"recovering",message:"Connection lost. Waiting to reconnect automatically.",until:0};saveRetryAt=0;}syncControls();return;}
 if(saveRecovery){
  if(savePromise)return;
  if(Date.now()<saveRetryAt)return;
  void saveRunner(manualStop||runner.status!=="living").catch(saveFailed);return;
 }
 if(manualStop){if(((!runner.pending&&!runner.scenePending)||runner.status!=="living")&&!savePromise)void saveRunner(true).catch(saveFailed);return;}
 if(!running)return;
 if(runner.status==="living"){
  const target=runner;
  try{const result=target.advance(250,{allowAI:!savePromise});if(result?.catch)result.catch(e=>{if(runner===target)target.recovery=recoveryFor(e,1);});}
  catch(e){if(runner===target)target.recovery=recoveryFor(e,1);}
  lastMove=performance.now();
 }
 if(runner.status!=="living"&&!savePromise){manualStop=true;running=false;releaseWake();void saveRunner(true).then(()=>notice("Kingdom ended. The final story is ready to replay.")).catch(saveFailed);return;}
 const elapsed=performance.now()-lastSave,meta=runnerMeta(runner),changed=lastSavedState!==meta.state+":"+(meta.until||0);
 if(!savePromise&&checkpointDue(runner,elapsed,changed))void saveRunner().catch(saveFailed);
}
function updateCreateForm(){
 text("modeDescription","Five brothers maintain a lost kingdom. Nyra arrives, relationships develop, and royal claims unfold through elections, crises, conflict or peace. The era concludes within your chosen duration.");try{text("runtimeEstimate",humanTime(parseDuration($("duration").value,$("durationUnit").value)));}catch{text("runtimeEstimate","10 min – 365 days");}
 text("engineHint",$("brain").value==="ai"?"Gemini independently plans and voices each resident; contextual rules keep life moving during AI recovery. Unlimited removes Battleworld caps; Google quotas still apply.":"Procedural demo only, no model calls.");
}
function openCreate(){return authGate(()=>{
 if(opsLocked())throw Error("Wait for the current operation to finish.");
 if(control.resetting){show($("adminDialog"));notice("Creation is locked by the interrupted data reset. Use the recovery controls below.");$("resetRecovery").scrollIntoView({block:"nearest",behavior:"smooth"});void repairReset(true);return;}
 if($("adminDialog").open)$("adminDialog").close();text("createNotice","");$("brain").value=local?"demo":"ai";updateCreateForm();show($("createDialog"));syncControls();
})}
async function archiveForReplay(id,signal){
 signal.throwIfAborted();
 // Use the last COMMITTED cutoff. Never pause, save, modify or rerun the world.
 if(local){
  const item=worlds.get(id);if(!item)throw Error("Simulation not found.");
  const all=item.archive.slice(),cutoff=all.at(-1)?.seq||0;verifyArchive(all,cutoff);
  const seqs=selectReplayHighlights(indexHistory(all)).map(e=>e.seq),records=all.filter(e=>seqs.includes(e.seq));
  verifyHighlights(records,seqs,cutoff);return {title:item.world.settings.name,day:all.at(-1).day,cutoff,records};
 }
 const snapshot=await store.get(id);signal.throwIfAborted();
 let replay=snapshot.replay;if(replay?.complete&&replay.records?.length){
  const seqs=replay.records.map(e=>e.seq);verifyHighlights(replay.records,seqs,snapshot.seq);
  return {title:snapshot.settings.name,day:replay.day,cutoff:replay.cutoff,records:replay.records};
 }
 // Older versions kept all highlights private. A signed-in admin may publish
 // the same sanitized key moments once while the kingdom is paused or ended.
 if(admin()&&control.activeId!==id){
  text("replayStatus","Publishing this older kingdom’s saved key events…");
  const privateSnapshot=await store.archiveState(id),cutoff=privateSnapshot.seq;signal.throwIfAborted();let index=privateSnapshot.highlights,all=null;
  if(privateSnapshot.highlightCoverageFrom!==1||!Array.isArray(index)||!index.some(e=>e.type==="founding")||(privateSnapshot.status!=="living"&&!index.some(e=>e.type==="ending"))){all=await store.events(id,cutoff,signal);verifyArchive(all,cutoff);index=indexHistory(all);}
  const seqs=selectReplayHighlights(index.filter(e=>e.seq<=cutoff)).map(e=>e.seq);
  const records=all?all.filter(e=>seqs.includes(e.seq)):await store.highlightEvents(id,seqs,cutoff,signal);
  signal.throwIfAborted();verifyHighlights(records,seqs,cutoff);replay=await store.publishLegacyReplay(id,records,cutoff);
 }
 if(!replay?.records?.length)throw Error("This older kingdom has not published a replay yet. Its administrator can pause it, open Replay once, and make earlier key events available to everyone.");
 verifyHighlights(replay.records,replay.records.map(e=>e.seq),snapshot.seq);
 return {title:snapshot.settings.name,day:replay.day,cutoff:replay.cutoff,records:replay.records,partial:!replay.complete};

}
async function openReplay(id){
 if(opsLocked()||control.resetting)throw Error("Wait for the current operation.");if(!id)return;
 const job={id,controller:new AbortController()},signal=job.controller.signal;replayJob=job;syncControls();renderLibrary();
 replayPlayer.reset();text("replayTitle",byId(id)?.name||"Kingdom");text("replayStatus","Reading saved key events…");$("replayStatus").hidden=false;show($("replayDialog"));
 try{
  const result=await archiveForReplay(id,signal);if(signal.aborted||replayJob!==job||!$("replayDialog").open)return;
  replayPlayer.load(result.records,result.title,result.cutoff,result.day);if(result.partial)text("replaySubtitle",$("replaySubtitle").textContent+" · Earlier history not yet published");
 }catch(e){if(!signal.aborted&&replayJob===job){text("replayStatus","Could not load replay: "+safeErrorMessage(e));$("replayStatus").hidden=false;}}
 finally{if(replayJob===job){replayJob=null;syncControls();libraryKey="";renderLibrary();}}
}
function closeReplay(){
 if(replayJob){replayJob.controller.abort();replayJob=null;}replayPlayer.reset();if($("replayDialog").open)$("replayDialog").close();syncControls();libraryKey="";renderLibrary();
}

button("newSimulation",openCreate);button("emptyCreate",openCreate);button("adminCreate",openCreate);
button("adminToggle",()=>{afterLogin=null;text("notice",brokenConfig?"Complete every Firebase configuration field in firebase.js.":local?"Local demo — changes are not synchronized.":"");show($("adminDialog"));syncControls()});
button("closeAdmin",()=>{$("adminDialog").close();afterLogin=null});button("closeCreate",()=>$("createDialog").close());
button("closeReplay",closeReplay);$("replayDialog").addEventListener("cancel",e=>{e.preventDefault();closeReplay()});
button("dismissToast",()=>$("toast").hidden=true);button("zoomIn",()=>view.changeZoom(1.25));button("zoomOut",()=>view.changeZoom(.8));button("reset",()=>{view.reset();text("cameraState","Full castle")});button("focus",()=>focusResident(current()?.activeSpeech?.actor||chosen));button("locateResident",()=>focusResident(chosen));
button("follow",()=>{followSpeaker=!followSpeaker;followedActor=null;$("follow").setAttribute("aria-pressed",String(followSpeaker));if(!followSpeaker)text("cameraState","Manual camera");});
button("fullscreen",async()=>{if(document.fullscreenElement)await document.exitFullscreen();else if(mapPanel.requestFullscreen)await mapPanel.requestFullscreen();else notice("Fullscreen is unavailable on this browser. Use the zoom controls.")});
button("run",resume);button("adminRun",resume);button("pause",pause);button("adminPause",pause);
button("budgetApply",()=>exclusive(async()=>{if(!admin()||!selected)return;const value=parseBudget($("budgetEdit").value);if(runnerId===selected&&runner){runner.settings.budget=value;if(value===0){runner.nextRegular=runner.nextBrain=runner.nextSocial=runner.tick;}await saveRunner();$("budgetEdit").value=formatBudget(value);notice("Budget updated.");return;}if(local){worlds.get(selected).world.settings.budget=value;localList();display=worlds.get(selected).world.publicSnapshot();}else{await store.setBudget(selected,value);display=await store.get(selected);}renderKey="";$("budgetEdit").value=formatBudget(value);notice("Budget updated.");}));
$("projectBudget").addEventListener("input",()=>{projectBudgetDirty=true;});
button("projectBudgetApply",()=>exclusive(async()=>{
 if(!admin()||local)return;const value=parseBudget($("projectBudget").value);
 await store.setProjectLimit(value);control={...control,dailyLimit:value};projectBudgetDirty=false;wakeDailyWait();syncControls();
 notice(value===0?"Project daily cap removed. Firebase/Gemini provider quotas still apply.":"Project daily AI budget changed to "+value+".");
}));
button("unlimitedAI",()=>exclusive(async()=>{
 if(!admin()||!selected||control.resetting)return;
 if(!local){await store.setProjectLimit(0);control={...control,dailyLimit:0};projectBudgetDirty=false;wakeDailyWait();}
 if(runnerId===selected&&runner){runner.settings.budget=0;runner.nextRegular=runner.nextBrain=runner.nextSocial=runner.tick;await saveRunner();}
 else if(local){const w=worlds.get(selected).world;w.settings.budget=0;w.nextRegular=w.nextBrain=w.nextSocial=w.tick;localList();display=w.publicSnapshot();}
 else{await store.setBudget(selected,0);display=await store.get(selected);}
 $("budgetEdit").value="Unlimited";$("projectBudget").value="Unlimited";renderKey=libraryKey="";
 notice("Battleworld AI caps removed. Provider quotas still apply.");
}));
button("retryResetCheck",()=>repairReset(true));
$("cancelResetConfirmation").addEventListener("input",syncControls);
button("cancelReset",()=>exclusive(async()=>{
 if(!admin()||local)return;
 await store.cancelReset($("cancelResetConfirmation").value);
 control={...control,resetting:false,activeId:"",owner:"",expires:0,resetOwner:"",resetExpires:0};repairNote="";$("cancelResetConfirmation").value="";
 text("resetStatus","Interrupted reset cancelled. Remaining records were not deleted. Already-deleted records cannot be restored.");
 notice("Reset lock cancelled. You can create a new kingdom.");
}));
button("testAI",()=>exclusive(async()=>{if(!local&&admin())notice(await store.testAI());}));
$("resetConfirmation").addEventListener("input",syncControls);
button("resetData",()=>exclusive(async()=>{
 if(!admin()||local||$("resetConfirmation").value!=="DELETE ALL SIMULATIONS")return;
 resetInProgress=true;text("resetStatus","Stopping simulation and deleting saved data…");
 if(runner){manualStop=true;running=false;releaseWake();while(runner?.pending||runner?.scenePending)await sleep(100);if(savePromise)try{await savePromise}catch{}}
 try{
  const deleted=await store.resetAll($("resetConfirmation").value,n=>text("resetStatus","Deleting saved records… "+n));
  dropRunner();control={...control,resetting:false,activeId:"",owner:"",expires:0};liveItems=[];olderItems=[];cursor=null;olderCursor=undefined;clearSelection();$("resetConfirmation").value="";text("resetStatus","Reset complete. Create a new kingdom.");notice("All saved kingdoms and event archives deleted ("+deleted+" records).");
 }catch(e){text("resetStatus",safeErrorMessage(e));throw e;}finally{resetInProgress=false;render();renderLibrary();}
}));
button("eventSend",()=>{if(running&&admin()&&runnerId===selected){runner.event($("eventType").value,$("eventText").value);$("eventText").value="";notice("World event introduced.")}});
button("customSend",()=>{if(running&&admin()&&runnerId===selected&&$("eventText").value.trim()){runner.event("custom",$("eventText").value);$("eventText").value="";notice("World event introduced.")}});
button("replay",()=>openReplay(selected));button("finalReplay",()=>openReplay(selected));
button("historyAll",()=>{historyFilter="all";$("historyAll").classList.add("active");$("historySpeech").classList.remove("active");$("historyAll").setAttribute("aria-pressed","true");$("historySpeech").setAttribute("aria-pressed","false");historyKey=renderKey="";render()});
button("historySpeech",()=>{historyFilter="speech";$("historySpeech").classList.add("active");$("historyAll").classList.remove("active");$("historySpeech").setAttribute("aria-pressed","true");$("historyAll").setAttribute("aria-pressed","false");historyKey=renderKey="";render()});
$("search").addEventListener("input",()=>{libraryKey="";renderLibrary()});
button("loadOlder",()=>exclusive(async()=>{const next=olderCursor===undefined?cursor:olderCursor;if(!next)return;const page=await store.older(next);olderItems.push(...page.items);olderCursor=page.cursor;libraryKey="";renderLibrary()}));
$("loginForm").addEventListener("submit",e=>{e.preventDefault();void perform(async()=>{if(!store)throw Error("Firebase is not connected.");try{await store.login($("email").value,$("password").value);if(!store.admin){await store.logout();throw Error("This account is not the administrator.")}notice("Administrator authenticated.");syncControls();libraryKey="";renderLibrary();const next=afterLogin;afterLogin=null;if(next){$("adminDialog").close();await next()}}finally{$("password").value=""}})});
button("logout",()=>exclusive(async()=>{if(runner)await pauseRunner();await store.logout();$("resetConfirmation").value="";text("resetStatus","");notice("Signed out.")}));
$("createForm").addEventListener("submit",e=>{e.preventDefault();void perform(()=>create({name:$("name").value,mode:$("mode").value,durationMinutes:parseDuration($("duration").value,$("durationUnit").value),brain:$("brain").value,budget:parseBudget($("budget").value)}))});
for(const id of ["duration","durationUnit","mode","brain"])$(id).addEventListener("change",updateCreateForm);
$("duration").addEventListener("input",updateCreateForm);
window.addEventListener("beforeunload",e=>{if(runner&&(running||runner.outbox.length)){e.preventDefault();e.returnValue=""}});
function startControlWatch(){
 if(local||!admin()||controlWatch)return;
 try{controlWatch=store.watchControl(c=>{
  const wasReset=control.resetting;control=c;
  if(!c.resetting||!wasReset){repairNote="";repairNext=0;}
  wakeDailyWait();
  if(runner&&!local&&(c.resetting||c.activeId!==runnerId||c.owner!==store.token||Number(c.epoch)!==fence)){dropRunner();}
  if(c.resetting&&!resetInProgress)text("resetStatus",resetMessage());
  renderKey=libraryKey="";syncControls();render();
  void autoRecover();void repairReset();
 },e=>{controlWatch?.();controlWatch=null;watchRetryAt=Date.now()+30000;notice(safeErrorMessage(e),"error");});}
 catch(e){controlWatch=null;watchRetryAt=Date.now()+30000;notice(safeErrorMessage(e),"error");}
}
async function init(){
 if(brokenConfig){setConnection("Configuration incomplete","error");notice("Complete existing Firebase configuration values. No live requests have been made.","error");render();syncControls();return}
 if(local){setConnection("Local demo · not synced","demo");$("brain").value="demo";await create({name:"The last kingdom",brain:"demo",days:7,witchDay:1});$("toast").hidden=true;return}
 try{store=await connect();setConnection("Firebase initialized · synchronizing","pending");store.watchAuth(()=>{if(store.admin){startControlWatch();}else{controlWatch?.();controlWatch=null;control={};repairNote="";repairNext=0;projectBudgetDirty=false;if(runner)dropRunner();}libraryKey=renderKey="";syncControls();renderLibrary()});store.list((items,next,fromCache)=>{setConnection(fromCache?"Waiting for Firebase sync":"Firebase connected",fromCache?"pending":"online");setList(items,next);},e=>{setConnection("Connection error","error");report(e)});syncControls();render()}catch(e){setConnection("Configuration error","error");report(e);syncControls();render()}
}
setInterval(tick,250);requestAnimationFrame(animation);void perform(init);
