import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineString, defineSecret } from 'firebase-functions/params';
import { randomUUID } from 'node:crypto';
import { World, PEOPLE, EVENTS, demoBrain } from './shared/environment.js';
import { serverBrain } from './decision.js';
initializeApp();
const db=getFirestore(), adminUid=defineString('BATTLEWORLD_ADMIN_UID'), modelName=defineString('BATTLEWORLD_GEMINI_MODEL',{default:'gemini-3.5-flash-lite'}), key=defineSecret('BATTLEWORLD_GEMINI_API_KEY');
const REGION='us-central1', MAX_RUNNING=2, MAX_CALLS=150, PROJECT_DAILY_CALLS=300, MAX_BATCH_MS=60000, DEADLINE_MS=43000, LEASE_MS=120000;
const control=db.doc('battleworldInternal/control');
const callUsage=db.doc('battleworldInternal/aiUsage');
const epochOf=s=>Number(s.data()?.resetEpoch)||0;
const resetting=s=>s.data()?.resetting===true;
const requireReady=s=>{if(resetting(s))fail('failed-precondition','A data reset is in progress or incomplete. Finish the reset before creating or running kingdoms.');};
async function reserveCall(expectedEpoch){const day=new Date().toISOString().slice(0,10);await db.runTransaction(async tx=>{const [s,c]=await Promise.all([tx.get(callUsage),tx.get(control)]);requireReady(c);if(expectedEpoch!==undefined&&epochOf(c)!==expectedEpoch)throw Error('Simulation was reset.');const n=s.data()?.day===day?s.data().count||0:0;if(n>=PROJECT_DAILY_CALLS)throw Error('Project AI safety cap reached (300 calls per UTC day). Resume after the UTC day resets.');tx.set(callUsage,{day,count:n+1});});}
const callable={region:REGION,enforceAppCheck:true,maxInstances:2,timeoutSeconds:60};
const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
const requireAdmin=req=>{if(!req.auth||req.auth.uid!==adminUid.value())throw new HttpsError('permission-denied','Administrator authorization required.');};
const fail=(code,message)=>{throw new HttpsError(code,message)};
const refs=id=>{const pub=db.doc('simulations/'+id);return {pub,priv:pub.collection('state').doc('private'),event:n=>pub.collection('events').doc(String(n).padStart(10,'0'))};};
const from=s=>World.restore(JSON.parse(s.snapshot));
const summary=(w,runState,message='')=>({...w.publicSnapshot(),runner:{state:runState,message:message.slice(0,180)}});
const publicRecord=(w,state,message='')=>({name:w.settings.name,mode:w.settings.mode,status:w.status,runState:state,snapshot:JSON.stringify(summary(w,state,message)),updatedAt:FieldValue.serverTimestamp()});
const publicState=(doc,state,message='')=>{const snap=JSON.parse(doc.snapshot);snap.runner={state,message:message.slice(0,180)};return {runState:state,snapshot:JSON.stringify(snap),updatedAt:FieldValue.serverTimestamp()};};
const publishEvents=(writer,r,w)=>{if(w.outbox.length>400)throw Error('Archive batch limit reached.');for(const e of w.outbox)writer.set(r.event(e.seq),{...e,frame:JSON.stringify(e.frame)});};
const safe=e=>String(e?.message||'Cloud runner failed.').replace(/AIza[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,180);
const budget=v=>Math.max(10,Math.min(MAX_CALLS,Math.round(Number(v)||50)));
const activeOf=s=>Array.isArray(s.data()?.active)?s.data().active.filter(idOK):[];
const stateUpdate=(w,x)=>({snapshot:JSON.stringify(w.snapshot()),lease:'',expires:0,commands:x.commands||[],lastStepAt:x.lastStepAt||Date.now()});

export const worldControl=onCall(callable,async req=>{
 requireAdmin(req);const data=req.data||{},cmd=data.command,id=data.id;
 if(cmd==='create'){
  const raw=data.settings||{},w=new World({...raw,budget:budget(raw.budget)}),ref=db.collection('simulations').doc(),r=refs(ref.id);
  await db.runTransaction(async tx=>{requireReady(await tx.get(control));tx.set(r.pub,publicRecord(w,'paused'));tx.set(r.priv,stateUpdate(w,{}));publishEvents(tx,r,w);});return {id:ref.id};
 }
 if(!idOK(id))fail('invalid-argument','Invalid simulation identifier.');const r=refs(id);
 return db.runTransaction(async tx=>{
  const [pub,priv,c]=await Promise.all([tx.get(r.pub),tx.get(r.priv),tx.get(control)]);requireReady(c);if(!pub.exists||!priv.exists)fail('not-found','Simulation not found.');
  const p=pub.data(),x=priv.data(),w=from(x),active=activeOf(c),running=p.runState==='running';
  if(w.status!=='living')fail('failed-precondition','This kingdom has ended.');
  if(cmd==='resume'){
   if(running)return {ok:true};
   if(x.lease&&x.expires>Date.now())fail('failed-precondition','Previous batch is finishing; retry shortly.');
   if(active.filter(v=>v!==id).length>=MAX_RUNNING)fail('resource-exhausted','Pause another kingdom first. Maximum two active kingdoms.');
   w.settings.budget=budget(w.settings.budget); w.invalidDecisions=0;
   tx.set(control,{active:[...active.filter(v=>v!==id),id]},{merge:true});tx.set(r.priv,stateUpdate(w,{commands:x.commands,lastStepAt:Date.now()}));tx.set(r.pub,publicRecord(w,'running'));return {ok:true};
  }
  if(cmd==='pause'){
   tx.set(control,{active:active.filter(v=>v!==id)},{merge:true});tx.update(r.pub,publicState(p,'paused','Cloud runner paused.'));return {ok:true};
  }
  if(cmd==='budget'||cmd==='event'){
   if(cmd==='event'&&!running)fail('failed-precondition','Resume this kingdom before introducing an event.');
   const entry=cmd==='budget'?{id:randomUUID(),kind:'budget',value:budget(data.value)}:{id:randomUUID(),kind:'event',value:Object.hasOwn(EVENTS,data.kind)?data.kind:'custom',text:String(data.text||'').slice(0,180)};
   if(running||(x.lease&&x.expires>Date.now())){
    const commands=x.commands||[];if(commands.length>=20)fail('resource-exhausted','Too many pending controls.');tx.update(r.priv,{commands:[...commands,entry]});return {ok:true,queued:true};
   }
   w.settings.budget=entry.value;tx.set(r.priv,stateUpdate(w,{commands:x.commands,lastStepAt:x.lastStepAt}));tx.set(r.pub,publicRecord(w,'paused'));return {ok:true};
  }
  fail('invalid-argument','Unknown administrator command.');
 });
});

// Delete only Battleworld simulation documents and descendants. Never delete the
// Firebase project, Auth users, secrets, or safety quota counters.
export const resetBattleworld=onCall({...callable,maxInstances:1,timeoutSeconds:540},async req=>{
 requireAdmin(req);
 if(req.data?.confirmation!=='DELETE ALL SIMULATIONS')fail('invalid-argument','Type DELETE ALL SIMULATIONS to confirm.');
 const authTime=Number(req.auth.token?.auth_time);
 if(!Number.isFinite(authTime)||authTime>Date.now()/1000+60||Date.now()/1000-authTime>900)fail('failed-precondition','Sign out and sign in again before deleting data (recent sign-in required).');
 const token=randomUUID();
 await db.runTransaction(async tx=>{
  const c=await tx.get(control),d=c.data()||{};
  if(resetting(c)&&d.resetLease&&d.resetExpires>Date.now())fail('failed-precondition','Another reset is still running. Wait and retry.');
  tx.set(control,{active:[],resetting:true,resetEpoch:epochOf(c)+1,resetLease:token,resetExpires:Date.now()+600000},{merge:true});
 });
 try{
  // Includes nested state and event documents, even below missing parent documents.
  await db.recursiveDelete(db.collection('simulations'));
  await db.runTransaction(async tx=>{
   const c=await tx.get(control);
   if(c.data()?.resetLease!==token)fail('aborted','Reset ownership changed. Check the data and retry.');
   tx.set(control,{active:[],resetting:false,resetLease:'',resetExpires:0,lastResetAt:FieldValue.serverTimestamp()},{merge:true});
  });
  return {ok:true};
 }catch(e){
  console.error('Simulation reset incomplete:',safe(e));
  // Leave the reset flag set on failure: no new simulations can be created
  // until the administrator successfully retries. The lease expires on timeout.
  try{await db.runTransaction(async tx=>{
   const c=await tx.get(control);
   if(c.data()?.resetLease===token)tx.set(control,{active:[],resetting:true,resetLease:'',resetExpires:0},{merge:true});
  });}catch{}
  fail('internal','Deletion may be incomplete. New kingdoms remain locked; retry Delete all simulation data. If timed out, wait 10 minutes.');
 }
});

// Diagnostic: one probe per minute, also protected by public App Check + exact UID.
export const testAI=onCall({...callable,secrets:[key]},async req=>{
 requireAdmin(req);const diagnostic=db.doc('battleworldInternal/diagnostic');
 await db.runTransaction(async tx=>{const [snap,c]=await Promise.all([tx.get(diagnostic),tx.get(control)]);requireReady(c);if(Date.now()-(snap.data()?.lastAt||0)<60000)fail('resource-exhausted','Wait one minute before another AI test.');tx.set(diagnostic,{lastAt:Date.now()});});
 try{const obs={purpose:'decision',self:{id:PEOPLE[0].id,hunger:15,energy:90},world:{food:20},people:[]};const probe={calls:{count:1},settings:{budget:2}};const result=await serverBrain(probe,key.value(),modelName.value(),fetch,reserveCall).decide(PEOPLE[0],obs);return {ok:true,message:'Server AI connected; valid action: '+result.action};}catch(e){return {ok:false,message:safe(e)};}
});

async function advanceWorld(id){
 const r=refs(id),token=randomUUID(),started=Date.now();
 const acquired=await db.runTransaction(async tx=>{const [p,x,c]=await Promise.all([tx.get(r.pub),tx.get(r.priv),tx.get(control)]);if(resetting(c))return null;if(!p.exists||!x.exists||p.data().runState!=='running'){if(p.exists&&!x.exists&&p.data().runState==='running')tx.update(r.pub,publicState(p.data(),'error','Private world state is missing.'));tx.set(control,{active:activeOf(c).filter(v=>v!==id)},{merge:true});return null;}const d=x.data();if(d.lease&&d.expires>Date.now())return null;tx.update(r.priv,{lease:token,expires:Date.now()+LEASE_MS});return {...d,resetEpoch:epochOf(c)};});
 if(!acquired)return;
 let w,commands=[],failure='';
 try{
  w=from(acquired);w.settings.budget=budget(w.settings.budget);commands=acquired.commands||[];
  for(const c of commands){if(c.kind==='budget')w.settings.budget=budget(c.value);else if(c.kind==='event')w.event(c.value,c.text);}
  w.brain=w.settings.brain==='ai'?serverBrain(w,key.value(),modelName.value(),fetch,()=>reserveCall(acquired.resetEpoch)):demoBrain;
  // Process elapsed virtual time, at most one minute per scheduled invocation. Never fast-forward hours of missed time.
  const fromActive=w.activeMs,elapsed=Math.max(250,Math.min(MAX_BATCH_MS,Date.now()-(acquired.lastStepAt||started)));
  while(w.status==='living'&&!w.error&&w.activeMs<Math.min(w.duration, (fromActive+elapsed))&&Date.now()-started<DEADLINE_MS){await w.advance(250);}
 }catch(e){failure=safe(e);}
 if(!w){await db.runTransaction(async tx=>{const [p,x,c]=await Promise.all([tx.get(r.pub),tx.get(r.priv),tx.get(control)]);if(resetting(c)||epochOf(c)!==acquired.resetEpoch||!p.exists||x.data()?.lease!==token)return;tx.update(r.priv,{lease:'',expires:0});tx.update(r.pub,publicState(p.data(),'error',failure||'World state could not be restored.'));tx.set(control,{active:activeOf(c).filter(v=>v!==id)},{merge:true});});return;}
 await db.runTransaction(async tx=>{
  const [pub,priv,c]=await Promise.all([tx.get(r.pub),tx.get(r.priv),tx.get(control)]);if(resetting(c)||epochOf(c)!==acquired.resetEpoch||!pub.exists||!priv.exists||priv.data().lease!==token)return;const p=pub.data(),x=priv.data();
  const message=failure||w.error||'',next=w.status!=='living'?w.status:message?'error':p.runState==='running'?'running':'paused';
  const done=new Set(commands.map(a=>a.id)),remaining=(x.commands||[]).filter(a=>!done.has(a.id));
  tx.set(r.priv,stateUpdate(w,{commands:remaining,lastStepAt:started}));tx.set(r.pub,publicRecord(w,next,message));publishEvents(tx,r,w);
  if(next!=='running')tx.set(control,{active:activeOf(c).filter(v=>v!==id)},{merge:true});
 });
}

export const runKingdoms=onSchedule({schedule:'every 1 minutes',region:REGION,timeZone:'UTC',timeoutSeconds:120,maxInstances:1,concurrency:1,secrets:[key]},async()=>{
 const c=await control.get();if(resetting(c))return;const active=activeOf(c).slice(0,MAX_RUNNING);
 await Promise.allSettled(active.map(async id=>{try{await advanceWorld(id);}catch(e){console.error('Kingdom worker failed; lease will expire:',safe(e));}}));
});
