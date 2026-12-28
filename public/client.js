import {indexHistory} from "./story.js?v=10.8";
import {publicReplayRecord} from "./public-replay.js?v=10.8";
// Existing firebase.js is the sole source of public Firebase identifiers.
// This module intentionally has no direct Gemini key or external runner URL.
import {CONFIG} from './firebase.js';
import {World,PEOPLE} from './environment.js?v=10.8';
import {makeBrain,RecoveryError,classify,nextUTC} from './decision.js?v=10.8';
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
const LEASE=120000, DEFAULT_DAILY=0, RESERVED='battleworld-internal-control-v9';
const epoch=c=>Number(c?.epoch)||0;
export const maxBudget=n=>Number.isSafeInteger(Number(n))&&Number(n)>=0?Number(n):0;
export const projectLimit=c=>Number.isSafeInteger(c?.dailyLimit)&&c.dailyLimit>=0?c.dailyLimit:DEFAULT_DAILY;
export const formatBudget=n=>maxBudget(n)===0?"Unlimited":String(maxBudget(n));
export const parseBudget=n=>{const raw=String(n).trim();if(/^unlimited$/i.test(raw)||raw==="0")return 0;if(!/^[1-9]\d*$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Error("Enter Unlimited or a positive whole number.");return Number(raw);};
export const projectCount=(c,now=Date.now())=>c?.aiDay===new Date(now).toISOString().slice(0,10)?Math.max(0,Number(c.aiCount)||0):0;
export const hasDailyRoom=(c,now=Date.now())=>projectLimit(c)===0||projectCount(c,now)<projectLimit(c);
export const isDailyWait=r=>r?.kind==='quota'&&(r.reason==='project-daily'||/^Battleworld daily safety limit reached/i.test(r.message||''));
export const removedMinuteWait=r=>r?.kind==='quota'&&(r.reason==='project-minute'||/^Battleworld short-term request limit/i.test(r.message||''));
export const expiredReset=(c,now=Date.now())=>!!c?.resetting&&(!c.resetOwner||Number(c.resetExpires||0)<=now);
const freshLogin=async user=>{const result=await user.getIdTokenResult(),authTime=Number(result.claims.auth_time);if(!Number.isFinite(authTime)||Date.now()/1000-authTime>900||authTime>Date.now()/1000+60)throw Error('Sign out and sign in again before changing a reset.');};

export const configured=()=>Boolean(CONFIG.firebaseConfig?.apiKey&&CONFIG.firebaseConfig.authDomain&&CONFIG.firebaseConfig.projectId&&CONFIG.firebaseConfig.appId&&CONFIG.recaptchaSiteKey&&CONFIG.adminUid);
export const partiallyConfigured=()=>Boolean(Object.values(CONFIG.firebaseConfig||{}).some(Boolean)||CONFIG.recaptchaSiteKey||CONFIG.adminUid);
export const safeErrorMessage=e=>e instanceof RecoveryError?e.message:e?.code?classify(e,'Firebase request').message:String(e?.message||e||'Unexpected error.').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,240);
const leaseError=()=>new RecoveryError('lease','Another administrator tab controls this kingdom, or the previous lease has not expired.');
const ensureReady=c=>{if(c?.resetting)throw new RecoveryError('configuration','Data reset is incomplete. Finish the reset before running kingdoms.');};
export function runnerMeta(w,override=null,now=Date.now()){
 if(override)return override;
 if(w.status!=='living')return {state:w.status,message:'Kingdom ended.',until:0,leaseExpires:0};
 const active=r=>r&&(r.kind==='lease'||Number(r.until)>now);
 const recoveries=[['AI',w.recovery],['Conversation',w.sceneRecovery],['Planning',w.decisionRecovery]].filter(([,r])=>active(r));
 if(recoveries.length){const [lane,r]=recoveries[0];return {state:'running',aiState:r.kind==='quota'?'quota':'recovering',message:'Castle running · local fallback (not Gemini). '+lane+': '+r.message+(r.kind==='lease'?'':' Automatic retry scheduled.'),until:r.until||0,leaseExpires:now+LEASE};}
 if(w.settings.brain==='ai'&&w.settings.budget>0&&w.calls.count>=w.settings.budget)return {state:'running',aiState:'quota',message:'Simulated-day AI budget used. Rules-based dialogue, tasks and the clock continue; new AI decisions return next simulated day.',until:0,leaseExpires:now+LEASE};
 return {state:'running',aiState:w.pending||w.scenePending?'thinking':'ready',message:w.settings.brain==='demo'?'Rules demo running (no external AI).':w.scenePending?'Castle running · an individual resident is generating a fresh reply.':w.pending?'Castle running · '+(PEOPLE.find(p=>p.id===w.pendingActor)?.short||'Resident')+' is thinking in the background.':(w.dialogueStats?.ai?'Castle running · Gemini dialogue and resident routines.':'Castle running · waiting for first accepted Gemini dialogue.'),until:0,leaseExpires:now+LEASE};
}
export function checkpointDue(w,elapsed,changed){
 const long=(w.settings?.durationMinutes||0)>=120;
 const critical=w.outbox?.some(e=>["relationship","coronation","death","ending","arrival","god","collapse","risk"].includes(e.type));
 return elapsed>=(long?55000:30000)||critical&&elapsed>=8000||w.outbox?.length&&elapsed>=(long?40000:15000)||changed&&elapsed>=8000||w.outbox?.length>=100;
}
export async function connect(){
 let timer;const imports=Promise.all(['app','auth','firestore','app-check'].map(name=>import(SDK+'firebase-'+name+'.js')));
 const [app,auth,db,check]=await Promise.race([imports,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Firebase libraries did not load. Check your connection and refresh.')),25000)})]).finally(()=>clearTimeout(timer));
 const instance=app.initializeApp(CONFIG.firebaseConfig);
 const appCheck=check.initializeAppCheck(instance,{provider:new check.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey),isTokenAutoRefreshEnabled:true});
 const authentication=auth.initializeAuth(instance,{persistence:auth.inMemoryPersistence});
 // AI Logic is optional for the story runner. Load it lazily, separately from Firestore.
 return new Store(db,auth,authentication,db.getFirestore(instance),null,null,check,appCheck,instance);
}
export class Store{
 constructor(db,auth,authentication,firestore,ai,logic,check,appCheck,instance){Object.assign(this,{db,auth,authentication,firestore,ai,logic,check,appCheck,instance});this.aiLoading=null;this.aiLoads=0;this.token=crypto.randomUUID();this.lastAuthRefresh=0;this.authRefresh=null;}
 get admin(){return Boolean(CONFIG.adminUid)&&this.authentication.currentUser?.uid===CONFIG.adminUid;}
 assertAdmin(){if(!this.admin)throw new RecoveryError('configuration','Administrator authentication required.');}
 watchAuth(fn){return this.auth.onAuthStateChanged(this.authentication,fn)}
 async login(email,password){await this.auth.signInWithEmailAndPassword(this.authentication,email,password);if(!this.admin){await this.logout();throw Error('This account is not the administrator.');}}
 logout(){return this.auth.signOut(this.authentication)}
 ref(id){return this.db.doc(this.firestore,'simulations',id)}
 privateRef(id){return this.db.doc(this.firestore,'simulations',id,'state','private')}
 controlRef(){return this.privateRef(RESERVED)}
 eventRef(id,n){return this.db.doc(this.firestore,'simulations',id,'events',String(n).padStart(10,'0'))}
 list(fn,fail){const d=this.db;return d.onSnapshot(d.query(d.collection(this.firestore,'simulations'),d.orderBy('updatedAt','desc'),d.limit(40)),{includeMetadataChanges:true},s=>fn(s.docs.map(x=>({id:x.id,...x.data()})).filter(x=>x.id!==RESERVED),s.size===40?s.docs.at(-1):null,s.metadata.fromCache),fail);}
 async older(cursor){const d=this.db,s=await d.getDocsFromServer(d.query(d.collection(this.firestore,'simulations'),d.orderBy('updatedAt','desc'),d.startAfter(cursor),d.limit(40)));return {items:s.docs.map(x=>({id:x.id,...x.data()})).filter(x=>x.id!==RESERVED),cursor:s.size===40?s.docs.at(-1):null};}
 async get(id){const s=await this.db.getDocFromServer(this.ref(id));if(!s.exists())throw Error('Simulation not found.');return JSON.parse(s.data().snapshot);}
 watch(id,fn,fail){return this.db.onSnapshot(this.ref(id),s=>{const data=s.exists()?s.data():null;fn(data?JSON.parse(data.snapshot):null,data?.updatedAt?.toMillis?.()||null);},fail);}
 watchControl(fn,fail){this.assertAdmin();return this.db.onSnapshot(this.controlRef(),s=>fn(s.data()||{}),fail);}
 publicData(w,meta){return {name:w.settings.name,mode:w.settings.mode,status:w.status,snapshot:JSON.stringify({...w.publicSnapshot(),runner:meta}),updatedAt:this.db.serverTimestamp()};}
 privateData(w,owner,expires){return {snapshot:JSON.stringify(w.snapshot()),lease:owner,expires};}
 owns(c,id,fence){if(c.resetting||c.activeId!==id||c.owner!==this.token||epoch(c)!==fence)throw leaseError();}
 async create(w){
  this.assertAdmin();w.settings.budget=maxBudget(w.settings.budget);const d=this.db,r=d.doc(d.collection(this.firestore,'simulations')),id=r.id;
  try{await d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(this.controlRef())).data()||{};ensureReady(c);tx.set(r,this.publicData(w,{state:'paused',message:'Ready to run.',until:0,leaseExpires:0}));tx.set(this.privateRef(id),this.privateData(w,'',0));for(const e of w.outbox)tx.set(this.eventRef(id,e.seq),{...e,frame:JSON.stringify(e.frame)});});}
  catch(e){if(/permission.?denied|403|unauthenticated/i.test(String(e?.code||'')+' '+String(e?.message||'')))throw new RecoveryError('configuration','Creation denied by Firebase. The deployed Spark rules must allow this exact administrator UID to create simulation, private state and event documents. Check App Check as well.');throw e;}
  w.outbox=[];return id;
 }
 async acquire(id,manual=false){
  this.assertAdmin();if(!id||id===RESERVED)throw Error('Invalid simulation.');
  const d=this.db;
  return d.runTransaction(this.firestore,async tx=>{
   const [cs,ps,ss]=await Promise.all([tx.get(this.controlRef()),tx.get(this.ref(id)),tx.get(this.privateRef(id))]);
   const c=cs.data()||{},p=ps.data(),state=ss.data();ensureReady(c);
   if(!p||!state)throw new RecoveryError('configuration','Simulation not found.');
   if(c.activeId&&c.activeId!==id)throw new RecoveryError('configuration','Another kingdom is active. Pause it before starting this one.');
   if(!manual&&c.activeId!==id)throw leaseError();
   const now=Date.now();if(c.owner&&c.owner!==this.token&&c.expires>now||state.lease&&state.lease!==this.token&&state.expires>now)throw leaseError();
   const w=World.restore(JSON.parse(state.snapshot));if(w.status!=='living')throw new RecoveryError('configuration','This kingdom has ended.');
   w.settings.budget=maxBudget(w.settings.budget);if(manual||removedMinuteWait(w.recovery)||isDailyWait(w.recovery)&&hasDailyRoom(c)){w.recovery=null;w.error='';w.failureStreak=0;if(manual){w.sceneRecovery=null;w.decisionRecovery=null;w.sceneFailures=w.decisionFailures=0;}}
   const fence=epoch(c)+1,expires=now+LEASE;
   tx.set(this.controlRef(),{activeId:id,owner:this.token,expires,epoch:fence},{merge:true});tx.set(this.privateRef(id),this.privateData(w,this.token,expires));tx.set(this.ref(id),this.publicData(w,runnerMeta(w)));
   return {state:w.snapshot(),fence};
  });
 }
 async save(id,w,fence,release=false,override=null){
  this.assertAdmin();
  const d=this.db,events=w.outbox.slice(),state=JSON.stringify(w.snapshot()),meta=release?{state:w.status==='living'?'paused':w.status,message:w.status==='living'?'Manually paused.':'Kingdom ended.',until:0,leaseExpires:0}:runnerMeta(w,override),pub=this.publicData(w,meta);
  // Keep each transaction below Firestore's write limit and a bounded byte budget.
  // Earlier chunks are not exposed through the current public snapshot's cutoff.
  // Replay can safely overwrite their sequence IDs if interrupted.
  const batches=[];let chunk=[],bytes=0;
  for(const e of events){const size=JSON.stringify(e).length*3;
   if(chunk.length&&(chunk.length>=180||bytes+size>3000000)){batches.push(chunk);chunk=[];bytes=0;}
   chunk.push(e);bytes+=size;
  }batches.push(chunk);
  for(let i=0;i<batches.length;i++){
   const last=i===batches.length-1,part=batches[i];
   await d.runTransaction(this.firestore,async tx=>{
    const [cs,ss]=await Promise.all([tx.get(this.controlRef()),tx.get(this.privateRef(id))]);const c=cs.data()||{};this.owns(c,id,fence);if(ss.data()?.lease!==this.token)throw leaseError();
    const expires=last&&release?0:Date.now()+LEASE;
    tx.set(this.controlRef(),last&&release?{activeId:'',owner:'',expires:0,epoch:epoch(c)+1}:{expires},{merge:true});
    if(last){tx.set(this.privateRef(id),{snapshot:state,lease:release?'':this.token,expires});tx.set(this.ref(id),pub);}
    else tx.set(this.privateRef(id),{expires},{merge:true});
    for(const e of part)tx.set(this.eventRef(id,e.seq),{...e,frame:JSON.stringify(e.frame)});
   });
  }
  w.outbox.splice(0,events.length);return meta;
 }
 async pauseRemote(id){
  this.assertAdmin();const d=this.db;await d.runTransaction(this.firestore,async tx=>{
   const [cs,ps,ss]=await Promise.all([tx.get(this.controlRef()),tx.get(this.ref(id)),tx.get(this.privateRef(id))]);const c=cs.data()||{};ensureReady(c);if(c.activeId!==id)return;
   tx.set(this.controlRef(),{activeId:'',owner:'',expires:0,epoch:epoch(c)+1},{merge:true});
   if(ss.exists())tx.update(this.privateRef(id),{lease:'',expires:0});if(ps.exists()){const p=ps.data(),w=JSON.parse(p.snapshot);w.runner={state:'paused',message:'Manually paused by administrator.',until:0,leaseExpires:0};tx.set(this.ref(id),{name:p.name,mode:p.mode,status:p.status,snapshot:JSON.stringify(w),updatedAt:d.serverTimestamp()});}
  });
 }
 async setBudget(id,value){
  this.assertAdmin();const d=this.db;await d.runTransaction(this.firestore,async tx=>{
   const [cs,ss,ps]=await Promise.all([tx.get(this.controlRef()),tx.get(this.privateRef(id)),tx.get(this.ref(id))]);const c=cs.data()||{};ensureReady(c);if(c.activeId===id)throw Error('Change the budget from the active runner tab, or pause first.');if(!ss.exists()||!ps.exists())throw Error('Simulation not found.');
   const w=World.restore(JSON.parse(ss.data().snapshot));w.settings.budget=maxBudget(value);if(w.settings.budget===0){w.nextRegular=w.tick;w.nextBrain=w.tick;w.nextSocial=w.tick;}tx.set(this.privateRef(id),this.privateData(w,'',0));tx.set(this.ref(id),this.publicData(w,{state:'paused',message:'Manually paused.',until:0,leaseExpires:0}));
  });
 }
 async reserveAI(id,fence,diagnostic=false){
  this.assertAdmin();const d=this.db;await d.runTransaction(this.firestore,async tx=>{
   const c=(await tx.get(this.controlRef())).data()||{};ensureReady(c);if(!diagnostic)this.owns(c,id,fence);
   const now=Date.now(),day=new Date(now).toISOString().slice(0,10),count=c.aiDay===day?Number(c.aiCount)||0:0;
   const cap=projectLimit(c);if(cap>0&&count>=cap)throw new RecoveryError('quota','Battleworld daily safety limit reached ('+cap+'). Automatically retrying after the next UTC day, or when you raise the daily limit.',nextUTC(now),'project-daily');
   if(diagnostic&&now-(c.lastDiagnostic||0)<60000)throw new RecoveryError('quota','Wait one minute before another connection test.',c.lastDiagnostic+60000);
   tx.set(this.controlRef(),{aiDay:day,aiCount:count+1,...(diagnostic?{lastDiagnostic:now}:{expires:now+LEASE})},{merge:true});
  });
 }
 // Refresh SDK-managed tokens on authorization failures, without disabling any
 // security enforcement or ever exposing token material.
 async refreshCredentials(){
  this.assertAdmin();
  if(this.authRefresh)return this.authRefresh;
  if(Date.now()-this.lastAuthRefresh<60000)return;
  this.lastAuthRefresh=Date.now();
  this.authRefresh=Promise.allSettled([this.authentication.currentUser.getIdToken(true),this.check.getToken(this.appCheck,true)]).finally(()=>{this.authRefresh=null});
  return this.authRefresh;
 }
 async ensureAI(){
  if(this.ai&&this.logic)return;
  if(this.aiLoading)return this.aiLoading;
  const attempt=this.aiLoads++,url=SDK+'firebase-ai.js'+(attempt?'?retry='+Date.now():'');
  let timer;
  this.aiLoading=(async()=>{
   const mod=await Promise.race([import(url),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Firebase AI SDK timed out')),25000)})]).finally(()=>clearTimeout(timer));
   const logic=mod.getAI(this.instance,{backend:new mod.GoogleAIBackend(),useLimitedUseAppCheckTokens:CONFIG.replayProtection!==false});
   this.ai=mod;this.logic=logic;
  })().finally(()=>{this.aiLoading=null});
  return this.aiLoading;
 }
 brain(id,fence,w){
  let delegate=null;
  return {decide:async(profile,obs)=>{
   await this.ensureAI();
   delegate??=makeBrain(this.ai,this.logic,CONFIG.model||'gemini-3.5-flash-lite',()=>this.reserveAI(id,fence),()=>this.assertAdmin(),w,()=>this.refreshCredentials());
   return delegate.decide(profile,obs);
  }};
 }
 async testAI(){
  this.assertAdmin();await this.check.getToken(this.appCheck,true);await this.ensureAI();
  const probe={calls:{count:0},settings:{budget:1}},brain=makeBrain(this.ai,this.logic,CONFIG.model||'gemini-3.5-flash-lite',()=>this.reserveAI(null,null,true),()=>this.assertAdmin(),probe);
  const result=await brain.decide(PEOPLE[0],{purpose:'conversation',self:{id:PEOPLE[0].id,hunger:15,energy:90},world:{food:20},people:[{id:'jeeva',name:'Jeeva'}],meeting:{topic:'A plan for tomorrow',joined:['hari','jeeva'],turns:[{actor:'jeeva',text:'The garden has spare crops. What should we do with them?'}]}});if(!result.say)throw Error('Gemini responded but did not return a spoken line.');return 'Gemini conversation test passed: '+result.say;
 }
 async setProjectLimit(value){
  this.assertAdmin();if(!Number.isSafeInteger(value)||value<0)throw Error('Enter Unlimited or a positive whole number.');
  const d=this.db;await d.runTransaction(this.firestore,async tx=>{await tx.get(this.controlRef());tx.set(this.controlRef(),{dailyLimit:value},{merge:true});});return value;
 }
 // Only clear an abandoned lock automatically when the SERVER confirms no saved roots.
 // Never delete any records as part of lock recovery.
 async recoverEmptyReset(){
  this.assertAdmin();const d=this.db,ref=this.controlRef(),before=(await d.getDocFromServer(ref)).data()||{};
  if(!before.resetting)return {state:'clear'};
  if(!expiredReset(before))return {state:'busy',until:before.resetExpires};
  const roots=await d.getDocsFromServer(d.query(d.collection(this.firestore,'simulations'),d.limit(1)));
  if(!roots.empty)return {state:'remaining'};
  return d.runTransaction(this.firestore,async tx=>{
   const c=(await tx.get(ref)).data()||{};
   if(!c.resetting)return {state:'clear'};
   if(epoch(c)!==epoch(before)||c.resetOwner!==before.resetOwner||!expiredReset(c))return {state:'busy',until:c.resetExpires};
   tx.set(ref,{resetting:false,resetOwner:'',resetExpires:0,activeId:'',owner:'',expires:0,epoch:epoch(c)+1,lastResetAt:Date.now()},{merge:true});
   return {state:'recovered'};
  });
 }
 // Explicit non-destructive escape if some records remain from a partial reset.
 async cancelReset(confirmation){
  this.assertAdmin();if(confirmation!=='STOP RESET')throw Error('Type STOP RESET exactly.');
  await freshLogin(this.authentication.currentUser);
  const d=this.db,ref=this.controlRef();
  return d.runTransaction(this.firestore,async tx=>{
   const c=(await tx.get(ref)).data()||{};
   if(!c.resetting)return false;
   if(!expiredReset(c))throw new RecoveryError('configuration','A reset still holds a live lease. Wait up to two minutes before cancelling.');
   tx.set(ref,{resetting:false,resetOwner:'',resetExpires:0,activeId:'',owner:'',expires:0,epoch:epoch(c)+1,lastResetCancelledAt:Date.now()},{merge:true});return true;
  });
 }
 async resetAll(confirmation,onProgress=()=>{}){
  this.assertAdmin();if(confirmation!=='DELETE ALL SIMULATIONS')throw Error('Type DELETE ALL SIMULATIONS exactly.');
  await freshLogin(this.authentication.currentUser);
  const d=this.db,control=this.controlRef(),owner=crypto.randomUUID();
  await d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(control)).data()||{};if(c.resetting&&c.resetOwner&&c.resetExpires>Date.now())throw leaseError();tx.set(control,{activeId:'',owner:'',expires:0,epoch:epoch(c)+1,resetting:true,resetOwner:owner,resetExpires:Date.now()+LEASE},{merge:true});});
  let deleted=0;
  const guarded=async fn=>d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(control)).data()||{};if(!c.resetting||c.resetOwner!==owner)throw leaseError();await fn(tx);tx.set(control,{resetExpires:Date.now()+LEASE},{merge:true});});
  try{
   while(true){
    const roots=(await d.getDocsFromServer(d.query(d.collection(this.firestore,'simulations'),d.limit(40)))).docs.filter(x=>x.id!==RESERVED);
    if(!roots.length)break;
    for(const root of roots){
     while(true){
      const events=(await d.getDocsFromServer(d.query(d.collection(this.firestore,'simulations',root.id,'events'),d.limit(200)))).docs;
      if(!events.length)break;
      await guarded(async tx=>{for(const e of events)tx.delete(e.ref);});deleted+=events.length;onProgress(deleted);
     }
     await guarded(async tx=>{tx.delete(this.privateRef(root.id));tx.delete(root.ref);});deleted++;onProgress(deleted);
    }
   }
   await d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(control)).data()||{};if(c.resetOwner!==owner)throw leaseError();tx.set(control,{resetting:false,resetOwner:'',resetExpires:0,activeId:'',owner:'',expires:0,lastResetAt:Date.now()},{merge:true});});
   return deleted;
  }catch(e){
   try{await d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(control)).data()||{};if(c.resetOwner===owner)tx.set(control,{resetOwner:'',resetExpires:0},{merge:true});});}catch{}
   throw new RecoveryError('configuration','Reset incomplete. New runs are locked; retry after connection returns or the two-minute reset lease expires. '+safeErrorMessage(e));
  }
 }
 // A legacy replay may be published by the admin once. No new collection,
 // public permissions or direct event-document access for visitors.
 async publishLegacyReplay(id,records,cutoff){
  this.assertAdmin();const d=this.db;
  return d.runTransaction(this.firestore,async tx=>{
   const [cs,ps,ss]=await Promise.all([tx.get(this.controlRef()),tx.get(this.ref(id)),tx.get(this.privateRef(id))]);
   const control=cs.data()||{},p=ps.data(),state=ss.data();ensureReady(control);
   if(control.activeId===id)throw Error("Pause this older kingdom before publishing its earlier replay.");
   if(!p||!state)throw Error("Simulation not found.");
   const snapshot=JSON.parse(p.snapshot),priv=JSON.parse(state.snapshot);
   if(snapshot.seq!==cutoff||priv.seq!==cutoff)throw Error("The saved kingdom changed. Reopen replay and try again.");
   const clean=records.map(publicReplayRecord).filter(Boolean).slice(0,32);
   if(!clean.length||clean.some(e=>e.seq>cutoff))throw Error("No valid historical replay events.");
   priv.replayBuffer=clean;if(!Array.isArray(priv.highlights)||!priv.highlights.some(e=>e.type==="founding")){priv.highlights=indexHistory(clean);priv.highlightCoverageFrom=1;}const replay={version:1,cutoff,day:snapshot.day,complete:clean.some(e=>e.type==="founding")&&(snapshot.status==="living"||clean.some(e=>e.type==="ending")),records:clean};
   tx.set(this.privateRef(id),{...state,snapshot:JSON.stringify(priv)});
   tx.set(this.ref(id),{name:p.name,mode:p.mode,status:p.status,snapshot:JSON.stringify({...snapshot,replay}),updatedAt:d.serverTimestamp()});
   return replay;
  });
 }
 async archiveState(id){
  this.assertAdmin();const doc=await this.db.getDocFromServer(this.privateRef(id));if(!doc.exists())throw Error("Saved simulation state not found.");return JSON.parse(doc.data().snapshot);
 }
 async highlightEvents(id,seqs,cutoff,signal){
  this.assertAdmin();if(!Array.isArray(seqs)||seqs.length>32||!seqs.length||seqs.some(n=>!Number.isSafeInteger(n)||n<1||n>cutoff))throw Error("Invalid highlight index.");
  const out=[];for(let i=0;i<seqs.length;i+=6){signal?.throwIfAborted();const batch=await Promise.all(seqs.slice(i,i+6).map(async seq=>{const doc=await this.db.getDocFromServer(this.eventRef(id,seq));if(!doc.exists())throw Error("A saved key event is missing. The replay is incomplete.");const e=doc.data();if(e.seq!==seq)throw Error("A saved key event has an invalid sequence.");return {...e,frame:JSON.parse(e.frame)};}));out.push(...batch);}
  signal?.throwIfAborted();return out;
 }
 async events(id,cutoff,signal){
  this.assertAdmin();const d=this.db,ref=d.collection(this.firestore,'simulations',id,'events'),out=[];let last=null;
  while(true){signal?.throwIfAborted();const clauses=[...(Number.isFinite(cutoff)?[d.where('seq','<=',cutoff)]:[]),d.orderBy('seq'),...(last?[d.startAfter(last)]:[]),d.limit(250)],s=await d.getDocsFromServer(d.query(ref,...clauses));signal?.throwIfAborted();for(const x of s.docs){const e=x.data();out.push({...e,frame:JSON.parse(e.frame)});}if(s.size<250)break;last=s.docs.at(-1);}
  return out;
 }
}
