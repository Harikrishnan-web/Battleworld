// Existing firebase.js is the sole source of public Firebase identifiers.
// This module intentionally has no direct Gemini key or external runner URL.
import {CONFIG} from './firebase.js';
import {World,PEOPLE} from './environment.js';
import {makeBrain,RecoveryError,classify,nextUTC} from './decision.js';
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
const LEASE=120000, DAILY=60, MINUTE=6, RESERVED='battleworld-internal-control-v9';
const epoch=c=>Number(c?.epoch)||0;
const maxBudget=n=>Math.max(10,Math.min(150,Math.round(Number(n)||50)));
export const configured=()=>Boolean(CONFIG.firebaseConfig?.apiKey&&CONFIG.firebaseConfig.authDomain&&CONFIG.firebaseConfig.projectId&&CONFIG.firebaseConfig.appId&&CONFIG.recaptchaSiteKey&&CONFIG.adminUid);
export const partiallyConfigured=()=>Boolean(Object.values(CONFIG.firebaseConfig||{}).some(Boolean)||CONFIG.recaptchaSiteKey||CONFIG.adminUid);
export const safeErrorMessage=e=>e instanceof RecoveryError?e.message:e?.code?classify(e,'Firebase request').message:String(e?.message||e||'Unexpected error.').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,240);
const leaseError=()=>new RecoveryError('lease','Another administrator tab controls this kingdom, or the previous lease has not expired.');
const ensureReady=c=>{if(c?.resetting)throw new RecoveryError('configuration','Data reset is incomplete. Finish the reset before running kingdoms.');};
export function runnerMeta(w,override=null,now=Date.now()){
 if(override)return override;
 if(w.status!=='living')return {state:w.status,message:'Kingdom ended.',until:0,leaseExpires:0};
 if(w.recovery){const state=w.recovery.kind==='configuration'?'blocked':w.recovery.kind;return {state,message:w.recovery.message,until:w.recovery.until||0,leaseExpires:now+LEASE};}
 if(w.settings.brain==='ai'&&w.calls.count>=w.settings.budget)return {state:'quota',message:'Simulated-day budget used. Existing tasks and the clock continue; AI decisions return next simulated day.',until:0,leaseExpires:now+LEASE};
 return {state:'running',message:w.settings.brain==='demo'?'Rules demo running (no external AI).':'Live AI runner in an authenticated administrator browser.',until:0,leaseExpires:now+LEASE};
}
export async function connect(){
 let timer;const imports=Promise.all(['app','auth','firestore','app-check','ai'].map(name=>import(SDK+'firebase-'+name+'.js')));
 const [app,auth,db,check,ai]=await Promise.race([imports,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Firebase libraries did not load. Check your connection and refresh.')),25000)})]).finally(()=>clearTimeout(timer));
 const instance=app.initializeApp(CONFIG.firebaseConfig);
 const appCheck=check.initializeAppCheck(instance,{provider:new check.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey),isTokenAutoRefreshEnabled:true});
 const authentication=auth.initializeAuth(instance,{persistence:auth.inMemoryPersistence});
 const logic=ai.getAI(instance,{backend:new ai.GoogleAIBackend(),useLimitedUseAppCheckTokens:CONFIG.replayProtection!==false});
 return new Store(db,auth,authentication,db.getFirestore(instance),ai,logic,check,appCheck);
}
export class Store{
 constructor(db,auth,authentication,firestore,ai,logic,check,appCheck){Object.assign(this,{db,auth,authentication,firestore,ai,logic,check,appCheck});this.token=crypto.randomUUID();}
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
 watch(id,fn,fail){return this.db.onSnapshot(this.ref(id),s=>fn(s.exists()?JSON.parse(s.data().snapshot):null),fail);}
 watchControl(fn,fail){this.assertAdmin();return this.db.onSnapshot(this.controlRef(),s=>fn(s.data()||{}),fail);}
 publicData(w,meta){return {name:w.settings.name,mode:w.settings.mode,status:w.status,snapshot:JSON.stringify({...w.publicSnapshot(),runner:meta}),updatedAt:this.db.serverTimestamp()};}
 privateData(w,owner,expires){return {snapshot:JSON.stringify(w.snapshot()),lease:owner,expires};}
 owns(c,id,fence){if(c.resetting||c.activeId!==id||c.owner!==this.token||epoch(c)!==fence)throw leaseError();}
 async create(w){
  this.assertAdmin();w.settings.budget=maxBudget(w.settings.budget);const d=this.db,r=d.doc(d.collection(this.firestore,'simulations')),id=r.id;
  await d.runTransaction(this.firestore,async tx=>{const c=(await tx.get(this.controlRef())).data()||{};ensureReady(c);tx.set(r,this.publicData(w,{state:'paused',message:'Ready to run.',until:0,leaseExpires:0}));tx.set(this.privateRef(id),this.privateData(w,'',0));for(const e of w.outbox)tx.set(this.eventRef(id,e.seq),{...e,frame:JSON.stringify(e.frame)});});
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
   w.settings.budget=maxBudget(w.settings.budget);if(manual){w.recovery=null;w.error='';w.failureStreak=0;}
   const fence=epoch(c)+1,expires=now+LEASE;
   tx.set(this.controlRef(),{activeId:id,owner:this.token,expires,epoch:fence},{merge:true});tx.set(this.privateRef(id),this.privateData(w,this.token,expires));tx.set(this.ref(id),this.publicData(w,runnerMeta(w)));
   return {state:w.snapshot(),fence};
  });
 }
 async save(id,w,fence,release=false,override=null){
  this.assertAdmin();const d=this.db,events=w.outbox.slice(),state=JSON.stringify(w.snapshot()),meta=release?{state:w.status==='living'?'paused':w.status,message:w.status==='living'?'Manually paused.':'Kingdom ended.',until:0,leaseExpires:0}:runnerMeta(w,override),pub=this.publicData(w,meta);
  if(events.length>400)throw new RecoveryError('configuration','Archive backlog is too large. Preserve this tab and check Firestore.');
  await d.runTransaction(this.firestore,async tx=>{
   const [cs,ss]=await Promise.all([tx.get(this.controlRef()),tx.get(this.privateRef(id))]);const c=cs.data()||{};this.owns(c,id,fence);if(ss.data()?.lease!==this.token)throw leaseError();
   const expires=release?0:Date.now()+LEASE;
   tx.set(this.controlRef(),release?{activeId:'',owner:'',expires:0,epoch:epoch(c)+1}:{expires},{merge:true});
   tx.set(this.privateRef(id),{snapshot:state,lease:release?'':this.token,expires});tx.set(this.ref(id),pub);
   for(const e of events)tx.set(this.eventRef(id,e.seq),{...e,frame:JSON.stringify(e.frame)});
  });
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
   const w=World.restore(JSON.parse(ss.data().snapshot));w.settings.budget=maxBudget(value);tx.set(this.privateRef(id),this.privateData(w,'',0));tx.set(this.ref(id),this.publicData(w,{state:'paused',message:'Manually paused.',until:0,leaseExpires:0}));
  });
 }
 async reserveAI(id,fence,diagnostic=false){
  this.assertAdmin();const d=this.db;await d.runTransaction(this.firestore,async tx=>{
   const c=(await tx.get(this.controlRef())).data()||{};ensureReady(c);if(!diagnostic)this.owns(c,id,fence);
   const now=Date.now(),day=new Date(now).toISOString().slice(0,10),count=c.aiDay===day?Number(c.aiCount)||0:0,times=(Array.isArray(c.aiTimes)?c.aiTimes:[]).filter(t=>Number.isFinite(t)&&t>now-60000&&t<=now);
   if(count>=DAILY)throw new RecoveryError('quota','Battleworld daily safety limit reached. Automatically retrying after the next UTC day.',nextUTC(now));
   if(times.length>=MINUTE)throw new RecoveryError('quota','Battleworld short-term request limit reached. Retrying automatically.',Math.min(...times)+60000);
   if(diagnostic&&now-(c.lastDiagnostic||0)<60000)throw new RecoveryError('quota','Wait one minute before another connection test.',c.lastDiagnostic+60000);
   tx.set(this.controlRef(),{aiDay:day,aiCount:count+1,aiTimes:[...times,now],...(diagnostic?{lastDiagnostic:now}:{expires:now+LEASE})},{merge:true});
  });
 }
 brain(id,fence,w){return makeBrain(this.ai,this.logic,CONFIG.model||'gemini-3.5-flash-lite',()=>this.reserveAI(id,fence),()=>this.assertAdmin(),w);}
 async testAI(){
  this.assertAdmin();await this.check.getToken(this.appCheck,true);
  const probe={calls:{count:0},settings:{budget:1}},brain=makeBrain(this.ai,this.logic,CONFIG.model||'gemini-3.5-flash-lite',()=>this.reserveAI(null,null,true),()=>this.assertAdmin(),probe);
  const result=await brain.decide(PEOPLE[0],{purpose:'decision',self:{id:PEOPLE[0].id,hunger:15,energy:90},world:{food:20},people:[]});return 'Firebase AI Logic connected. Valid action: '+result.action;
 }
 async resetAll(confirmation,onProgress=()=>{}){
  this.assertAdmin();if(confirmation!=='DELETE ALL SIMULATIONS')throw Error('Type DELETE ALL SIMULATIONS exactly.');
  const result=await this.authentication.currentUser.getIdTokenResult(),authTime=Number(result.claims.auth_time);
  if(!Number.isFinite(authTime)||Date.now()/1000-authTime>900||authTime>Date.now()/1000+60)throw Error('Sign out and sign in again before deleting data.');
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
 async events(id,cutoff,signal){
  this.assertAdmin();const d=this.db,ref=d.collection(this.firestore,'simulations',id,'events'),out=[];let last=null;
  while(true){signal?.throwIfAborted();const clauses=[...(Number.isFinite(cutoff)?[d.where('seq','<=',cutoff)]:[]),d.orderBy('seq'),...(last?[d.startAfter(last)]:[]),d.limit(250)],s=await d.getDocsFromServer(d.query(ref,...clauses));signal?.throwIfAborted();for(const x of s.docs){const e=x.data();out.push({...e,frame:JSON.parse(e.frame)});}if(s.size<250)break;last=s.docs.at(-1);}
  return out;
 }
}
